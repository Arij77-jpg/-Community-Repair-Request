package com.communityrepair.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * What a client may send to create a category, from the HTML form or as JSON.
 * Bean Validation checks the format at the boundary; CategoryService checks the business rules.
 */
public class CategoryForm {

    @NotBlank(message = "The name is required.")
    @Size(max = 60, message = "The name must be at most 60 characters.")
    private String name;

    @Size(max = 255, message = "The description must be at most 255 characters.")
    private String description;

    public CategoryForm() {
    }

    public CategoryForm(String name, String description) {
        this.name = name;
        this.description = description;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
