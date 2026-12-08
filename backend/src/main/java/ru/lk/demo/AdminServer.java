package ru.lk.demo;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import ru.lk.demo.AppealStore.Change;
import ru.lk.demo.AppealStore.Problem;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.util.Map;
import java.util.regex.Pattern;

public final class AdminServer {
    private static final ObjectMapper JSON = new ObjectMapper()
            .enable(DeserializationFeature.FAIL_ON_READING_DUP_TREE_KEY)
            .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS);
    private static final Pattern ROUTE = Pattern.compile("/api/appeals/([^/]+)(?:/(options|state))?");
    private static final int MAX_BYTES = 8192;

    public static void main(String[] args) throws IOException {
        int port = args.length == 0 ? 8080 : Integer.parseInt(args[0]);
        var server = start(port);
        Runtime.getRuntime().addShutdownHook(new Thread(() -> server.stop(0)));
        System.out.println("Local appeal demo API: http://127.0.0.1:" + server.getAddress().getPort());
    }

    static HttpServer start(int port) throws IOException {
        var store = new AppealStore();
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);
        server.createContext("/", exchange -> handle(exchange, store));
        server.start();
        return server;
    }

    private static void handle(HttpExchange exchange, AppealStore store) throws IOException {
        try (exchange) {
            Object body;
            int status;
            try {
                body = route(exchange, store);
                status = 200;
            } catch (Problem p) {
                status = p.status;
                body = Map.of("code", p.code, "message", p.getMessage());
            }
            byte[] bytes = JSON.writeValueAsBytes(body);
            exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
            exchange.getResponseHeaders().set("Cache-Control", "no-store");
            exchange.sendResponseHeaders(status, bytes.length);
            exchange.getResponseBody().write(bytes);
        }
    }

    private static Object route(HttpExchange exchange, AppealStore store) throws IOException {
        var match = ROUTE.matcher(exchange.getRequestURI().getPath());
        if (!match.matches()) {
            throw new Problem(404, "NOT_FOUND", "Метод API не найден");
        }
        String resource = match.group(2);
        String expectedMethod = "state".equals(resource) ? "PATCH" : "GET";
        if (!expectedMethod.equals(exchange.getRequestMethod())) {
            exchange.getResponseHeaders().set("Allow", expectedMethod);
            throw new Problem(405, "METHOD_NOT_ALLOWED", "Используйте метод " + expectedMethod);
        }
        var entry = store.lookup(match.group(1));
        if (resource == null) {
            return entry.view();
        }
        if (resource.equals("options")) {
            return entry.options();
        }
        return entry.apply(readChange(exchange));
    }

    private static Change readChange(HttpExchange exchange) throws IOException {
        String type = exchange.getRequestHeaders().getFirst("Content-Type");
        if (type == null || !type.split(";", 2)[0].trim().equalsIgnoreCase("application/json")) {
            throw new Problem(415, "UNSUPPORTED_MEDIA_TYPE", "Ожидается application/json");
        }
        byte[] bytes = exchange.getRequestBody().readNBytes(MAX_BYTES + 1);
        if (bytes.length > MAX_BYTES) {
            throw new Problem(413, "PAYLOAD_TOO_LARGE", "Превышен размер тела запроса");
        }
        JsonNode node;
        try {
            node = JSON.readTree(bytes);
        } catch (JsonProcessingException e) {
            throw invalid();
        }
        if (node == null || !node.isObject() || node.size() != 4) {
            throw invalid();
        }
        var version = node.path("version");
        if (!version.isIntegralNumber() || !version.canConvertToInt() || version.intValue() < 1) {
            throw invalid();
        }
        return new Change(requiredId(node, "statusId"), requiredId(node, "dossierStateId"),
                requiredId(node, "activityId"), version.intValue());
    }

    private static String requiredId(JsonNode node, String field) {
        var value = node.path(field);
        if (!value.isTextual() || value.textValue().isBlank()) {
            throw invalid();
        }
        return value.textValue();
    }

    private static Problem invalid() {
        return new Problem(400, "INVALID_REQUEST", "Укажите statusId, dossierStateId, activityId и целую положительную version");
    }
}
