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

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class GeoDevicesIT {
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

  private String basic() {
    return "Basic "
        + Base64.getEncoder()
            .encodeToString("operator:operator".getBytes(StandardCharsets.UTF_8));
  }

  @Test
  void null_coords_are_unconfigured_zero_is_not_null() throws Exception {
    String key = "geo-" + UUID.randomUUID().toString().substring(0, 8);
    HttpResponse<String> create =
        http.send(
            HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/devices"))
                .header("Authorization", basic())
                .header("Content-Type", "application/json")
                .POST(
                    HttpRequest.BodyPublishers.ofString(
                        "{\"deviceKey\":\""
                            + key
                            + "\",\"name\":\"g\",\"latitude\":0.0,\"longitude\":0.0}"))
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(create.statusCode()).isEqualTo(201);
    JsonNode body = mapper.readTree(create.body());
    assertThat(body.path("hasCoordinates").asBoolean()).isTrue();
    assertThat(body.path("latitude").asDouble()).isEqualTo(0.0);

    String key2 = "geo2-" + UUID.randomUUID().toString().substring(0, 8);
    HttpResponse<String> create2 =
        http.send(
            HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/devices"))
                .header("Authorization", basic())
                .header("Content-Type", "application/json")
                .POST(
                    HttpRequest.BodyPublishers.ofString(
                        "{\"deviceKey\":\"" + key2 + "\",\"name\":\"n\"}"))
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(create2.statusCode()).isEqualTo(201);
    JsonNode body2 = mapper.readTree(create2.body());
    assertThat(body2.path("hasCoordinates").asBoolean()).isFalse();
    assertThat(body2.get("latitude").isNull()).isTrue();
  }

  @Test
  void out_of_range_rejected() throws Exception {
    HttpResponse<String> create =
        http.send(
            HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/devices"))
                .header("Authorization", basic())
                .header("Content-Type", "application/json")
                .POST(
                    HttpRequest.BodyPublishers.ofString(
                        "{\"deviceKey\":\"bad-lat\",\"name\":\"x\",\"latitude\":91.0,\"longitude\":0.0}"))
                .build(),
            HttpResponse.BodyHandlers.ofString());
    assertThat(create.statusCode()).isEqualTo(400);
  }
}
