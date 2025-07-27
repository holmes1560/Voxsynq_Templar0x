package com.skypeclone.backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.skypeclone.backend.dto.UserStatusDto;
import com.skypeclone.backend.security.services.UserDetailsImpl;
import com.skypeclone.backend.service.UserStatusService;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/user-status")
public class UserStatusController {

    @Autowired
    private UserStatusService userStatusService;

    /**
     * Get current user's status
     */
    @GetMapping("/my-status")
    public ResponseEntity<UserStatusDto> getMyStatus() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        
        UserStatusDto status = userStatusService.getUserStatus(userDetails.getId());
        return ResponseEntity.ok(status);
    }

    /**
     * Get status of a specific user
     */
    @GetMapping("/{userId}")
    public ResponseEntity<UserStatusDto> getUserStatus(@PathVariable Long userId) {
        UserStatusDto status = userStatusService.getUserStatus(userId);
        if (status != null) {
            return ResponseEntity.ok(status);
        }
        return ResponseEntity.notFound().build();
    }

    /**
     * Get all users' status
     */
    @GetMapping("/all")
    public ResponseEntity<List<UserStatusDto>> getAllUsersStatus() {
        List<UserStatusDto> statuses = userStatusService.getAllUsersStatus();
        return ResponseEntity.ok(statuses);
    }

    /**
     * Update current user's last seen timestamp
     */
    @PostMapping("/update-last-seen")
    public ResponseEntity<Void> updateLastSeen() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        
        userStatusService.updateLastSeen(userDetails.getId());
        return ResponseEntity.ok().build();
    }

    /**
     * WebSocket endpoint to handle user activity
     */
    @MessageMapping("/user.activity")
    public void handleUserActivity(@Payload String message) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserDetailsImpl) {
            UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
            userStatusService.markUserOnline(userDetails.getId());
        }
    }
} 