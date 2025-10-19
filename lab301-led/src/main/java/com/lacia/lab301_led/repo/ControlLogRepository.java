package com.lacia.lab301_led.repo;

import com.lacia.lab301_led.model.ControlLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ControlLogRepository extends JpaRepository<ControlLog, Long> {
  List<ControlLog> findByDeviceIdOrderByIdDesc(Long deviceId);
}
