package com.lacia.lab301_led.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class ControlLog {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  private Long deviceId;    // id trong bảng Device
  private String command;   // ON / OFF / TOGGLE
  private String source = "api";
  private LocalDateTime timestamp = LocalDateTime.now();

  public Long getId() { return id; }
  public void setId(Long id) { this.id = id; }
  public Long getDeviceId() { return deviceId; }
  public void setDeviceId(Long deviceId) { this.deviceId = deviceId; }
  public String getCommand() { return command; }
  public void setCommand(String command) { this.command = command; }
  public String getSource() { return source; }
  public void setSource(String source) { this.source = source; }
  public LocalDateTime getTimestamp() { return timestamp; }
  public void setTimestamp(LocalDateTime timestamp) { this.timestamp = timestamp; }
}
