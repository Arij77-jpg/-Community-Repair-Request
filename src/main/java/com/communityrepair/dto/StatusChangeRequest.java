package com.communityrepair.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * JSON body of PATCH /api/issues/{id}/status.
 *
 * @param status  the target status, for example "IN_PROGRESS"
 * @param version the issue's version the client last saw (optional): if the issue changed since, 409
 * @param note    an optional note for the history
 */
public record StatusChangeRequest(
        @NotBlank(message = "Give the new status.") String status,
        Long version,
        @Size(max = 500, message = "The note must be at most 500 characters.") String note) {
}
