package com.sch.poc02.domain;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeviceRepository extends JpaRepository<DeviceEntity, Long> {
  Optional<DeviceEntity> findByDeviceKeyAndDeletedAtIsNull(String deviceKey);

  List<DeviceEntity> findByDeletedAtIsNullOrderByIdAsc();

  boolean existsByDeviceKeyAndDeletedAtIsNull(String deviceKey);
}
