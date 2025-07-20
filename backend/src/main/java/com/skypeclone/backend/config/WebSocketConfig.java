package com.skypeclone.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        // The "/topic" prefix is used for destinations that all subscribed clients will receive messages from.
        // This is perfect for our dynamic "/topic/messages.{username}" approach.
        registry.enableSimpleBroker("/topic");

        // The "/app" prefix is for messages from clients that should be routed to @MessageMapping methods
        // in our backend controllers.
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // This registers the main WebSocket connection endpoint.
        // setAllowedOriginPatterns("*") is crucial for allowing our mobile app to connect.
        // withSockJS() provides a fallback for older environments.
        registry.addEndpoint("/ws").setAllowedOriginPatterns("*").withSockJS();
    }
}