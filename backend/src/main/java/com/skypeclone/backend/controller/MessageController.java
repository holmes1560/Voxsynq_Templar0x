package com.skypeclone.backend.controller;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.skypeclone.backend.dto.MessageDto;
import com.skypeclone.backend.model.Message;
import com.skypeclone.backend.model.User;
import com.skypeclone.backend.repository.GroupMemberRepository;
import com.skypeclone.backend.security.services.UserDetailsImpl;
import com.skypeclone.backend.service.MessageService;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/messages")
public class MessageController {

    @Autowired
    private MessageService messageService;
    @Autowired
    private SimpMessagingTemplate messagingTemplate;
    @Autowired
    private GroupMemberRepository groupMemberRepository;
    @Autowired
    private com.skypeclone.backend.repository.UserRepository userRepository;

    // This endpoint handles fetching the list of all conversations for the logged-in user.
    @GetMapping("/conversations")
    public ResponseEntity<List<MessageDto>> getMyConversations() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long currentUserId = userDetails.getId();

        return ResponseEntity.ok(messageService.getConversations(currentUserId));
    }

    // --- THE CORRECTED ENDPOINT ---
    // This endpoint handles fetching the specific message history between two users.
    // The path is now "/history/{otherUserId}", making it unambiguous.
    @GetMapping("/history/{otherUserId}")
    public ResponseEntity<List<MessageDto>> getChatHistory(@PathVariable Long otherUserId) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long currentUserId = userDetails.getId();

        List<MessageDto> chatHistory = messageService.getChatHistory(currentUserId, otherUserId);
        return ResponseEntity.ok(chatHistory);
    }

    // --- GROUP CHAT ENDPOINTS ---
    @GetMapping("/group/{groupId}")
    public ResponseEntity<List<MessageDto>> getGroupMessages(@PathVariable Long groupId) {
        return ResponseEntity.ok(messageService.getGroupMessages(groupId));
    }

    @PostMapping("/group/{groupId}")
    public ResponseEntity<MessageDto> sendGroupMessage(@PathVariable Long groupId, @RequestBody MessageDto messageDto) {
        MessageDto saved = messageService.saveGroupMessage(groupId, messageDto);

        // Broadcast to all group members
        List<com.skypeclone.backend.model.GroupMember> members = groupMemberRepository.findAllByGroupId(groupId);
        for (com.skypeclone.backend.model.GroupMember member : members) {
            User user = member.getUser();
            String destination = "/topic/messages." + user.getUsername();
            messagingTemplate.convertAndSend(destination, saved);
        }

        return ResponseEntity.ok(saved);
    }

    @PostMapping("/reply")
    public ResponseEntity<MessageDto> replyToMessage(@RequestBody MessageDto messageDto, @RequestParam Long replyToId) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long senderId = userDetails.getId();
        Message message = messageService.replyToMessage(senderId, messageDto.getRecipientId(), messageDto.getContent(), replyToId);
        return ResponseEntity.ok(messageService.convertToDto(message));
    }

    @PutMapping("/{id}")
    public ResponseEntity<MessageDto> editMessage(@PathVariable Long id, @RequestBody MessageDto messageDto) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long userId = userDetails.getId();
        Message message = messageService.editMessage(id, userId, messageDto.getContent());
        return ResponseEntity.ok(messageService.convertToDto(message));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMessage(@PathVariable Long id) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long userId = userDetails.getId();
        
        // Get the message before deleting to know who to notify
        Message message = messageService.getMessageById(id);
        if (message == null) {
            return ResponseEntity.notFound().build();
        }
        
        messageService.deleteMessage(id, userId);
        
        // Send WebSocket notification to update chat list
        java.util.Map<String, Object> deleteNotification = new java.util.HashMap<>();
        deleteNotification.put("type", "messageDeleted");
        deleteNotification.put("messageId", id);
        deleteNotification.put("deletedBy", userId);
        
        // Notify all relevant users
        if (message.getGroup() != null) {
            // Group message - notify all group members
            List<com.skypeclone.backend.model.GroupMember> members = groupMemberRepository.findAllByGroupId(message.getGroup().getId());
            for (com.skypeclone.backend.model.GroupMember member : members) {
                User user = member.getUser();
                String destination = "/topic/messages." + user.getUsername();
                messagingTemplate.convertAndSend(destination, deleteNotification);
                
                // Also send through group channel for group-specific updates
                String groupDestination = "/topic/group." + user.getUsername();
                messagingTemplate.convertAndSend(groupDestination, deleteNotification);
            }
        } else {
            // Private message - notify both sender and recipient
            String senderDestination = "/topic/messages." + message.getSender().getUsername();
            String recipientDestination = "/topic/messages." + message.getRecipient().getUsername();
            messagingTemplate.convertAndSend(senderDestination, deleteNotification);
            messagingTemplate.convertAndSend(recipientDestination, deleteNotification);
        }
        
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("")
    public ResponseEntity<Void> deleteMessages(@RequestParam("ids") String ids) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long userId = userDetails.getId();
        java.util.List<Long> idList = Arrays.stream(ids.split(",")).map(Long::parseLong).toList();
        
        // Get messages before deleting to know who to notify
        List<Message> messages = messageService.getMessagesByIds(idList);
        java.util.Set<Long> notifiedUsers = new java.util.HashSet<>();
        
        messageService.deleteMessages(idList, userId);
        
        // Send WebSocket notifications
        for (Message message : messages) {
            if (message.getSender().getId().equals(userId)) { // Only notify for messages user can delete
                java.util.Map<String, Object> deleteNotification = new java.util.HashMap<>();
                deleteNotification.put("type", "messageDeleted");
                deleteNotification.put("messageId", message.getId());
                deleteNotification.put("deletedBy", userId);
                
                if (message.getGroup() != null) {
                    // Group message - notify all group members
                    List<com.skypeclone.backend.model.GroupMember> members = groupMemberRepository.findAllByGroupId(message.getGroup().getId());
                    for (com.skypeclone.backend.model.GroupMember member : members) {
                        User user = member.getUser();
                        if (!notifiedUsers.contains(user.getId())) {
                            String destination = "/topic/messages." + user.getUsername();
                            messagingTemplate.convertAndSend(destination, deleteNotification);
                            
                            // Also send through group channel for group-specific updates
                            String groupDestination = "/topic/group." + user.getUsername();
                            messagingTemplate.convertAndSend(groupDestination, deleteNotification);
                            
                            notifiedUsers.add(user.getId());
                        }
                    }
                } else {
                    // Private message - notify both sender and recipient
                    if (!notifiedUsers.contains(message.getSender().getId())) {
                        String senderDestination = "/topic/messages." + message.getSender().getUsername();
                        messagingTemplate.convertAndSend(senderDestination, deleteNotification);
                        notifiedUsers.add(message.getSender().getId());
                    }
                    if (!notifiedUsers.contains(message.getRecipient().getId())) {
                        String recipientDestination = "/topic/messages." + message.getRecipient().getUsername();
                        messagingTemplate.convertAndSend(recipientDestination, deleteNotification);
                        notifiedUsers.add(message.getRecipient().getId());
                    }
                }
            }
        }
        
        return ResponseEntity.ok().build();
    }

    @PutMapping("/private/{otherUserId}/read")
    public ResponseEntity<?> updateLastReadPrivate(@PathVariable Long otherUserId, @RequestParam Long timestamp, Authentication authentication) {
        String username = authentication.getName();
        User user = userRepository.findByUsername(username).orElseThrow();
        User otherUser = userRepository.findById(otherUserId).orElseThrow();
        messageService.updateLastReadTimestampPrivate(user, otherUser, timestamp);
        // Broadcast new read status to both users
        com.skypeclone.backend.model.PrivateChatReadStatus status = messageService.getPrivateChatReadStatus(user, otherUser);
        long lastReadTimestamp = status != null ? status.getLastReadTimestamp() : 0L;
        java.util.Map<String, Object> payload = new java.util.HashMap<>();
        payload.put("userId", user.getId());
        payload.put("otherUserId", otherUser.getId());
        payload.put("lastReadTimestamp", lastReadTimestamp);
        String dest1 = "/topic/read-status.private.user." + user.getId() + ".other." + otherUser.getId();
        String dest2 = "/topic/read-status.private.user." + otherUser.getId() + ".other." + user.getId();
        messagingTemplate.convertAndSend(dest1, payload);
        messagingTemplate.convertAndSend(dest2, payload);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/private/{otherUserId}/unread-count")
    public ResponseEntity<Long> getUnreadCountPrivate(@PathVariable Long otherUserId, Authentication authentication) {
        String username = authentication.getName();
        User user = userRepository.findByUsername(username).orElseThrow();
        User otherUser = userRepository.findById(otherUserId).orElseThrow();
        long count = messageService.getUnreadCountPrivate(user, otherUser);
        return ResponseEntity.ok(count);
    }

    @GetMapping("/private/{otherUserId}/read-status")
    public ResponseEntity<?> getPrivateReadStatus(@PathVariable Long otherUserId, Authentication authentication) {
        String username = authentication.getName();
        User sender = userRepository.findByUsername(username).orElseThrow();
        User recipient = userRepository.findById(otherUserId).orElseThrow();
        // Swap sender/recipient: get the recipient's read status for the sender's messages
        com.skypeclone.backend.model.PrivateChatReadStatus status = messageService.getPrivateChatReadStatus(recipient, sender);
        long lastReadTimestamp = status != null ? status.getLastReadTimestamp() : 0L;
        return ResponseEntity.ok(java.util.Collections.singletonMap("lastReadTimestamp", lastReadTimestamp));
    }
}