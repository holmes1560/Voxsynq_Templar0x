package com.skypeclone.backend.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import com.skypeclone.backend.dto.CallSignalMessage;
import com.skypeclone.backend.exception.ResourceNotFoundException;
import com.skypeclone.backend.model.Call;
import com.skypeclone.backend.model.CallStatus;
import com.skypeclone.backend.model.CallType;
import com.skypeclone.backend.model.User;
import com.skypeclone.backend.repository.CallRepository;
import com.skypeclone.backend.repository.UserRepository;

@Service
public class CallService {
    private static final Logger logger = LoggerFactory.getLogger(CallService.class);
    @Autowired
    private CallRepository callRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private CallTimeoutScheduler callTimeoutScheduler;
    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    public Call startCall(Long callerId, Long calleeId, CallType type) {
        // Validate input parameters
        if (callerId == null || calleeId == null || type == null) {
            throw new IllegalArgumentException("Caller ID, callee ID, and call type cannot be null");
        }
        if (callerId.equals(calleeId)) {
            throw new IllegalArgumentException("Caller and callee cannot be the same user");
        }
        // Check if users exist
        Optional<User> callerOpt = userRepository.findById(callerId);
        Optional<User> calleeOpt = userRepository.findById(calleeId);
        if (callerOpt.isEmpty()) {
            throw new ResourceNotFoundException("Caller not found with id: " + callerId);
        }
        if (calleeOpt.isEmpty()) {
            throw new ResourceNotFoundException("Callee not found with id: " + calleeId);
        }
        // Check if there's already an ongoing call between these users
        List<Call> ongoingCalls = callRepository.findOngoingCallsBetweenUsers(callerId, calleeId);
        LocalDateTime now = LocalDateTime.now();
        if (!ongoingCalls.isEmpty()) {
            boolean allStale = true;
            for (Call call : ongoingCalls) {
                if (call.getLastHeartbeat() == null || call.getLastHeartbeat().isBefore(now.minusSeconds(60))) {
                    // Auto-end stale call
                    call.setStatus(CallStatus.ENDED);
                    call.setEndTime(now);
                    callRepository.save(call);
                } else {
                    allStale = false;
                }
            }
            if (!allStale) {
                throw new IllegalStateException("There is already an ongoing call between these users");
            }
        }
        // Create new call
        Call call = new Call();
        call.setCaller(callerOpt.get());
        call.setCallee(calleeOpt.get());
        call.setStartTime(now);
        call.setLastHeartbeat(now);
        call.setStatus(CallStatus.ONGOING);
        call.setType(type);
        Call savedCall = callRepository.save(call);
        // Schedule timeout for unanswered call
        callTimeoutScheduler.scheduleTimeout(savedCall.getId());
        return savedCall;
    }

    public Call endCall(Long callId, CallStatus status) {
        if (callId == null || status == null) {
            throw new IllegalArgumentException("Call ID and status cannot be null");
        }

        Optional<Call> callOpt = callRepository.findById(callId);
        if (callOpt.isEmpty()) {
            throw new ResourceNotFoundException("Call not found with id: " + callId);
        }

        Call call = callOpt.get();

        // Only allow valid transitions
        if (call.getStatus() == CallStatus.ENDED || call.getStatus() == CallStatus.CANCELLED || call.getStatus() == CallStatus.MISSED || call.getStatus() == CallStatus.NO_ANSWER || call.getStatus() == CallStatus.DECLINED) {
            logger.info("[endCall] Call {} is already finalized with status {}. Idempotent end.", callId, call.getStatus());
            return call;
        }

        // Set status and end time
        call.setEndTime(LocalDateTime.now());
        call.setStatus(status);
        callTimeoutScheduler.cancelTimeout(callId);
        logger.info("[endCall] Call {} status set to {}.", callId, status);
        return callRepository.save(call);
    }

    // Called when a call times out (no answer)
    public Call timeoutNoAnswer(Long callId) {
        Optional<Call> callOpt = callRepository.findById(callId);
        if (callOpt.isEmpty()) {
            throw new ResourceNotFoundException("Call not found with id: " + callId);
        }
        Call call = callOpt.get();
        if (call.getStatus() == CallStatus.ONGOING) {
            call.setStatus(CallStatus.NO_ANSWER);
            call.setEndTime(LocalDateTime.now());
            callTimeoutScheduler.cancelTimeout(callId);
            callRepository.save(call);

            // Send NO_ANSWER to caller
            CallSignalMessage callerMsg = new CallSignalMessage();
            callerMsg.setType("NO_ANSWER");
            callerMsg.setCallId(callId);
            callerMsg.setFromUserId(call.getCallee().getId());
            callerMsg.setToUserId(call.getCaller().getId());
            messagingTemplate.convertAndSend("/topic/call/" + call.getCaller().getId(), callerMsg);

            // Send MISSED to callee
            CallSignalMessage calleeMsg = new CallSignalMessage();
            calleeMsg.setType("MISSED");
            calleeMsg.setCallId(callId);
            calleeMsg.setFromUserId(call.getCaller().getId());
            calleeMsg.setToUserId(call.getCallee().getId());
            messagingTemplate.convertAndSend("/topic/call/" + call.getCallee().getId(), calleeMsg);

            return call;
        }
        return call;
    }

    // Called when caller cancels before answer
    public Call cancelByCaller(Long callId) {
        Optional<Call> callOpt = callRepository.findById(callId);
        if (callOpt.isEmpty()) {
            throw new ResourceNotFoundException("Call not found with id: " + callId);
        }
        Call call = callOpt.get();
        if (call.getStatus() == CallStatus.ONGOING) {
            call.setStatus(CallStatus.CANCELLED);
            call.setEndTime(LocalDateTime.now());
            callTimeoutScheduler.cancelTimeout(callId);
            return callRepository.save(call);
        }
        return call;
    }

    public Call getCallById(Long callId) {
        if (callId == null) {
            throw new IllegalArgumentException("Call ID cannot be null");
        }

        return callRepository.findById(callId)
                .orElseThrow(() -> new ResourceNotFoundException("Call not found with id: " + callId));
    }

    public List<Call> getOngoingCallsForUser(Long userId) {
        if (userId == null) {
            throw new IllegalArgumentException("User ID cannot be null");
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            throw new ResourceNotFoundException("User not found with id: " + userId);
        }

        User user = userOpt.get();
        return callRepository.findOngoingCallsForUser(user);
    }

    public List<Call> getCallHistoryForUser(Long userId) {
        if (userId == null) {
            throw new IllegalArgumentException("User ID cannot be null");
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            throw new ResourceNotFoundException("User not found with id: " + userId);
        }

        User user = userOpt.get();
        return callRepository.findByCallerOrCallee(user, user);
    }

    public boolean isUserInCall(Long userId) {
        if (userId == null) {
            return false;
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return false;
        }

        User user = userOpt.get();
        List<Call> ongoingCalls = callRepository.findOngoingCallsForUser(user);
        return !ongoingCalls.isEmpty();
    }

    public Call updateCallStatus(Long callId, CallStatus newStatus) {
        if (callId == null || newStatus == null) {
            throw new IllegalArgumentException("Call ID and status cannot be null");
        }

        Call call = getCallById(callId);
        call.setStatus(newStatus);
        
        if (newStatus == CallStatus.ENDED || newStatus == CallStatus.MISSED) {
            call.setEndTime(LocalDateTime.now());
        }
        
        return callRepository.save(call);
    }

    public void updateCallHeartbeat(Long callId) {
        if (callId == null) {
            throw new IllegalArgumentException("Call ID cannot be null");
        }
        Optional<Call> callOpt = callRepository.findById(callId);
        if (callOpt.isEmpty()) {
            throw new ResourceNotFoundException("Call not found with id: " + callId);
        }
        Call call = callOpt.get();
        call.setLastHeartbeat(LocalDateTime.now());
        callRepository.save(call);
    }
} 