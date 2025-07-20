package com.skypeclone.backend.dto;

import lombok.Data;
import java.time.Instant;

@Data
public class UserDto {
    private Long id;
    private String username;
    private String email;
    private String fullName;
    private String profilePictureUrl;
    private Instant createdAt;
}