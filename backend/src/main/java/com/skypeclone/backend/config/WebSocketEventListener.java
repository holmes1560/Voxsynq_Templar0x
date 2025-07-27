package com.skypeclone.backend.config;

import java.security.Principal;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEvent;
import org.springframework.context.ApplicationListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import com.skypeclone.backend.service.UserStatusService;

@Component
public class WebSocketEventListener implements ApplicationListener<ApplicationEvent> {
    private static final Logger logger = LoggerFactory.getLogger(WebSocketEventListener.class);
    private static final int GRACE_PERIOD_SECONDS = 20;
    private final UserStatusService userStatusService;

    public WebSocketEventListener(UserStatusService userStatusService) {
        this.userStatusService = userStatusService;
    }

    @Override
    public void onApplicationEvent(ApplicationEvent event) {
        if (event instanceof SessionConnectEvent connectEvent) {
            StompHeaderAccessor sha = StompHeaderAccessor.wrap(connectEvent.getMessage());
            Principal principal = sha.getUser();
            if (principal != null) {
                String username = principal.getName();
                logger.info("[WebSocket] CONNECT for user: {}", username);
                userStatusService.markUserOnlineByUsername(username);
            }
        } else if (event instanceof SessionDisconnectEvent disconnectEvent) {
            StompHeaderAccessor sha = StompHeaderAccessor.wrap(disconnectEvent.getMessage());
            Principal principal = sha.getUser();
            if (principal != null) {
                String username = principal.getName();
                logger.info("[WebSocket] DISCONNECT for user: {} (grace {}s)", username, GRACE_PERIOD_SECONDS);
                userStatusService.getUserIdByUsername(username).ifPresent(userId ->
                    userStatusService.markUserOfflineWithGracePeriod(userId, GRACE_PERIOD_SECONDS)
                );
            }
        }
    }
} 