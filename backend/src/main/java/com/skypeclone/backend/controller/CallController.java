package com.skypeclone.backend.controller;

import java.security.Principal;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.skypeclone.backend.model.Call;
import com.skypeclone.backend.model.CallStatus;
import com.skypeclone.backend.model.CallType;
import com.skypeclone.backend.service.CallService;

@RestController
@RequestMapping("/api/calls")
public class CallController {
    @Autowired
    private CallService callService;

    @PostMapping("/start")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Call> startCall(@RequestBody Map<String, Object> payload, Principal principal) {
        Long callerId = Long.valueOf(payload.get("callerId").toString());
        Long calleeId = Long.valueOf(payload.get("calleeId").toString());
        CallType type = CallType.valueOf(payload.get("type").toString());
        Call call = callService.startCall(callerId, calleeId, type);
        return ResponseEntity.ok(call);
    }

    @PostMapping("/end")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Call> endCall(@RequestBody Map<String, Object> payload) {
        Long callId = Long.valueOf(payload.get("callId").toString());
        CallStatus status = CallStatus.valueOf(payload.get("status").toString());
        Call call = callService.endCall(callId, status);
        return ResponseEntity.ok(call);
    }

    @GetMapping("/history")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<Call>> getCallHistory(Principal principal, @RequestParam Long userId) {
        List<Call> calls = callService.getCallHistoryForUser(userId);
        return ResponseEntity.ok(calls);
    }
} 