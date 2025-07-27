package com.skypeclone.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository; // Spring Data JPA base repository
import org.springframework.stereotype.Repository;

import com.skypeclone.backend.model.User;

@Repository // Marks this as a Spring Data repository
public interface UserRepository extends JpaRepository<User, Long> { // <EntityType, PrimaryKeyType>

    // Custom query methods (Spring Data JPA creates implementations automatically)
    Optional<User> findByUsername(String username); // Find a user by their username

    Boolean existsByUsername(String username); // Check if a username already exists

    Boolean existsByEmail(String email); // Check if an email already exists
    
    // Find all online users
    List<User> findByIsOnlineTrue();
}