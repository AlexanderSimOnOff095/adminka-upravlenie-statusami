package ru.lk.demo;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;

class AdminServerTest {
    private static final ObjectMapper JSON = new ObjectMapper();
    private final HttpClient client = HttpClient.newHttpClient();
    private HttpServer server;

    @BeforeEach void start() throws Exception {
        server = AdminServer.start(0);
    }

    @AfterEach void stop() {
        server.stop(0);
    }

    private JsonNode request(String path, String method, String body, int expectedStatus) throws Exception {
        var uri = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/api/appeals/" + path);
        var req = HttpRequest.newBuilder(uri).header("Content-Type", "application/json")
                .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body))
                .build();
        var response = client.send(req, HttpResponse.BodyHandlers.ofString());
        assertEquals(expectedStatus, response.statusCode(), response.body());
        return JSON.readTree(response.body());
    }

    @Test void returnsCardAndLegalTransitionTargets() throws Exception {
        var card = request("10482", "GET", null, 200);
        assertEquals("Заявка", card.get("type").asText());
        assertEquals("З-10482", card.get("number").asText());
        assertEquals("На рассмотрении", card.at("/status/label").asText());
        assertEquals("IN_PROGRESS", card.at("/dossierState/id").asText());
        assertEquals("DOCUMENT_CHECK", card.at("/activity/id").asText());
        var options = request("10482/options", "GET", null, 200);
        assertEquals(5, options.at("/transitions").size());
        assertEquals("Ходатайство", request("20715", "GET", null, 200).get("type").asText());
        assertEquals("NOT_FOUND", request("99999", "GET", null, 404).get("code").asText());
    }

    @Test void changesDossierOnlyAndPreventsLostUpdates() throws Exception {
        String change = """
                {"statusId":"UNDER_REVIEW","dossierStateId":"ADDITIONAL_REVIEW","activityId":"DOCUMENT_CHECK","version":1}
                """;
        var updated = request("10482/state", "PATCH", change, 200);
        assertEquals("Дополнительная проверка", updated.at("/dossierState/label").asText());
        assertEquals(2, updated.get("version").asInt());
        assertEquals("VERSION_CONFLICT", request("10482/state", "PATCH", change, 409).get("code").asText());
        assertEquals(updated, request("10482", "GET", null, 200));
    }

    @Test void rejectsInvalidTupleAndInvalidPayloadWithoutMutation() throws Exception {
        var original = request("10482", "GET", null, 200);
        String illegal = """
                {"statusId":"UNDER_REVIEW","dossierStateId":"CLOSED","activityId":"INTAKE","version":1}
                """;
        assertEquals("INVALID_OPTION", request("10482/state", "PATCH", illegal, 422).get("code").asText());
        assertEquals("INVALID_REQUEST", request("10482/state", "PATCH", "{}", 400).get("code").asText());
        assertEquals("INVALID_REQUEST", request("10482/state", "PATCH", "{", 400).get("code").asText());
        assertEquals(original, request("10482", "GET", null, 200));
    }

    @Test void changingActivityOnlyIsAllowed() throws Exception {
        String activity = """
                {"statusId":"UNDER_REVIEW","dossierStateId":"IN_PROGRESS","activityId":"INTAKE","version":1}
                """;
        assertEquals("INTAKE", request("10482/state", "PATCH", activity, 200).at("/activity/id").asText());
    }

    @Test void closingRecordRemovesTransitions() throws Exception {
        String close = """
                {"statusId":"PUBLISHED","dossierStateId":"CLOSED","activityId":"ARCHIVE","version":1}
                """;
        assertEquals("CLOSED", request("20715/state", "PATCH", close, 200).at("/dossierState/id").asText());
        assertEquals(0, request("20715/options", "GET", null, 200).get("transitions").size());
        var initiallyClosed = request("31006", "GET", null, 200);
        assertEquals(initiallyClosed, request("31006/state", "PATCH", close, 200));
        String reopen = """
                {"statusId":"SENDED","dossierStateId":"OPEN","activityId":"INTAKE","version":1}
                """;
        assertEquals("INVALID_OPTION", request("31006/state", "PATCH", reopen, 422).get("code").asText());
    }
}
