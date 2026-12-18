package com.communityrepair.api;

import com.communityrepair.dto.AssignRequest;
import com.communityrepair.dto.CommentDto;
import com.communityrepair.dto.CommentRequest;
import com.communityrepair.dto.IssueDetailDto;
import com.communityrepair.dto.ReportForm;
import com.communityrepair.dto.ReportedIssueDto;
import com.communityrepair.dto.StaffIssueDto;
import com.communityrepair.dto.StatusChangeRequest;
import com.communityrepair.dto.TrackingDto;
import com.communityrepair.model.IssueStatus;
import com.communityrepair.service.CategoryService;
import com.communityrepair.service.InvalidInputException;
import com.communityrepair.service.IssueService;
import jakarta.inject.Inject;
import jakarta.validation.Validator;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;

import java.net.URI;
import java.util.List;

/**
 * The issue API. Like the servlets, this class only translates HTTP to IssueService calls: every rule
 * (roles, "not yours", which status moves are allowed, the atomic claim) is checked in the service, so
 * the web pages and the API cannot disagree. Every response body is a DTO, never an entity (R5).
 *
 * Errors are thrown by the service and turned into status codes by ServiceExceptionMapper:
 * 400 invalid input, 401 not logged in, 403 wrong role or not yours, 404 no such issue,
 * 409 already claimed / not allowed in this status / changed by someone else.
 */
@Path("/issues")
@Produces(MediaType.APPLICATION_JSON)
public class IssueResource {

    @Inject
    IssueService issueService;

    @Inject
    CategoryService categoryService;

    @Inject
    Validator validator;

    // ---------------------------------------------------------------- public (no login)

    /**
     * GET /api/issues?status=OPEN&category=PLUMBING -> 200.
     *
     * view=public (default): what anybody may see, no ids or reporter details.
     * view=staff: technicians and admins (401/403 otherwise), with id, version and holder; mine=true keeps
     * only the issues the caller holds. Sorted by priority (urgent first), then oldest first.
     */
    @GET
    public List<?> list(@QueryParam("status") String status,
                        @QueryParam("category") String category,
                        @QueryParam("view") @DefaultValue("public") String view,
                        @QueryParam("mine") @DefaultValue("false") boolean mine) {
        IssueStatus statusFilter = ApiInput.status("status", status);
        Long categoryId = categoryService.resolveFilter(category);
        return switch (view.strip().toLowerCase(java.util.Locale.ROOT)) {
            case "public" -> issueService.listPublic(statusFilter, categoryId);
            case "staff" -> issueService.listForStaff(statusFilter, categoryId, mine);
            default -> throw new InvalidInputException("view", "Use view=public or view=staff.");
        };
    }

    /**
     * POST /api/issues -> 201 Created, Location: /api/issues/track/{code}.
     * The body is the same ReportForm as the HTML form, so the same validation rules apply. A client cannot
     * set the status, the holder or the code: ReportForm has no such fields.
     */
    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    public Response report(ReportForm form, @Context UriInfo uriInfo) {
        String code = issueService.report(ApiInput.valid(validator, form));
        URI location = uriInfo.getBaseUriBuilder().path(IssueResource.class).path("track/{code}").build(code);
        return Response.created(location).entity(new ReportedIssueDto(code, location.toString())).build();
    }

    /** GET /api/issues/track/{code} -> 200 with public data only, or 404. The code is case-insensitive. */
    @GET
    @Path("/track/{code}")
    public TrackingDto track(@PathParam("code") String code) {
        return issueService.track(code);
    }

    // ---------------------------------------------------------------- staff (session login)

    /** GET /api/issues/{id} -> 200 with history, all comments and the moves the caller may make. */
    @GET
    @Path("/{id:[0-9]+}")
    public IssueDetailDto get(@PathParam("id") Long id) {
        return issueService.detail(id);
    }

    /**
     * POST /api/issues/{id}/claim -> 200 with the issue, now held by the caller.
     * 409 if somebody else claimed it first: exactly one of two simultaneous claims wins.
     */
    @POST
    @Path("/{id:[0-9]+}/claim")
    public StaffIssueDto claim(@PathParam("id") Long id) {
        issueService.claim(id);
        return issueService.detail(id).issue();
    }

    /** DELETE /api/issues/{id}/claim?version=3 -> 204. Admin: the issue goes back to OPEN with no holder. */
    @DELETE
    @Path("/{id:[0-9]+}/claim")
    public Response release(@PathParam("id") Long id, @QueryParam("version") Long version) {
        issueService.release(id, version);
        return Response.noContent().build();
    }

    /** PATCH /api/issues/{id}/status {"status":"IN_PROGRESS","version":3,"note":"..."} -> 200 with the issue. */
    @PATCH
    @Path("/{id:[0-9]+}/status")
    @Consumes(MediaType.APPLICATION_JSON)
    public StaffIssueDto changeStatus(@PathParam("id") Long id, StatusChangeRequest body) {
        ApiInput.valid(validator, body);
        IssueStatus target = ApiInput.status("status", body.status());
        issueService.changeStatus(id, target, body.version(), body.note());
        return issueService.detail(id).issue();
    }

    /** PUT /api/issues/{id}/assignee {"technicianId":2,"version":3} -> 200 with the issue. Admin only. */
    @PUT
    @Path("/{id:[0-9]+}/assignee")
    @Consumes(MediaType.APPLICATION_JSON)
    public StaffIssueDto assign(@PathParam("id") Long id, AssignRequest body) {
        ApiInput.valid(validator, body);
        issueService.assign(id, body.technicianId(), body.version());
        return issueService.detail(id).issue();
    }

    /** POST /api/issues/{id}/comments {"body":"...","internal":true} -> 201 with the comment. Holder or admin. */
    @POST
    @Path("/{id:[0-9]+}/comments")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response comment(@PathParam("id") Long id, CommentRequest body, @Context UriInfo uriInfo) {
        ApiInput.valid(validator, body);
        CommentDto created = issueService.addComment(id, body.body(), Boolean.TRUE.equals(body.internal()));
        URI issue = uriInfo.getBaseUriBuilder().path(IssueResource.class).path("{id}").build(id);
        return Response.created(issue).entity(created).build();
    }
}
