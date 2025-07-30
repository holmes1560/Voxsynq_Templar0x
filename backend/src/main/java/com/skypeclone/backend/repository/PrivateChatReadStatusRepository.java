package com.skypeclone.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import com.skypeclone.backend.model.PrivateChatReadStatus;
import com.skypeclone.backend.model.User;

@Repository
public interface PrivateChatReadStatusRepository extends JpaRepository<PrivateChatReadStatus, Long> {
    Optional<PrivateChatReadStatus> findByUserAndOtherUser(User user, User otherUser);
    
    // Delete method for cascade deletion
    @Modifying
    @Transactional
    @Query("DELETE FROM PrivateChatReadStatus p WHERE p.user = :user OR p.otherUser = :user")
    void deleteByUserOrOtherUser(@Param("user") User user, @Param("user") User otherUser);
} 