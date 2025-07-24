package com.skypeclone.backend.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.skypeclone.backend.dto.CreateGroupRequest;
import com.skypeclone.backend.dto.GroupDto;
import com.skypeclone.backend.model.Group;
import com.skypeclone.backend.model.GroupMember;
import com.skypeclone.backend.model.User;
import com.skypeclone.backend.repository.GroupMemberRepository;
import com.skypeclone.backend.repository.GroupRepository;
import com.skypeclone.backend.repository.UserRepository;

@Service
public class GroupService {
    @Autowired
    private GroupRepository groupRepository;
    @Autowired
    private GroupMemberRepository groupMemberRepository;
    @Autowired
    private UserRepository userRepository;

    public GroupDto createGroup(CreateGroupRequest request, Long creatorId) {
        Group group = new Group();
        group.setName(request.getName());
        group.setImageUrl(request.getImageUrl());
        User creator = userRepository.findById(creatorId).orElseThrow();
        group.setCreatedBy(creator);
        group = groupRepository.save(group);

        List<Long> memberIds = new ArrayList<>();
        for (Long userId : request.getMemberIds()) {
            User user = userRepository.findById(userId).orElseThrow();
            GroupMember member = new GroupMember();
            member.setGroup(group);
            member.setUser(user);
            groupMemberRepository.save(member);
            memberIds.add(userId);
        }
        // Add creator as a member if not already
        if (!memberIds.contains(creatorId)) {
            GroupMember creatorMember = new GroupMember();
            creatorMember.setGroup(group);
            creatorMember.setUser(creator);
            groupMemberRepository.save(creatorMember);
            memberIds.add(creatorId);
        }
        GroupDto dto = new GroupDto();
        dto.setId(group.getId());
        dto.setName(group.getName());
        dto.setImageUrl(group.getImageUrl());
        dto.setCreatedById(creatorId);
        dto.setCreatedAt(group.getCreatedAt());
        dto.setMemberIds(memberIds);
        return dto;
    }

    public List<GroupDto> getGroupsForUser(Long userId) {
        List<GroupMember> memberships = groupMemberRepository.findAll();
        List<GroupDto> groups = new ArrayList<>();
        for (GroupMember member : memberships) {
            if (member.getUser().getId().equals(userId)) {
                Group group = member.getGroup();
                GroupDto dto = new GroupDto();
                dto.setId(group.getId());
                dto.setName(group.getName());
                dto.setImageUrl(group.getImageUrl());
                dto.setCreatedById(group.getCreatedBy().getId());
                dto.setCreatedAt(group.getCreatedAt());
                List<Long> memberIds = new ArrayList<>();
                for (GroupMember m : group.getMembers()) {
                    memberIds.add(m.getUser().getId());
                }
                dto.setMemberIds(memberIds);
                groups.add(dto);
            }
        }
        return groups;
    }

    public GroupDto getGroupDetails(Long groupId) {
        Group group = groupRepository.findById(groupId).orElseThrow();
        GroupDto dto = new GroupDto();
        dto.setId(group.getId());
        dto.setName(group.getName());
        dto.setImageUrl(group.getImageUrl());
        dto.setCreatedById(group.getCreatedBy().getId());
        dto.setCreatedAt(group.getCreatedAt());
        List<Long> memberIds = new ArrayList<>();
        for (GroupMember m : group.getMembers()) {
            memberIds.add(m.getUser().getId());
        }
        dto.setMemberIds(memberIds);
        return dto;
    }

    public GroupDto updateGroup(Long groupId, String name, String imageUrl, Long userId) {
        if (!isAdmin(groupId, userId)) {
            throw new RuntimeException("Only the group admin can update group info.");
        }
        Group group = groupRepository.findById(groupId).orElseThrow();
        if (name != null && !name.isBlank()) {
            group.setName(name);
        }
        if (imageUrl != null && !imageUrl.isBlank()) {
            group.setImageUrl(imageUrl);
        }
        group = groupRepository.save(group);
        return getGroupDetails(groupId);
    }

    public void deleteGroup(Long groupId, Long userId) {
        if (!isAdmin(groupId, userId)) {
            throw new RuntimeException("Only the group admin can delete the group.");
        }
        Group group = groupRepository.findById(groupId).orElseThrow();
        for (GroupMember m : new ArrayList<>(group.getMembers())) {
            group.getMembers().remove(m);
            groupMemberRepository.delete(m);
        }
        groupRepository.delete(group);
    }

    public void addMember(Long groupId, Long userId, Long requesterId) {
        if (!isAdmin(groupId, requesterId)) {
            throw new RuntimeException("Only the group admin can add members.");
        }
        Group group = groupRepository.findById(groupId).orElseThrow();
        User user = userRepository.findById(userId).orElseThrow();
        for (GroupMember m : group.getMembers()) {
            if (m.getUser().getId().equals(userId)) return;
        }
        GroupMember member = new GroupMember();
        member.setGroup(group);
        member.setUser(user);
        groupMemberRepository.save(member);
    }

    public void removeMember(Long groupId, Long userId, Long requesterId) {
        if (!isAdmin(groupId, requesterId)) {
            throw new RuntimeException("Only the group admin can remove members.");
        }
        Group group = groupRepository.findById(groupId).orElseThrow();
        GroupMember toRemove = null;
        for (GroupMember m : group.getMembers()) {
            if (m.getUser().getId().equals(userId)) {
                toRemove = m;
                break;
            }
        }
        if (toRemove != null) {
            group.getMembers().remove(toRemove);
            groupMemberRepository.delete(toRemove);
        }
    }

    public List<com.skypeclone.backend.dto.UserDto> getGroupMembers(Long groupId) {
        Group group = groupRepository.findById(groupId).orElseThrow();
        Long adminId = group.getCreatedBy().getId();
        List<com.skypeclone.backend.dto.UserDto> members = new ArrayList<>();
        for (GroupMember m : group.getMembers()) {
            User user = m.getUser();
            com.skypeclone.backend.dto.UserDto dto = new com.skypeclone.backend.dto.UserDto();
            dto.setId(user.getId());
            dto.setUsername(user.getUsername());
            dto.setEmail(user.getEmail());
            dto.setFullName(user.getFullName());
            dto.setProfilePictureUrl(user.getProfilePictureUrl());
            dto.setCreatedAt(user.getCreatedAt());
            dto.setIsAdmin(user.getId().equals(adminId));
            members.add(dto);
        }
        return members;
    }

    private boolean isAdmin(Long groupId, Long userId) {
        Group group = groupRepository.findById(groupId).orElseThrow();
        return group.getCreatedBy().getId().equals(userId);
    }
} 