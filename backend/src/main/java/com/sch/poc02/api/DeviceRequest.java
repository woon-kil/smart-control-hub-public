package com.sch.poc02.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class DeviceRequest {
  @NotBlank
  @Size(max = 64)
  public String deviceKey;

  @NotBlank
  @Size(max = 128)
  public String name;

  @Size(max = 64)
  public String streamPath;

  public Double latitude;
  public Double longitude;
}
