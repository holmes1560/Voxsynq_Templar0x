package com.skypeclone.backend.model;

import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

// For JPA annotations
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data; // Lombok annotation for getters, setters, toString, etc.
import lombok.NoArgsConstructor;

@Entity // Marks this class as a JPA entity (a table in the database)
@Table(name = "users", // Specifies the table name in the database
        uniqueConstraints = { // Defines unique constraints
                @UniqueConstraint(columnNames = "username"),
                @UniqueConstraint(columnNames = "email")
        })
@Data // Lombok: generates getters, setters, equals, hashCode, toString
@NoArgsConstructor // Lombok: generates a no-argument constructor
@AllArgsConstructor // Lombok: generates a constructor with all arguments
public class User {

    @Id // Marks this field as the primary key
    @GeneratedValue(strategy = GenerationType.IDENTITY) // Auto-increments the ID
    private Long id;

    @NotBlank // Validation: ensures the field is not null and not empty
    @Size(max = 50) // Validation: ensures the username is at most 50 characters
    private String username;

    @NotBlank
    @Size(max = 120)
    private String password; // This will store the hashed password

    @NotBlank
    @Size(max = 80)
    @Email // Validation: ensures the email is in a valid format
    private String email;

    @Column(nullable = false, updatable = false)
    private Instant createdAt; // <-- ADD THIS FIELD

    @Size(max = 100)
    private String fullName;

    // New fields for enhanced signup experience
    @Size(max = 50)
    private String firstName;

    @Size(max = 50)
    private String lastName;

    @Column(name = "birthday")
    private LocalDate birthday;

    @Size(max = 100)
    private String country;

    @Size(max = 100)
    private String timezone;

    @Size(max = 150)
    private String bio;

    @Size(max = 20)
    private String gender;

    private String profilePictureUrl; // URL to the profile picture

    // Status fields
    @Column(name = "is_online", nullable = false)
    private Boolean isOnline = false;

    @Column(name = "last_seen")
    private Instant lastSeen;

    @Column(name = "status_updated_at")
    private Instant statusUpdatedAt;

    // For Spring Security roles
    @ManyToMany(fetch = FetchType.EAGER) // EAGERly fetch roles with the user
    @JoinTable(name = "user_roles",
            joinColumns = @JoinColumn(name = "user_id"),
            inverseJoinColumns = @JoinColumn(name = "role_id"))
    private Set<Role> roles = new HashSet<>();

    // Constructor for registration (without ID, roles are set by default)
    public User(String username, String email, String password) {
        this.username = username;
        this.email = email;
        this.password = password; // Password should be hashed before saving
        this.isOnline = false;
        this.lastSeen = Instant.now();
        this.statusUpdatedAt = Instant.now();
    }

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
    }
}