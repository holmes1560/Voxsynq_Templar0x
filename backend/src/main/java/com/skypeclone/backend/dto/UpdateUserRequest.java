package com.skypeclone.backend.dto;

import java.time.LocalDate;
import lombok.Data;

@Data
public class UpdateUserRequest {
    private String firstName;
    private String lastName;
    private LocalDate birthday;
    private String country;
    private String timezone;
    private String bio;
    private String gender;
    private String profilePictureUrl;
    private String fullName;
} 