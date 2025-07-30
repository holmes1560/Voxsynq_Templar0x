package com.skypeclone.backend.service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.skypeclone.backend.dto.ChangePasswordRequest;
import com.skypeclone.backend.dto.UpdateUserRequest;
import com.skypeclone.backend.dto.UserDto;
import com.skypeclone.backend.dto.UserStatusDto;
import com.skypeclone.backend.model.User;
import com.skypeclone.backend.repository.CallRepository;
import com.skypeclone.backend.repository.GroupMemberRepository;
import com.skypeclone.backend.repository.GroupReadStatusRepository;
import com.skypeclone.backend.repository.GroupRepository;
import com.skypeclone.backend.repository.MessageRepository;
import com.skypeclone.backend.repository.PrivateChatReadStatusRepository;
import com.skypeclone.backend.repository.UserRepository;

@Service
public class UserService {

    @Value("${app.baseUrl:http://192.168.0.151:8080}")
    private String baseUrl;
    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private MessageService messageService;

    @Autowired
    private UserStatusService userStatusService;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private GroupMemberRepository groupMemberRepository;

    @Autowired
    private PrivateChatReadStatusRepository privateChatReadStatusRepository;

    @Autowired
    private CallRepository callRepository;

    @Autowired
    private GroupReadStatusRepository groupReadStatusRepository;

    @Autowired
    private GroupRepository groupRepository;

    public List<UserDto> getAllUsers() {
        List<User> users = userRepository.findAll();
        // Convert User entities to UserDto to avoid sending sensitive data like passwords
        return users.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public UserDto getCurrentUser(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return convertToDto(user);
    }

    public boolean isUsernameAvailable(String username) {
        return !userRepository.existsByUsername(username);
    }

    public UserDto updateCurrentUser(String username, UpdateUserRequest req) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        // Update basic fields
        if (req.getFirstName() != null && !req.getFirstName().isEmpty()) {
            user.setFirstName(req.getFirstName());
        }
        if (req.getLastName() != null && !req.getLastName().isEmpty()) {
            user.setLastName(req.getLastName());
        }
        if (req.getBirthday() != null) {
            user.setBirthday(req.getBirthday());
        }
        if (req.getCountry() != null && !req.getCountry().isEmpty()) {
            user.setCountry(req.getCountry());
        }
        if (req.getTimezone() != null && !req.getTimezone().isEmpty()) {
            user.setTimezone(req.getTimezone());
        }
        if (req.getBio() != null && !req.getBio().isEmpty()) {
            user.setBio(req.getBio());
        }
        if (req.getGender() != null && !req.getGender().isEmpty()) {
            user.setGender(req.getGender());
        }
        if (req.getProfilePictureUrl() != null) {
            // Store only the file name if a full URL is provided
            String url = req.getProfilePictureUrl();
            if (url != null && (url.startsWith("http://") || url.startsWith("https://"))) {
                int lastSlash = url.lastIndexOf("/");
                if (lastSlash != -1) {
                    url = url.substring(lastSlash + 1);
                }
            }
            user.setProfilePictureUrl(url);
        }
        if (req.getFullName() != null) {
            user.setFullName(req.getFullName());
        }
        
        userRepository.save(user);
        return convertToDto(user);
    }

    public void changePassword(String username, ChangePasswordRequest req) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (!passwordEncoder.matches(req.getCurrentPassword(), user.getPassword())) {
            throw new RuntimeException("Current password is incorrect");
        }
        user.setPassword(passwordEncoder.encode(req.getNewPassword()));
        userRepository.save(user);
    }

    @Transactional
    public void deleteCurrentUser(String username) {
        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            
            // Delete all messages sent by this user
            messageRepository.deleteBySender(user);
            
            // Delete all messages received by this user (where they are the recipient)
            messageRepository.deleteByRecipient(user);
            
            // Delete all group memberships
            groupMemberRepository.deleteByUser(user);
            
            // Delete all read status records
            privateChatReadStatusRepository.deleteByUserOrOtherUser(user, user);
            
            // Delete all group read status records
            groupReadStatusRepository.deleteByUser(user);
            
            // Delete all groups created by this user
            groupRepository.deleteByCreatedBy(user);
            
            // Delete all calls involving this user
            callRepository.deleteByCallerOrCallee(user, user);
            
            // Finally delete the user
            userRepository.delete(user);
        }
    }

    public UserDto convertToDto(User user) {
        return new UserDto(user, baseUrl);
    }

    /**
     * Get online users that the current user is currently chatting with
     */
    public List<UserDto> getOnlineChatContacts(Long currentUserId) {
        // Get all conversations for the current user
        var conversations = messageService.getConversations(currentUserId);
        
        // Extract unique user IDs from conversations (excluding the current user)
        var chatUserIds = conversations.stream()
            .flatMap(convo -> {
                if (convo.getSenderId().equals(currentUserId)) {
                    return java.util.stream.Stream.of(convo.getRecipientId());
                } else {
                    return java.util.stream.Stream.of(convo.getSenderId());
                }
            })
            .distinct()
            .collect(Collectors.toList());
        
        // Get online status for all users
        var allUserStatuses = userStatusService.getAllUsersStatus();
        var onlineUserIds = allUserStatuses.stream()
            .filter(UserStatusDto::getIsOnline)
            .map(UserStatusDto::getUserId)
            .collect(Collectors.toSet());
        
        // Filter chat contacts to only include online users
        var onlineChatUserIds = chatUserIds.stream()
            .filter(onlineUserIds::contains)
            .collect(Collectors.toList());
        
        // Get user details for online chat contacts
        return onlineChatUserIds.stream()
            .map(userId -> {
                User user = userRepository.findById(userId).orElse(null);
                return user != null ? convertToDto(user) : null;
            })
            .filter(user -> user != null)
            .collect(Collectors.toList());
    }
}