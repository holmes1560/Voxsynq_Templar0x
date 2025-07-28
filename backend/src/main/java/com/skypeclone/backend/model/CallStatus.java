package com.skypeclone.backend.model;

public enum CallStatus {
    ONGOING,    // Call is ringing or in progress, not yet answered
    CONNECTED,  // Call has been answered and is active
    ENDED,      // Call ended after being connected
    MISSED,     // Receiver did not answer or declined before timeout/caller cancel
    DECLINED,   // Receiver explicitly declined
    CANCELLED,  // Caller cancelled before answer
    NO_ANSWER   // Call timed out without answer or decline
} 