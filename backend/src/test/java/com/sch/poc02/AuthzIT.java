package com.sch.poc02;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/**
 * REAL authz against compose Postgres. Uses production SecurityConfig (no TestSecurity permitAll).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AuthzIT {
  @DynamicPropertySource
  static void props(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", () -> "jdbc:postgresql://127.0.0.1:5433/sch_poc02");
    registry.add("spring.datasource.username", () -> "sch");
    registry.add("spring.datasource.password", () -> "sch");
  }

  @LocalServerPort int port;

  private final HttpClient http =
      HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

  @Test
  void unauthenticated_isUnauthorized() throws Exception {
    HttpResponse<String> res =
        http.send(
            HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/devices"))
                .GET()
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(res.statusCode()).isEqualTo(401);
  }

  @Test
  void viewer_cannot_create_device_or_ingest() throws Exception {
    String basic =
        "Basic "
            + Base64.getEncoder()
                .encodeToString("viewer:viewer".getBytes(StandardCharsets.UTF_8));
    HttpResponse<String> create =
        http.send(
            HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/devices"))
                .header("Authorization", basic)
                .header("Content-Type", "application/json")
                .POST(
                    HttpRequest.BodyPublishers.ofString(
                        "{\"deviceKey\":\"v-deny\",\"name\":\"x\",\"streamPath\":\"cam1\"}"))
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(create.statusCode()).isEqualTo(403);

    HttpResponse<String> ingest =
        http.send(
            HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/ingest/events"))
                .header("Authorization", basic)
                .header("Content-Type", "application/json")
                .POST(
                    HttpRequest.BodyPublishers.ofString(
                        "{\"deviceId\":\"v-deny\",\"sourceEventId\":\"1\",\"eventType\":\"ALARM\",\"occurredAt\":\"2026-12-03T00:00:00Z\",\"payload\":\"{}\"}"))
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(ingest.statusCode()).isEqualTo(403);
  }

  @Test
  void operator_can_list_devices() throws Exception {
    String basic =
        "Basic "
            + Base64.getEncoder()
                .encodeToString("operator:operator".getBytes(StandardCharsets.UTF_8));
    HttpResponse<String> res =
        http.send(
            HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/devices"))
                .header("Authorization", basic)
                .GET()
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(res.statusCode()).isEqualTo(200);
  }
}
