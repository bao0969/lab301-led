package com.lacia.lab301_led.controller;

import com.lacia.lab301_led.model.ControlLog;
import com.lacia.lab301_led.repo.ControlLogRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/control-log")
public class ControlLogController {

  @Autowired private ControlLogRepository controlRepo;

  @GetMapping("/{deviceId}")
  public List<ControlLog> logs(@PathVariable Long deviceId) {
    return controlRepo.findByDeviceIdOrderByIdDesc(deviceId);
  }
}
