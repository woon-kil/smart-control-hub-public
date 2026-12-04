package com.sch.poc02.api;

import com.sch.poc02.domain.DeviceEntity;
import com.sch.poc02.domain.DeviceRepository;
import com.sch.poc02.geo.GeoValidation;
import jakarta.validation.Valid;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/devices")
public class DeviceController {
  private final DeviceRepository devices;

  public DeviceController(DeviceRepository devices) {
    this.devices = devices;
  }

  @GetMapping
  public List<Map<String, Object>> list(@RequestParam(required = false) String q) {
    String query = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
    return devices.findByDeletedAtIsNullOrderByIdAsc().stream()
        .filter(
            d ->
                query.isEmpty()
                    || d.getDeviceKey().toLowerCase(Locale.ROOT).contains(query)
                    || d.getName().toLowerCase(Locale.ROOT).contains(query))
        .map(this::toMap)
        .toList();
  }

  @GetMapping("/{deviceKey}")
  public Map<String, Object> get(@PathVariable String deviceKey) {
    DeviceEntity d =
        devices
            .findByDeviceKeyAndDeletedAtIsNull(deviceKey)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "device not found"));
    return toMap(d);
  }

  @GetMapping("/{deviceKey}/stream")
  public Map<String, Object> stream(@PathVariable String deviceKey) {
    DeviceEntity d =
        devices
            .findByDeviceKeyAndDeletedAtIsNull(deviceKey)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "device not found"));
    String path = d.getStreamPath() == null ? "" : d.getStreamPath().trim();
    boolean configured = !path.isEmpty();
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("deviceKey", d.getDeviceKey());
    body.put("configured", configured);
    body.put("streamPath", path);
    body.put("whepPath", configured ? "/" + path + "/whep" : "");
    body.put("status", d.getStatus());
    return body;
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public Map<String, Object> create(@Valid @RequestBody DeviceRequest request) {
    if (devices.existsByDeviceKeyAndDeletedAtIsNull(request.deviceKey)) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "device already exists");
    }
    GeoValidation.validateOptional(request.latitude, request.longitude);
    DeviceEntity d = new DeviceEntity();
    d.setDeviceKey(request.deviceKey);
    d.setName(request.name);
    d.setStreamPath(request.streamPath);
    d.setLatitude(request.latitude);
    d.setLongitude(request.longitude);
    d.setStatus("REGISTERED");
    d.setUpdatedAt(Instant.now());
    return toMap(devices.save(d));
  }

  @PatchMapping("/{deviceKey}/status")
  public Map<String, Object> patchStatus(
      @PathVariable String deviceKey, @RequestBody Map<String, String> body) {
    DeviceEntity d =
        devices
            .findByDeviceKeyAndDeletedAtIsNull(deviceKey)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "device not found"));
    String status = body.get("status");
    if (status == null || status.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "status required");
    }
    d.setStatus(status.trim());
    d.setUpdatedAt(Instant.now());
    return toMap(devices.save(d));
  }

  private Map<String, Object> toMap(DeviceEntity d) {
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("id", d.getId());
    body.put("deviceKey", d.getDeviceKey());
    body.put("name", d.getName());
    body.put("streamPath", d.getStreamPath() == null ? "" : d.getStreamPath());
    body.put("latitude", d.getLatitude());
    body.put("longitude", d.getLongitude());
    body.put("hasCoordinates", GeoValidation.hasCoordinates(d.getLatitude(), d.getLongitude()));
    body.put("status", d.getStatus());
    return body;
  }
}
