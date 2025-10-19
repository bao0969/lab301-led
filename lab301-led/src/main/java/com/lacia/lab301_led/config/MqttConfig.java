package com.lacia.lab301_led.config;

import com.lacia.lab301_led.model.Telemetry;
import com.lacia.lab301_led.repo.TelemetryRepository;
import org.eclipse.paho.client.mqttv3.MqttConnectOptions;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.*;
import org.springframework.integration.annotation.ServiceActivator;
import org.springframework.integration.channel.DirectChannel;
import org.springframework.integration.mqtt.core.DefaultMqttPahoClientFactory;
import org.springframework.integration.mqtt.core.MqttPahoClientFactory;
import org.springframework.integration.mqtt.inbound.MqttPahoMessageDrivenChannelAdapter;
import org.springframework.integration.mqtt.outbound.MqttPahoMessageHandler;
import org.springframework.integration.mqtt.support.DefaultPahoMessageConverter;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessageHandler;

@Configuration
public class MqttConfig {

    @Value("${iot.mqtt.broker}")
    private String broker;

    @Value("${iot.mqtt.clientId}")
    private String clientId;

    @Value("${iot.mqtt.topic.cmd}")
    private String cmdTopic;

    @Value("${iot.mqtt.topic.status}")
    private String statusTopic;

    @Autowired
    private TelemetryRepository telemetryRepo;

    // ===== 1. Factory MQTT =====
    @Bean
    public MqttPahoClientFactory mqttClientFactory() {
        DefaultMqttPahoClientFactory factory = new DefaultMqttPahoClientFactory();
        MqttConnectOptions options = new MqttConnectOptions();
        options.setServerURIs(new String[]{broker});
        options.setAutomaticReconnect(true);
        options.setCleanSession(true);
        factory.setConnectionOptions(options);
        return factory;
    }

    // ===== 2. Inbound: Nhận dữ liệu từ ESP32 =====
    @Bean
    public MessageChannel mqttInputChannel() {
        return new DirectChannel();
    }

    @Bean
    public MqttPahoMessageDrivenChannelAdapter inboundAdapter() {
        String inboundId = clientId + "-in"; // khác với outbound ID
        MqttPahoMessageDrivenChannelAdapter adapter =
                new MqttPahoMessageDrivenChannelAdapter(inboundId, mqttClientFactory(), statusTopic);
        adapter.setCompletionTimeout(5000);
        adapter.setConverter(new DefaultPahoMessageConverter());
        adapter.setQos(1);
        adapter.setAutoStartup(true); // ✅ đảm bảo subscribe khi app khởi động
        adapter.setOutputChannel(mqttInputChannel());
        return adapter;
    }

    @Bean
    @ServiceActivator(inputChannel = "mqttInputChannel")
    public MessageHandler inboundHandler() {
        return message -> {
            String topic = (String) message.getHeaders().get("mqtt_receivedTopic");
            String payload = String.valueOf(message.getPayload());
            System.out.printf("📥 [MQTT-IN] Topic: %s | Payload: %s%n", topic, payload);

            try {
                Telemetry telemetry = new Telemetry();
                telemetry.setDeviceId(1L);
                telemetry.setPayload(payload);
                telemetryRepo.save(telemetry);
                System.out.println("✅ Dữ liệu đã lưu vào PostgreSQL");
            } catch (Exception e) {
                System.err.println("❌ Lỗi khi lưu telemetry: " + e.getMessage());
            }
        };
    }

    // ===== 3. Outbound: Gửi lệnh tới ESP32 =====
    @Bean
    public MessageChannel mqttOutboundChannel() {
        return new DirectChannel();
    }

    @Bean
    @ServiceActivator(inputChannel = "mqttOutboundChannel")
    public MessageHandler mqttOutbound() {
        String outboundId = clientId + "-out";
        MqttPahoMessageHandler handler =
                new MqttPahoMessageHandler(outboundId, mqttClientFactory());
        handler.setAsync(true);
        handler.setDefaultTopic(cmdTopic);
        handler.setDefaultQos(1);
        return handler;
    }
}
