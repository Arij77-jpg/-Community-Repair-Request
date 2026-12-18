package com.communityrepair.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** JSON body of POST /api/issues/{id}/comments. {@code internal}: hidden from the resident (default false). */
public record CommentRequest(
        @NotBlank(message = "Write a comment.")
        @Size(max = 1000, message = "A comment must be at most 1000 characters.") String body,
        Boolean internal) {
}
