package com.hobbyhorse.league.client;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import com.hobbyhorse.league.model.Player;

@Component
public class ReportsClient {

    private static final Logger log = LoggerFactory.getLogger(ReportsClient.class);
    private static final Duration TIMEOUT = Duration.ofSeconds(2);

    private final RestClient client;

    public ReportsClient(@Value("${app.reports.url}") String baseUrl) {
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(TIMEOUT)
                .build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(TIMEOUT);

        this.client = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .build();
    }

    public void playerAdded(Player player) {
        try {
            client.post()
                    .uri("/reports")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "teamId", player.getTeamId(),
                            "playerId", player.getId(),
                            "fullName", player.getFullName()))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException e) {
            log.warn("Сервис отчётов недоступен: {}", e.getMessage());
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Сервис отчётов временно недоступен");
        }
    }
}