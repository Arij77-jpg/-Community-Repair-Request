package com.communityrepair.dto;

import jakarta.validation.constraints.NotNull;

/** JSON body of PUT /api/issues/{id}/assignee (admin). {@code version} is optional, as in StatusChangeRequest. */
public record AssignRequest(@NotNull(message = "Choose a technician.") Long technicianId, Long version) {
}
