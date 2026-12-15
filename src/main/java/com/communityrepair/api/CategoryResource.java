package com.communityrepair.api;

import com.communityrepair.dto.CategoryDto;
import com.communityrepair.service.CategoryService;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

import java.util.List;

/** Public, read-only category endpoints. Uses the same CategoryService as the web pages. */
@Path("/categories")
@Produces(MediaType.APPLICATION_JSON)
public class CategoryResource {

    @Inject
    CategoryService categoryService;

    /** GET /api/categories -> 200 with the active categories. */
    @GET
    public List<CategoryDto> listActive() {
        return categoryService.listActive().stream().map(CategoryDto::from).toList();
    }

    /** GET /api/categories/{id} -> 200, or 404 with a JSON error body. */
    @GET
    @Path("/{id}")
    public CategoryDto get(@PathParam("id") Long id) {
        return CategoryDto.from(categoryService.get(id));
    }
}
