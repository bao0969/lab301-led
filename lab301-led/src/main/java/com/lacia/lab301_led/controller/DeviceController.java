package com.lacia.lab301_led.controller;

import com.lacia.lab301_led.model.Device;
import com.lacia.lab301_led.model.ControlLog;
import com.lacia.lab301_led.repo.DeviceRepository;
import com.lacia.lab301_led.repo.ControlLogRepository;
import com.lacia.lab301_led.service.MqttService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/devices")
public class DeviceController {

  @Autowired private DeviceRepository deviceRepo;
  @Autowired(required = false) private ControlLogRepository controlRepo; // nếu không dùng có thể bỏ
  @Autowired private MqttService mqtt;

  @GetMapping
  public List<Device> all() { return deviceRepo.findAll(); }

  @PostMapping
  public Device create(@RequestBody Device d) { return deviceRepo.save(d); }

  // body: "ON" | "OFF" | "TOGGLE"
  @PostMapping("/{id}/control")
  public String control(@PathVariable Long id, @RequestBody String payload) {
    var d = deviceRepo.findById(id).orElse(null);
    if (d == null) return "Device not found";

    var cmd = payload.trim();
    mqtt.publish(d.getTopic(), cmd);

    if (controlRepo != null) {
      var log = new ControlLog();
      log.setDeviceId(id);
      log.setCommand(cmd);
      log.setSource("api");
      controlRepo.save(log);
    }

    return "Published [" + cmd + "] to " + d.getTopic();
  }
}
