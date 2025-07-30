package com.skypeclone.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import com.skypeclone.backend.model.Call;
import com.skypeclone.backend.model.CallStatus;
import com.skypeclone.backend.model.User;

@Repository
public interface CallRepository extends JpaRepository<Call, Long> {
    List<Call> findByCaller(User caller);
    List<Call> findByCallee(User callee);
    List<Call> findByCallerOrCallee(User caller, User callee);
    
    // Find ongoing calls for a specific user
    @Query("SELECT c FROM Call c WHERE (c.caller = :user OR c.callee = :user) AND c.status = 'ONGOING'")
    List<Call> findOngoingCallsForUser(@Param("user") User user);
    
    // Find ongoing calls between two specific users
    @Query("SELECT c FROM Call c WHERE " +
           "((c.caller.id = :userId1 AND c.callee.id = :userId2) OR " +
           "(c.caller.id = :userId2 AND c.callee.id = :userId1)) AND " +
           "c.status = 'ONGOING'")
    List<Call> findOngoingCallsBetweenUsers(@Param("userId1") Long userId1, @Param("userId2") Long userId2);
    
    // Find calls by status
    List<Call> findByStatus(CallStatus status);
    
    // Find calls by type
    List<Call> findByType(String type);
    
    // Find recent calls for a user (last 30 days)
    @Query("SELECT c FROM Call c WHERE (c.caller = :user OR c.callee = :user) " +
           "AND c.startTime >= :startDate ORDER BY c.startTime DESC")
    List<Call> findRecentCallsForUser(@Param("user") User user, @Param("startDate") java.time.LocalDateTime startDate);
    
    // Count ongoing calls for a user
    @Query("SELECT COUNT(c) FROM Call c WHERE (c.caller = :user OR c.callee = :user) AND c.status = 'ONGOING'")
    long countOngoingCallsForUser(@Param("user") User user);
    
    // Find missed calls for a user
    @Query("SELECT c FROM Call c WHERE c.callee = :user AND c.status = 'MISSED' ORDER BY c.startTime DESC")
    List<Call> findMissedCallsForUser(@Param("user") User user);
    
    // Find calls with specific duration range
    @Query("SELECT c FROM Call c WHERE (c.caller = :user OR c.callee = :user) " +
           "AND c.endTime IS NOT NULL " +
           "AND TIMESTAMPDIFF(SECOND, c.startTime, c.endTime) BETWEEN :minDuration AND :maxDuration")
    List<Call> findCallsByDuration(@Param("user") User user, 
                                   @Param("minDuration") int minDuration, 
                                   @Param("maxDuration") int maxDuration);
    
    // Delete method for cascade deletion
    @Modifying
    @Transactional
    @Query("DELETE FROM Call c WHERE c.caller = :user OR c.callee = :user")
    void deleteByCallerOrCallee(@Param("user") User user, @Param("user") User otherUser);
} 