package com.skypeclone.backend.controller;

import com.skypeclone.backend.dto.MessageDto;
import com.skypeclone.backend.security.services.UserDetailsImpl;
import com.skypeclone.backend.service.MessageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/messages")
public class MessageController {

    @Autowired
    private MessageService messageService;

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
}