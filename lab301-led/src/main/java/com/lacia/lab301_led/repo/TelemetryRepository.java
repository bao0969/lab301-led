package com.lacia.lab301_led.repo;

import com.lacia.lab301_led.model.Telemetry;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TelemetryRepository extends JpaRepository<Telemetry, Long> {
  List<Telemetry> findByDeviceId(Long deviceId);
}
