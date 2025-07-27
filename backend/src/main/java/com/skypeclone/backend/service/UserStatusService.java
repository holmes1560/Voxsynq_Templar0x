package com.skypeclone.backend.service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import com.skypeclone.backend.dto.UserStatusDto;
import com.skypeclone.backend.model.User;
import com.skypeclone.backend.repository.UserRepository;

@Service
public class UserStatusService {

    // Timeout for considering a user offline (5 minutes)
    private static final long OFFLINE_TIMEOUT_MINUTES = 5;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    /**
     * Update user's online status
     */
    public void updateUserStatus(Long userId, boolean isOnline) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            user.setIsOnline(isOnline);
            user.setStatusUpdatedAt(Instant.now());
            
            if (isOnline) {
                user.setLastSeen(Instant.now());
            }
            
            userRepository.save(user);
            
            // Broadcast status update to all users
            broadcastUserStatus(user);
        }
    }

    /**
     * Update user's last seen timestamp (called when user performs any action)
     */
    public void updateLastSeen(Long userId) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            user.setLastSeen(Instant.now());
            user.setStatusUpdatedAt(Instant.now());
            userRepository.save(user);
            
            // Broadcast status update to all users
            broadcastUserStatus(user);
        }
    }

    /**
     * Get user status DTO
     */
    public UserStatusDto getUserStatus(Long userId) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            return new UserStatusDto(
                user.getId(),
                user.getUsername(),
                user.getIsOnline(),
                user.getLastSeen(),
                user.getStatusUpdatedAt()
            );
        }
        return null;
    }

    /**
     * Get all users' status
     */
    public List<UserStatusDto> getAllUsersStatus() {
        List<User> users = userRepository.findAll();
        return users.stream()
            .map(user -> new UserStatusDto(
                user.getId(),
                user.getUsername(),
                user.getIsOnline(),
                user.getLastSeen(),
                user.getStatusUpdatedAt()
            ))
            .toList();
    }

    /**
     * Get user ID by username
     */
    public java.util.Optional<Long> getUserIdByUsername(String username) {
        return userRepository.findByUsername(username).map(User::getId);
    }

    // Remove the scheduled task for offline detection
    // @Scheduled(fixedRate = 60000) // 60 seconds
    // public void checkInactiveUsers() {
    //     Instant cutoffTime = Instant.now().minusSeconds(OFFLINE_TIMEOUT_MINUTES * 60);
    //     List<User> activeUsers = userRepository.findByIsOnlineTrue();
    //     for (User user : activeUsers) {
    //         if (user.getLastSeen() != null && user.getLastSeen().isBefore(cutoffTime)) {
    //             user.setIsOnline(false);
    //             user.setStatusUpdatedAt(Instant.now());
    //             userRepository.save(user);
    //             broadcastUserStatus(user);
    //         }
    //     }
    // }

    /**
     * Mark user as online (called when user logs in or connects)
     */
    public void markUserOnline(Long userId) {
        updateUserStatus(userId, true);
    }

    /**
     * Mark user as offline (called when user logs out or disconnects)
     */
    public void markUserOffline(Long userId) {
        updateUserStatus(userId, false);
    }

    /**
     * Mark user as offline after a grace period (in seconds)
     */
    public void markUserOfflineWithGracePeriod(Long userId, int graceSeconds) {
        new Thread(() -> {
            try {
                Thread.sleep(graceSeconds * 1000L);
            } catch (InterruptedException e) {
                // Ignore
            }
            Optional<User> userOpt = userRepository.findById(userId);
            if (userOpt.isPresent()) {
                User user = userOpt.get();
                // Only mark offline if still online (hasn't reconnected)
                if (Boolean.TRUE.equals(user.getIsOnline())) {
                    user.setIsOnline(false);
                    user.setStatusUpdatedAt(Instant.now());
                    user.setLastSeen(Instant.now());
                    userRepository.save(user);
                    broadcastUserStatus(user);
                }
            }
        }).start();
    }

    /**
     * Mark user as online by username (for connect event)
     */
    public void markUserOnlineByUsername(String username) {
        Optional<User> userOpt = userRepository.findByUsername(username);
        userOpt.ifPresent(user -> updateUserStatus(user.getId(), true));
    }

    /**
     * Broadcast user status to all connected clients
     */
    private void broadcastUserStatus(User user) {
        UserStatusDto statusDto = new UserStatusDto(
            user.getId(),
            user.getUsername(),
            user.getIsOnline(),
            user.getLastSeen(),
            user.getStatusUpdatedAt()
        );
        
        // Broadcast to all users
        messagingTemplate.convertAndSend("/topic/user.status", statusDto);
    }
} 