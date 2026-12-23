package com.communityrepair.service;

import com.communityrepair.model.Category;
import com.communityrepair.model.Role;
import com.communityrepair.repository.CategoryRepository;
import com.communityrepair.security.CurrentUser;
import jakarta.ejb.Stateless;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.util.List;
import java.util.Optional;

/**
 * Business rules for categories.
 *
 * Why @Stateless: it keeps no state between calls, the container can pool it, and every public method
 * runs in a container-managed transaction. The role check is here, not only in the web filter, so the
 * REST path is protected by the same code.
 */
@Stateless
public class CategoryService {

    @Inject
    CategoryRepository categories;

    @Inject
    CurrentUser currentUser;

    /** Public: used by the report form and GET /api/categories. */
    public List<Category> listActive() {
        return categories.findActive();
    }

    /** Admin screen: active and inactive categories. */
    public List<Category> listAll() {
        currentUser.requireRole(Role.ADMIN);
        return categories.findAll();
    }

    public Category get(Long id) {
        return Optional.ofNullable(id).flatMap(categories::findById)
                .orElseThrow(() -> new NotFoundException("Category " + id + " does not exist."));
    }

    /**
     * Turns the API's {@code ?category=} value into a category id: an id ("3") or a name, any case,
     * with "_" for spaces ("plumbing", "PLUMBING", "STREET_LIGHTING"). Blank means "no filter" (null).
     *
     * @throws InvalidInputException no category has this id or name (400, not an empty list, so a
     *                               typo in the filter is visible)
     */
    public Long resolveFilter(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String v = value.strip();
        Optional<Category> found = v.chars().allMatch(Character::isDigit) && v.length() < 18
                ? categories.findById(Long.valueOf(v))
                : categories.findByName(v.replace('_', ' '));
        return found.map(Category::getId)
                .orElseThrow(() -> new InvalidInputException("category", "No category matches \"" + v + "\"."));
    }

    /**
     * Creates a category. The input format (not blank, length) is validated at the boundary, in the
     * servlet or the REST resource; this method enforces the business rules: admin only, unique name.
     * The unique constraint on category.name is the last safety net if two admins race.
     */
    @Transactional
    public Category create(String name, String description) {
        currentUser.requireRole(Role.ADMIN);
        String cleanName = name.trim();
        if (categories.existsByName(cleanName)) {
            throw new AlreadyExistsException("A category named \"" + cleanName + "\" already exists.");
        }
        return categories.save(new Category(cleanName, blankToNull(description)));
    }

    /** Renames or describes a category. Its issues keep pointing to it, so they show the new name. */
    @Transactional
    public Category update(Long id, String name, String description) {
        currentUser.requireRole(Role.ADMIN);
        Category category = get(id);
        String cleanName = name.trim();
        // The category itself may keep its name, or only change its case.
        boolean taken = categories.findByName(cleanName).filter(other -> !other.getId().equals(id)).isPresent();
        if (taken) {
            throw new AlreadyExistsException("A category named \"" + cleanName + "\" already exists.");
        }
        category.update(cleanName, blankToNull(description));
        return category;
    }

    /**
     * Disables or enables a category. A disabled one disappears from the report form but is never
     * deleted, because existing issues point to it. The last active one stays: without it, residents
     * could not report anything.
     */
    @Transactional
    public void setActive(Long id, boolean active) {
        currentUser.requireRole(Role.ADMIN);
        Category category = get(id);
        if (!active && category.isActive() && categories.findActive().size() == 1) {
            throw new InvalidInputException("categoryId",
                    "This is the last active category. Residents need at least one to report a problem.");
        }
        category.setActive(active);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
