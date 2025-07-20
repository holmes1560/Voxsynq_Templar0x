package com.skypeclone.backend.dto;

import lombok.Data;
import java.time.Instant;

@Data
public class MessageDto {
    private Long id;
    private Long senderId;
    private String senderUsername;
    private Long recipientId;
    private String recipientUsername;
    private String content;
    private Instant timestamp;
}