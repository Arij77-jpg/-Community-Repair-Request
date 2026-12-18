package com.communityrepair.repository;

import com.communityrepair.model.Category;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import java.util.List;
import java.util.Optional;

/** All database access for categories. Every query uses named parameters, never concatenation. */
@ApplicationScoped
public class CategoryRepository {

    @PersistenceContext(unitName = "repairPU")
    private EntityManager em;

    protected CategoryRepository() {
        // for CDI
    }

    /** Used by the H2 integration tests, which have no container. */
    public CategoryRepository(EntityManager em) {
        this.em = em;
    }

    public List<Category> findAll() {
        return em.createQuery("SELECT c FROM Category c ORDER BY c.name", Category.class)
                .getResultList();
    }

    public List<Category> findActive() {
        return em.createQuery("SELECT c FROM Category c WHERE c.active = :active ORDER BY c.name", Category.class)
                .setParameter("active", true)
                .getResultList();
    }

    public Optional<Category> findById(Long id) {
        return Optional.ofNullable(em.find(Category.class, id));
    }

    /** Case-insensitive lookup by name, used by the API filter ?category=Plumbing. */
    public Optional<Category> findByName(String name) {
        return em.createQuery("SELECT c FROM Category c WHERE LOWER(c.name) = LOWER(:name)", Category.class)
                .setParameter("name", name)
                .getResultStream()
                .findFirst();
    }

    /** Case-insensitive, so "Plumbing" and "plumbing" count as the same name. */
    public boolean existsByName(String name) {
        Long count = em.createQuery(
                        "SELECT COUNT(c) FROM Category c WHERE LOWER(c.name) = LOWER(:name)", Long.class)
                .setParameter("name", name)
                .getSingleResult();
        return count > 0;
    }

    public long count() {
        return em.createQuery("SELECT COUNT(c) FROM Category c", Long.class).getSingleResult();
    }

    public Category save(Category category) {
        em.persist(category);
        return category;
    }
}
