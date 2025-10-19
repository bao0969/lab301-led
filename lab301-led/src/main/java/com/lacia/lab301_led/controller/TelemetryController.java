package com.lacia.lab301_led.controller;

import com.lacia.lab301_led.model.Telemetry;
import com.lacia.lab301_led.repo.TelemetryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/telemetry")
public class TelemetryController {

  @Autowired private TelemetryRepository telemetryRepo;

  @GetMapping("/{deviceId}")
  public List<Telemetry> byDevice(@PathVariable Long deviceId) {
    return telemetryRepo.findByDeviceId(deviceId);
  }
}
