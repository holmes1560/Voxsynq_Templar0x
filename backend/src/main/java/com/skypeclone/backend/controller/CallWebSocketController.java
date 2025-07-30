package com.skypeclone.backend.controller;

import java.security.Principal;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import com.skypeclone.backend.dto.CallSignalMessage;
import com.skypeclone.backend.model.Call;
import com.skypeclone.backend.service.CallService;

@Controller
public class CallWebSocketController {
    private static final Logger logger = LoggerFactory.getLogger(CallWebSocketController.class);

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private CallService callService;

    @MessageMapping("/call.signal")
    public void handleCallSignal(@Payload CallSignalMessage message, Principal principal) {
        logger.info("Received call signal: {} from {} to {}", message.getType(), message.getFromUserId(), message.getToUserId());
        
        // Log the full message for debugging
        logger.info("Full call signal message: {}", message);
        
        // Forward the message to the recipient's topic
        String destination = "/topic/call/" + message.getToUserId();
        logger.info("Forwarding call signal to destination: {}", destination);
        messagingTemplate.convertAndSend(destination, message);

        // Handle call state transitions
        if ("CALL_END".equals(message.getType()) && message.getCallId() != null) {
            // If call is not connected, treat as CANCELLED (caller hung up before answer)
            Call call = callService.getCallById(message.getCallId());
            if (call.getStatus() == com.skypeclone.backend.model.CallStatus.ONGOING) {
                callService.cancelByCaller(message.getCallId());
            } else {
                callService.endCall(message.getCallId(), com.skypeclone.backend.model.CallStatus.ENDED);
            }
        } else if ("CALL_REJECT".equals(message.getType()) && message.getCallId() != null) {
            callService.endCall(message.getCallId(), com.skypeclone.backend.model.CallStatus.DECLINED);
        } else if ("CALL_TIMEOUT".equals(message.getType()) && message.getCallId() != null) {
            callService.timeoutNoAnswer(message.getCallId());
        }
    }

    @MessageMapping("/call.heartbeat")
    public void handleCallHeartbeat(@Payload CallSignalMessage message, Principal principal) {
        if (message.getCallId() != null) {
            callService.updateCallHeartbeat(message.getCallId());
            logger.info("Received call heartbeat for callId {} from user {}", message.getCallId(), message.getFromUserId());
        }
    }
} 