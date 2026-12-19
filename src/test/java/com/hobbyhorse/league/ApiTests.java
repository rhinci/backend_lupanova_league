package com.hobbyhorse.league;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ApiTests {

    @Value("${local.server.port}")
    private int port;

    private final HttpClient http = HttpClient.newHttpClient();

    private HttpResponse<String> send(String method, String path, String json, String basic)
            throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .method(method, json == null ? BodyPublishers.noBody() : BodyPublishers.ofString(json));
        if (json != null) {
            builder.header("Content-Type", "application/json");
        }
        if (basic != null) {
            String encoded = Base64.getEncoder()
                    .encodeToString(basic.getBytes(StandardCharsets.UTF_8));
            builder.header("Authorization", "Basic " + encoded);
        }
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void createTeamReturns201() throws Exception {
        String username = "ci" + System.nanoTime();
        HttpResponse<String> registered = send("POST", "/auth/register",
                "{\"username\":\"" + username + "\",\"password\":\"qwerty123\"}", null);
        assertEquals(201, registered.statusCode());

        HttpResponse<String> created = send("POST", "/api/teams",
                "{\"name\":\"CI команда\",\"city\":\"Москва\",\"maxPlayers\":10}",
                username + ":qwerty123");
        assertEquals(201, created.statusCode());
        assertTrue(created.body().contains("\"id\""));
    }

    @Test
    void unknownTeamReturns404() throws Exception {
        HttpResponse<String> response = send("GET", "/api/teams/999999", null, null);
        assertEquals(404, response.statusCode());
    }

    @Test
    void changeWithoutLoginReturns401() throws Exception {
        HttpResponse<String> response = send("POST", "/api/teams",
                "{\"name\":\"Без входа\",\"city\":\"Москва\",\"maxPlayers\":10}", null);
        assertEquals(401, response.statusCode());
    }
}