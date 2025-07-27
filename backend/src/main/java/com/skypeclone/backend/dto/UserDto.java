package com.skypeclone.backend.dto;

import java.time.Instant;

import com.skypeclone.backend.model.User;

import lombok.Data;

@Data
public class UserDto {
    private Long id;
    private String username;
    private String email;
    private String fullName;
    private String profilePictureUrl;
    private Instant createdAt;
    private Boolean isAdmin;
    
    // Status fields
    private Boolean isOnline;
    private String statusText;
    private String statusColor;
    private Instant lastSeen;
    private Instant statusUpdatedAt;

    public UserDto(User user, String baseUrl) {
        this.id = user.getId();
        this.username = user.getUsername();
        this.email = user.getEmail();
        this.fullName = user.getFullName();
        String pic = user.getProfilePictureUrl();
        if (pic != null && !pic.isEmpty() && !pic.startsWith("http://") && !pic.startsWith("https://")) {
            pic = baseUrl + "/uploads/" + pic;
        }
        this.profilePictureUrl = pic;
        this.createdAt = user.getCreatedAt();
        this.isAdmin = false;
        
        // Status information
        this.isOnline = user.getIsOnline();
        this.lastSeen = user.getLastSeen();
        this.statusUpdatedAt = user.getStatusUpdatedAt();
        
        // Create UserStatusDto to get status text and color
        UserStatusDto statusDto = new UserStatusDto(
            user.getId(), 
            user.getUsername(), 
            user.getIsOnline(), 
            user.getLastSeen(), 
            user.getStatusUpdatedAt()
        );
        this.statusText = statusDto.getStatusText();
        this.statusColor = statusDto.getStatusColor();
    }

    public boolean isAdmin() {
        return isAdmin;
    }
    public void setIsAdmin(boolean isAdmin) {
        this.isAdmin = isAdmin;
    }
}