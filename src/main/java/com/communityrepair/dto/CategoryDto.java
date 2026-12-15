package com.communityrepair.dto;

import com.communityrepair.model.Category;

/** What the API returns for a category. Entities are never serialised directly (R5). */
public record CategoryDto(Long id, String name, String description, boolean active) {

    public static CategoryDto from(Category category) {
        return new CategoryDto(category.getId(), category.getName(), category.getDescription(), category.isActive());
    }
}
