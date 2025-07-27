package com.skypeclone.backend.dto;

import java.time.Duration;
import java.time.Instant;

import lombok.Data;

@Data
public class UserStatusDto {
    private Long userId;
    private String username;
    private Boolean isOnline;
    private String statusText;
    private String statusColor;
    private Instant lastSeen;
    private Instant statusUpdatedAt;

    public UserStatusDto(Long userId, String username, Boolean isOnline, Instant lastSeen, Instant statusUpdatedAt) {
        this.userId = userId;
        this.username = username;
        this.isOnline = isOnline;
        this.lastSeen = lastSeen;
        this.statusUpdatedAt = statusUpdatedAt;
        
        // Calculate status text and color based on online status and last seen time
        if (isOnline) {
            this.statusText = "Online";
            this.statusColor = "#4CAF50"; // Green
        } else {
            Duration timeSinceLastSeen = Duration.between(lastSeen, Instant.now());
            long minutes = timeSinceLastSeen.toMinutes();
            long hours = timeSinceLastSeen.toHours();
            long days = timeSinceLastSeen.toDays();
            
            if (minutes < 60) {
                this.statusText = "Last seen " + minutes + " minute" + (minutes != 1 ? "s" : "") + " ago";
                this.statusColor = "#FF9800"; // Orange/Yellow
            } else if (hours < 24) {
                this.statusText = "Last seen " + hours + " hour" + (hours != 1 ? "s" : "") + " ago";
                this.statusColor = "#FF9800"; // Orange/Yellow
            } else if (days < 7) {
                this.statusText = "Last seen " + days + " day" + (days != 1 ? "s" : "") + " ago";
                this.statusColor = "#F44336"; // Red
            } else {
                long weeks = days / 7;
                this.statusText = "Last seen " + weeks + " week" + (weeks != 1 ? "s" : "") + " ago";
                this.statusColor = "#F44336"; // Red
            }
        }
    }
} 