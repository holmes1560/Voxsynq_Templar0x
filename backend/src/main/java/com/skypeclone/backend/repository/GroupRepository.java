package com.skypeclone.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import com.skypeclone.backend.model.Group;
import com.skypeclone.backend.model.User;

@Repository
public interface GroupRepository extends JpaRepository<Group, Long> {
    
    // Delete method for cascade deletion
    @Modifying
    @Transactional
    void deleteByCreatedBy(User user);
} 