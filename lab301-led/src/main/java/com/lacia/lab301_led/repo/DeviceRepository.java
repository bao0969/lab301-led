package com.lacia.lab301_led.repo;

import com.lacia.lab301_led.model.Device;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeviceRepository extends JpaRepository<Device, Long> {}
