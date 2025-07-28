package com.skypeclone.backend.service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;

import com.skypeclone.backend.model.Call;
import com.skypeclone.backend.model.CallStatus;

import jakarta.annotation.PreDestroy;

@Service
public class CallTimeoutScheduler {
    private static final int TIMEOUT_SECONDS = 30;
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(1);
    private final Map<Long, ScheduledFuture<?>> scheduledTasks = new ConcurrentHashMap<>();

    private CallService callService;

    @Autowired
    public void setCallService(@Lazy CallService callService) {
        this.callService = callService;
    }

    public void scheduleTimeout(Long callId) {
        // Cancel any existing task for this call
        cancelTimeout(callId);
        ScheduledFuture<?> future = scheduler.schedule(() -> {
            try {
                Call call = callService.getCallById(callId);
                if (call.getStatus() == CallStatus.ONGOING) {
                    callService.timeoutNoAnswer(callId);
                }
            } catch (Exception e) {
                // Log error
                e.printStackTrace();
            } finally {
                scheduledTasks.remove(callId);
            }
        }, TIMEOUT_SECONDS, TimeUnit.SECONDS);
        scheduledTasks.put(callId, future);
    }

    public void cancelTimeout(Long callId) {
        ScheduledFuture<?> future = scheduledTasks.remove(callId);
        if (future != null) {
            future.cancel(false);
        }
    }

    @PreDestroy
    public void shutdown() {
        scheduler.shutdownNow();
    }
} 