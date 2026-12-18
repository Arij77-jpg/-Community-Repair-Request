package com.communityrepair.api;

import com.communityrepair.dto.CommentDto;
import com.communityrepair.dto.IssueDetailDto;
import com.communityrepair.dto.ReportForm;
import com.communityrepair.dto.StaffIssueDto;
import com.communityrepair.model.IssueStatus;
import com.communityrepair.model.Priority;
import com.communityrepair.service.AccessDeniedException;
import com.communityrepair.service.CategoryService;
import com.communityrepair.service.ConcurrentChangeException;
import com.communityrepair.service.InvalidInputException;
import com.communityrepair.service.InvalidStatusChangeException;
import com.communityrepair.service.IssueAlreadyClaimedException;
import com.communityrepair.service.IssueService;
import com.communityrepair.service.NotAuthenticatedException;
import com.communityrepair.service.NotFoundException;
import jakarta.json.Json;
import jakarta.json.JsonArray;
import jakarta.json.JsonObject;
import jakarta.json.JsonReader;
import jakarta.json.JsonStructure;
import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;
import jakarta.ws.rs.core.MediaType;
import org.jboss.resteasy.mock.MockDispatcherFactory;
import org.jboss.resteasy.mock.MockHttpRequest;
import org.jboss.resteasy.mock.MockHttpResponse;
import org.jboss.resteasy.spi.Dispatcher;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.io.StringReader;
import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Protects the REST contract: real HTTP requests go through RESTEasy (routing, JSON-B, the exception
 * mappers, Bean Validation) to IssueResource, with the service mocked. It checks the status codes,
 * the Location header, the JSON error body, and that bad input never reaches the service.
 * The rules themselves are tested in IssueServiceTest; the real race in ConcurrentClaimH2Test.
 */
@ExtendWith(MockitoExtension.class)
class IssueResourceRestTest {

    private static final ValidatorFactory VALIDATION = Validation.buildDefaultValidatorFactory();

    @Mock
    IssueService issueService;

    @Mock
    CategoryService categoryService;

    private Dispatcher dispatcher;

    @BeforeEach
    void startRestLayer() {
        IssueResource resource = new IssueResource();
        resource.issueService = issueService;
        resource.categoryService = categoryService;
        resource.validator = VALIDATION.getValidator();

        dispatcher = MockDispatcherFactory.createDispatcher();
        dispatcher.getRegistry().addSingletonResource(resource);
        dispatcher.getProviderFactory().registerProvider(ServiceExceptionMapper.class);
        dispatcher.getProviderFactory().registerProvider(UnexpectedExceptionMapper.class);
    }

    @AfterAll
    static void close() {
        VALIDATION.close();
    }

    // ------------------------------------------------------------ list

    @Test
    void listFiltersByStatusAndCategoryName() throws Exception {
        when(categoryService.resolveFilter("PLUMBING")).thenReturn(1L);
        when(issueService.listPublic(IssueStatus.OPEN, 1L)).thenReturn(List.of());

        MockHttpResponse response = send(MockHttpRequest.get("/issues?status=open&category=PLUMBING"));

        assertEquals(200, response.getStatus());
        assertEquals(0, ((JsonArray) json(response)).size());
    }

    @Test
    void unknownStatusFilterIs400WithTheField() throws Exception {
        MockHttpResponse response = send(MockHttpRequest.get("/issues?status=DONE"));

        assertEquals(400, response.getStatus());
        JsonObject error = (JsonObject) json(response);
        assertTrue(error.getJsonObject("fieldErrors").getString("status").contains("OPEN"));
        verify(issueService, never()).listPublic(any(), any());
    }

    @Test
    void staffViewWithoutLoginIs401() throws Exception {
        when(categoryService.resolveFilter(null)).thenReturn(null); // a mock would answer 0L for a Long
        when(issueService.listForStaff(null, null, false)).thenThrow(new NotAuthenticatedException());

        MockHttpResponse response = send(MockHttpRequest.get("/issues?view=staff"));

        assertEquals(401, response.getStatus());
        assertEquals("You must log in first.", ((JsonObject) json(response)).getString("message"));
    }

    // ------------------------------------------------------------ report

    @Test
    void reportReturns201WithLocationAndTicketCode() throws Exception {
        when(issueService.report(any())).thenReturn("CR-AAAA-BBBB");

        MockHttpResponse response = send(post("/issues", """
                {"categoryId": 1, "title": "Lamp off", "description": "Dark street",
                 "location": "Main street", "priority": "HIGH", "status": "CLOSED"}"""));

        assertEquals(201, response.getStatus());
        String location = response.getOutputHeaders().getFirst("Location").toString();
        assertTrue(location.endsWith("/issues/track/CR-AAAA-BBBB"), location);
        assertEquals("CR-AAAA-BBBB", ((JsonObject) json(response)).getString("trackingCode"));

        ArgumentCaptor<ReportForm> sent = ArgumentCaptor.forClass(ReportForm.class);
        verify(issueService).report(sent.capture());
        assertEquals(Priority.HIGH, sent.getValue().getPriority());
        assertEquals("Lamp off", sent.getValue().getTitle());
    }

    @Test
    void reportWithMissingFieldsIs400WithOneMessagePerField() throws Exception {
        MockHttpResponse response = send(post("/issues", """
                {"categoryId": 1, "title": "  ", "priority": "LOW"}"""));

        assertEquals(400, response.getStatus());
        JsonObject fields = ((JsonObject) json(response)).getJsonObject("fieldErrors");
        assertEquals("Give the problem a short title.", fields.getString("title"));
        assertTrue(fields.containsKey("description"));
        assertTrue(fields.containsKey("location"));
        verify(issueService, never()).report(any());
    }

    @Test
    void malformedJsonIs400WithoutAStackTrace() throws Exception {
        MockHttpResponse response = send(post("/issues", "{\"title\": "));

        assertEquals(400, response.getStatus());
        String body = response.getContentAsString();
        assertTrue(body.contains("not valid JSON"), body);
        assertFalse(body.contains("Exception"), body);
        verify(issueService, never()).report(any());
    }

    @Test
    void unknownPriorityIs400() throws Exception {
        MockHttpResponse response = send(post("/issues", """
                {"categoryId": 1, "title": "t", "description": "d", "location": "l", "priority": "SUPER"}"""));

        assertEquals(400, response.getStatus());
        verify(issueService, never()).report(any());
    }

    @Test
    void inactiveCategoryIs400OnTheCategoryField() throws Exception {
        when(issueService.report(any()))
                .thenThrow(new InvalidInputException("categoryId", "Choose a category from the list."));

        MockHttpResponse response = send(post("/issues", """
                {"categoryId": 9, "title": "t", "description": "d", "location": "l", "priority": "LOW"}"""));

        assertEquals(400, response.getStatus());
        assertEquals("Choose a category from the list.",
                ((JsonObject) json(response)).getJsonObject("fieldErrors").getString("categoryId"));
    }

    // ------------------------------------------------------------ claim

    @Test
    void claimWonIs200WithTheNewHolder() throws Exception {
        when(issueService.detail(5L)).thenReturn(detail(heldIssue()));

        MockHttpResponse response = send(MockHttpRequest.post("/issues/5/claim"));

        assertEquals(200, response.getStatus());
        JsonObject issue = (JsonObject) json(response);
        assertEquals("CLAIMED", issue.getString("status"));
        assertEquals("Test Technician One", issue.getString("claimedByName"));
        verify(issueService).claim(5L);
    }

    @Test
    void claimLostIs409WithTheWinnersName() throws Exception {
        doThrow(new IssueAlreadyClaimedException("Too late: Test Technician Two has already claimed this issue."))
                .when(issueService).claim(5L);

        MockHttpResponse response = send(MockHttpRequest.post("/issues/5/claim"));

        assertEquals(409, response.getStatus());
        JsonObject error = (JsonObject) json(response);
        assertEquals(409, error.getInt("status"));
        assertEquals("Conflict", error.getString("error"));
        assertTrue(error.getString("message").startsWith("Too late"));
    }

    @Test
    void claimOfAMissingIssueIs404() throws Exception {
        doThrow(new NotFoundException("Issue 99 does not exist.")).when(issueService).claim(99L);

        assertEquals(404, send(MockHttpRequest.post("/issues/99/claim")).getStatus());
    }

    @Test
    void nonNumericIdIs404AsJson() throws Exception {
        MockHttpResponse response = send(MockHttpRequest.post("/issues/abc/claim"));

        assertEquals(404, response.getStatus());
        assertEquals(404, ((JsonObject) json(response)).getInt("status"));
        verify(issueService, never()).claim(anyLong());
    }

    @Test
    void releaseIs204() throws Exception {
        MockHttpResponse response = send(MockHttpRequest.delete("/issues/5/claim?version=3"));

        assertEquals(204, response.getStatus());
        verify(issueService).release(5L, 3L);
    }

    // ------------------------------------------------------------ status

    @Test
    void statusChangeIs200() throws Exception {
        when(issueService.detail(5L)).thenReturn(detail(heldIssue()));

        MockHttpResponse response = send(patch("/issues/5/status",
                "{\"status\": \"in_progress\", \"version\": 3, \"note\": \"On my way\"}"));

        assertEquals(200, response.getStatus());
        verify(issueService).changeStatus(5L, IssueStatus.IN_PROGRESS, 3L, "On my way");
    }

    @Test
    void statusChangeOnSomebodyElsesIssueIs403() throws Exception {
        doThrow(new AccessDeniedException("This issue is not yours."))
                .when(issueService).changeStatus(5L, IssueStatus.IN_PROGRESS, null, null);

        MockHttpResponse response = send(patch("/issues/5/status", "{\"status\": \"IN_PROGRESS\"}"));

        assertEquals(403, response.getStatus());
        assertEquals("This issue is not yours.", ((JsonObject) json(response)).getString("message"));
    }

    @Test
    void forbiddenMoveAndStaleVersionAreBoth409() throws Exception {
        doThrow(new InvalidStatusChangeException("An issue that is Claimed cannot move to Closed."))
                .when(issueService).changeStatus(5L, IssueStatus.CLOSED, null, null);
        doThrow(new ConcurrentChangeException())
                .when(issueService).changeStatus(5L, IssueStatus.IN_PROGRESS, 1L, null);

        assertEquals(409, send(patch("/issues/5/status", "{\"status\": \"CLOSED\"}")).getStatus());
        assertEquals(409, send(patch("/issues/5/status", "{\"status\": \"IN_PROGRESS\", \"version\": 1}")).getStatus());
    }

    @Test
    void statusChangeWithoutStatusIs400() throws Exception {
        MockHttpResponse response = send(patch("/issues/5/status", "{\"note\": \"hi\"}"));

        assertEquals(400, response.getStatus());
        assertEquals("Give the new status.",
                ((JsonObject) json(response)).getJsonObject("fieldErrors").getString("status"));
        verify(issueService, never()).changeStatus(any(), any(), any(), any());
    }

    // ------------------------------------------------------------ track, comments, unexpected errors

    @Test
    void unknownTicketCodeIs404() throws Exception {
        when(issueService.track("CR-XXXX-XXXX")).thenThrow(new NotFoundException("No request matches this ticket code."));

        MockHttpResponse response = send(MockHttpRequest.get("/issues/track/CR-XXXX-XXXX"));

        assertEquals(404, response.getStatus());
        assertEquals("No request matches this ticket code.", ((JsonObject) json(response)).getString("message"));
    }

    @Test
    void commentIs201() throws Exception {
        when(issueService.addComment(5L, "Part ordered", true))
                .thenReturn(new CommentDto("Test Technician One", "Part ordered", "2026-12-16 10:00", true));

        MockHttpResponse response = send(post("/issues/5/comments", "{\"body\": \"Part ordered\", \"internal\": true}"));

        assertEquals(201, response.getStatus());
        assertTrue(response.getOutputHeaders().getFirst("Location").toString().endsWith("/issues/5"));
        assertTrue(((JsonObject) json(response)).getBoolean("internal"));
    }

    @Test
    void anUnexpectedErrorIs500WithAGenericMessage() throws Exception {
        when(issueService.track(any())).thenThrow(new IllegalStateException("db password is hunter2"));

        MockHttpResponse response = send(MockHttpRequest.get("/issues/track/CR-AAAA-BBBB"));

        assertEquals(500, response.getStatus());
        String body = response.getContentAsString();
        assertTrue(body.contains("An unexpected error occurred."), body);
        assertFalse(body.contains("hunter2"), body);
    }

    // ------------------------------------------------------------ helpers

    private MockHttpResponse send(MockHttpRequest request) {
        MockHttpResponse response = new MockHttpResponse();
        dispatcher.invoke(request, response);
        return response;
    }

    private static MockHttpRequest post(String path, String json) throws Exception {
        return withJson(MockHttpRequest.post(path), json);
    }

    private static MockHttpRequest patch(String path, String json) throws Exception {
        return withJson(MockHttpRequest.create("PATCH", path), json);
    }

    private static MockHttpRequest withJson(MockHttpRequest request, String json) {
        return request.contentType(MediaType.APPLICATION_JSON_TYPE)
                .accept(MediaType.APPLICATION_JSON_TYPE)
                .content(json.getBytes(StandardCharsets.UTF_8));
    }

    private static JsonStructure json(MockHttpResponse response) throws Exception {
        try (JsonReader reader = Json.createReader(new StringReader(response.getContentAsString()))) {
            return reader.read();
        }
    }

    private static StaffIssueDto heldIssue() {
        return new StaffIssueDto(5L, "CR-AAAA-BBBB", "Lamp off", "Dark street", "Street lighting", "Main street",
                Priority.HIGH, IssueStatus.CLAIMED, null, null, 10L, "Test Technician One", "2026-12-16 09:00",
                "1 h", "2026-12-16 10:00", 4L, false);
    }

    private static IssueDetailDto detail(StaffIssueDto issue) {
        return new IssueDetailDto(issue, List.of(), List.of(), List.of(IssueStatus.IN_PROGRESS), true, false, false);
    }
}
