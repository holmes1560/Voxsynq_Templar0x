package com.skypeclone.backend.service;

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.skypeclone.backend.dto.MessageDto;
import com.skypeclone.backend.exception.ResourceNotFoundException;
import com.skypeclone.backend.model.Message;
import com.skypeclone.backend.model.User;
import com.skypeclone.backend.repository.MessageRepository;
import com.skypeclone.backend.repository.UserRepository;

@Service
public class MessageService {

    @Autowired
    private MessageRepository messageRepository;
    @Autowired
    private UserRepository userRepository;

    public Message saveMessage(MessageDto messageDto) {
        User sender = userRepository.findById(messageDto.getSenderId())
                .orElseThrow(() -> new ResourceNotFoundException("Sender not found with id: " + messageDto.getSenderId()));

        User recipient = userRepository.findById(messageDto.getRecipientId())
                .orElseThrow(() -> new ResourceNotFoundException("Recipient not found with id: " + messageDto.getRecipientId()));

        Message message = new Message();
        message.setSender(sender);
        message.setRecipient(recipient);
        message.setContent(messageDto.getContent());
        message.setImageUrl(messageDto.getImageUrl());
        message.setAudioUrl(messageDto.getAudioUrl());
        message.setTimestamp(Instant.now());
        message.setAudioDurationMillis(messageDto.getAudioDurationMillis());

        return messageRepository.save(message);
    }

    public List<MessageDto> getChatHistory(Long userId1, Long userId2) {
        return messageRepository.findChatHistory(userId1, userId2)
                .stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public MessageDto convertToDto(Message message) {
        MessageDto dto = new MessageDto();
        dto.setId(message.getId());
        dto.setSenderId(message.getSender().getId());
        dto.setSenderUsername(message.getSender().getUsername());
        dto.setRecipientId(message.getRecipient().getId());
        dto.setRecipientUsername(message.getRecipient().getUsername());
        dto.setContent(message.getContent());
        dto.setImageUrl(message.getImageUrl());
        dto.setAudioUrl(message.getAudioUrl());
        dto.setTimestamp(message.getTimestamp());
        dto.setAudioDurationMillis(message.getAudioDurationMillis());
        return dto;
    }

    // ... inside the MessageService class

    public List<MessageDto> getConversations(Long userId) {
        return messageRepository.findLatestMessageForEachConversation(userId)
                .stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }
}