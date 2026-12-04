package com.sch.poc02;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** REAL PG: streamPath blank must not default to cam1. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class DeviceStreamIT {
  @DynamicPropertySource
  static void props(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", () -> "jdbc:postgresql://127.0.0.1:5433/sch_poc02");
    registry.add("spring.datasource.username", () -> "sch");
    registry.add("spring.datasource.password", () -> "sch");
  }

  @LocalServerPort int port;

  private final HttpClient http =
      HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
  private final ObjectMapper mapper = new ObjectMapper();

  private String operatorBasic() {
    return "Basic "
        + Base64.getEncoder()
            .encodeToString("operator:operator".getBytes(StandardCharsets.UTF_8));
  }

  @Test
  void blank_stream_path_is_unconfigured_not_cam1() throws Exception {
    String key = "stream-" + UUID.randomUUID().toString().substring(0, 8);
    HttpResponse<String> create =
        http.send(
            HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/devices"))
                .header("Authorization", operatorBasic())
                .header("Content-Type", "application/json")
                .POST(
                    HttpRequest.BodyPublishers.ofString(
                        "{\"deviceKey\":\"" + key + "\",\"name\":\"no-stream\"}"))
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(create.statusCode()).isEqualTo(201);

    HttpResponse<String> stream =
        http.send(
            HttpRequest.newBuilder(
                    URI.create("http://127.0.0.1:" + port + "/api/v1/devices/" + key + "/stream"))
                .header("Authorization", operatorBasic())
                .GET()
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(stream.statusCode()).isEqualTo(200);
    JsonNode body = mapper.readTree(stream.body());
    assertThat(body.path("configured").asBoolean()).isFalse();
    assertThat(body.path("streamPath").asText()).isEmpty();
    assertThat(body.path("whepPath").asText()).isEmpty();
    assertThat(body.path("streamPath").asText()).isNotEqualTo("cam1");
  }
}
