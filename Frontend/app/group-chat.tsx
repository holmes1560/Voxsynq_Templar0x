import { useAuth } from '@/context/AuthContext';
import { useGroup } from '@/context/GroupContext';
import { fileService, messageService } from '@/services/api';
import { useGroupReadStatusWebSocket, useGroupWebSocket, useWebSocket } from '@/services/useWebSocket';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Image, KeyboardAvoidingView, Modal, Platform, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View, findNodeHandle } from 'react-native';
import { PanGestureHandler } from 'react-native-gesture-handler';
import Animated, { Easing, runOnJS, useAnimatedGestureHandler, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import AudioRecorderBar from '../src/components/audio/AudioRecorderBar';
import CustomModal from '../src/components/CustomModal';
import CustomFileSelectionModal from '../src/components/CustomFileSelectionModal';
import FileMessageBubble from '../src/components/FileMessageBubble';
import ImageMessageBubble from '../src/components/ImageMessageBubble';

const SWIPE_THRESHOLD = 60;
const ICON_SIZE = 24;
const ICON_BG_SIZE = 40;
const replyIconStaticStyle = {
  position: 'absolute' as const,
  left: 0,
  width: ICON_BG_SIZE,
  height: ICON_BG_SIZE,
  borderRadius: ICON_BG_SIZE / 2,
  backgroundColor: '#fff',
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  zIndex: 10,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.18,
  shadowRadius: 4,
  elevation: 6,
};
const SwipeableMessageBubble = ({ children, onReply, onLongPressAnimated }: { children: React.ReactNode; onReply: () => void; onLongPressAnimated?: () => void }) => {
  const translateX = useSharedValue(0);
  const longPressActive = useSharedValue(false);
  // Bubble moves at 35% of swipe distance for more resistance
  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value * 0.35 },
      { scale: longPressActive.value ? withTiming(0.97, { duration: 180, easing: Easing.out(Easing.cubic) }) : withTiming(1, { duration: 180, easing: Easing.out(Easing.cubic) }) },
    ],
    opacity: longPressActive.value ? withTiming(0.85, { duration: 180, easing: Easing.out(Easing.cubic) }) : withTiming(1, { duration: 180, easing: Easing.out(Easing.cubic) }),
  }));
  const iconStyle = useAnimatedStyle(() => {
    const progress = Math.min(Math.abs(translateX.value) / SWIPE_THRESHOLD, 1);
    const iconStart = -ICON_BG_SIZE - 32;
    const iconEnd = 8;
    const iconLeft = iconStart + (iconEnd - iconStart) * progress;
    return {
      left: iconLeft,
      opacity: progress,
      transform: [{ scale: 0.7 + 0.5 * progress }],
    };
  });
  const onGestureEvent = useAnimatedGestureHandler({
    onActive: (event) => {
      translateX.value = Math.min(0, event.translationX);
    },
    onEnd: () => {
      if (translateX.value < -SWIPE_THRESHOLD) {
        runOnJS(onReply)();
      }
      translateX.value = withSpring(0, { damping: 12, stiffness: 180 });
    },
  });
  // Long press handlers
  const handleLongPress = () => {
    longPressActive.value = true;
    onLongPressAnimated && onLongPressAnimated();
  };
  const handlePressOut = () => {
    longPressActive.value = false;
  };
  return (
    <View style={{ flex: 1, justifyContent: 'center', position: 'relative' }}>
      <Animated.View
        style={[replyIconStaticStyle, iconStyle, { top: undefined, bottom: undefined }]}
        pointerEvents="none"
      >
        <Ionicons name="return-up-back" size={ICON_SIZE} color="#2196F3" />
      </Animated.View>
      <PanGestureHandler onGestureEvent={onGestureEvent} activeOffsetX={[-10, 10]} failOffsetY={[-10, 10]}>
        <Animated.View style={[{ flex: 1 }, animStyle]}>
          <Pressable style={{ flex: 1 }} onLongPress={handleLongPress} onPressOut={handlePressOut}>
            {children}
          </Pressable>
        </Animated.View>
      </PanGestureHandler>
    </View>
  );
};

const GroupChatScreen = () => {
  const { groupId, groupName } = useLocalSearchParams();
  const { authData } = useAuth();
  const router = useRouter();
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sound, setSound] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showFileSelection, setShowFileSelection] = useState(false);
  const flatListRef = useRef(null);
  // Add state for playback progress
  const [playingAudioUrl, setPlayingAudioUrl] = useState(null);
  const [audioProgress, setAudioProgress] = useState(0);
  const soundRef = useRef(null);
  const [audioRenderTick, setAudioRenderTick] = useState(0);
  const [isAudioBusy, setIsAudioBusy] = useState(false);
  const [photoPickerVisible, setPhotoPickerVisible] = useState(false);

  // Add ref for TextInput to focus it when reply gesture is performed
  const textInputRef = useRef<TextInput>(null);

  // Add state for group read statuses
  const [groupReadStatuses, setGroupReadStatuses] = useState<Record<number, number>>({});

  // Add reply state for group chat
  const [replyState, setReplyState] = useState<any>(null);

  // Add state for message action popover
  const [selectedMessage, setSelectedMessage] = useState<any>(null);
  const [showMessageActions, setShowMessageActions] = useState(false);
  const [editingMessage, setEditingMessage] = useState<any>(null);
  const [editText, setEditText] = useState('');
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);

  // Function to focus the text input when reply gesture is performed
  const focusTextInput = () => {
    if (textInputRef.current) {
      textInputRef.current.focus();
    }
  };

  // Function to handle reply gesture - set reply state and focus input
  const handleReplyGesture = (item: any) => {
    setReplyState(item);
    focusTextInput();
  };

  // Function to handle long press - show message actions
  const handleMessageLongPress = (message: any) => {
    setSelectedMessage(message);
    setShowMessageActions(true);
  };

  // Function to handle reply action
  const handleReplyAction = () => {
    setReplyState(selectedMessage);
    setShowMessageActions(false);
    setSelectedMessage(null);
    focusTextInput();
  };

  // Function to handle copy action
  const handleCopyAction = async () => {
    try {
      await Clipboard.setStringAsync(selectedMessage.content || '');
      Alert.alert('Copied!', 'Message copied to clipboard');
    } catch (error) {
      Alert.alert('Error', 'Failed to copy message');
    }
    setShowMessageActions(false);
    setSelectedMessage(null);
  };

  // Function to handle edit action
  const handleEditAction = () => {
    setEditingMessage(selectedMessage);
    setEditText(selectedMessage.content || '');
    setShowMessageActions(false);
    setSelectedMessage(null);
  };

  // Function to handle delete action
  const handleDeleteAction = () => {
    setShowDeleteConfirmation(true);
    setShowMessageActions(false);
  };

  // Function to confirm delete
  const handleConfirmDelete = async () => {
    try {
      await messageService.deleteGroupMessage(selectedMessage.id);
      setMessages(prev => prev.filter(msg => msg.id !== selectedMessage.id));
      Alert.alert('Success', 'Message deleted');
    } catch (error) {
      Alert.alert('Error', 'Failed to delete message');
    }
    setShowDeleteConfirmation(false);
    setSelectedMessage(null);
  };

  // Function to cancel delete
  const handleCancelDelete = () => {
    setShowDeleteConfirmation(false);
    setSelectedMessage(null);
  };

  // Function to save edited message
  const handleSaveEdit = async () => {
    if (!editText.trim()) return;
    
    try {
      await messageService.editGroupMessage(editingMessage.id, editText);
      setMessages(prev => prev.map(msg => 
        msg.id === editingMessage.id 
          ? { ...msg, content: editText, edited: true }
          : msg
      ));
      setEditingMessage(null);
      setEditText('');
    } catch (error) {
      Alert.alert('Error', 'Failed to edit message');
    }
  };

  // Function to cancel edit
  const handleCancelEdit = () => {
    setEditingMessage(null);
    setEditText('');
  };

  // Subscribe to real-time group read status updates
  useGroupReadStatusWebSocket(Number(groupId), (statuses) => {
    console.log('Group Chat: Received read status update', statuses);
    setGroupReadStatuses(statuses || {});
  });

  const group = useGroup(Number(groupId));

  // Fetch group messages on mount
  useEffect(() => {
    const fetchMessages = async () => {
      setLoading(true);
      try {
        const msgs = await messageService.getGroupMessages(Number(groupId));
        setMessages(msgs);
      } catch (e) {
        setMessages([]);
      } finally {
        setLoading(false);
      }
    };
    fetchMessages();
  }, [groupId]);

  useEffect(() => {
    if (groupId) {
      messageService.getGroupReadStatuses(Number(groupId)).then((data: any) => {
        setGroupReadStatuses(data || {});
      });
    }
  }, [groupId]);

  // Listen for real-time group info updates
  useGroupWebSocket((groupUpdate) => {
    if (groupUpdate.id === Number(groupId)) {
      setGroup(groupUpdate);
    }
  });

  // WebSocket for real-time updates
  const onMessageReceived = React.useCallback((msg) => {
    if (msg.groupId === Number(groupId)) {
      setMessages(prev => {
        // Check for duplicates to prevent tripled messages
        const isDuplicate = prev.some(existingMsg => 
          existingMsg.id === msg.id || 
          (existingMsg.content === msg.content && 
           existingMsg.senderId === msg.senderId && 
           Math.abs(new Date(existingMsg.timestamp).getTime() - new Date(msg.timestamp).getTime()) < 1000)
        );
        
        if (isDuplicate) {
          return prev;
        }
        
        // Add new message to the beginning since FlatList is inverted
        const updatedMessages = [msg, ...prev];
        
        // Mark as read if message is from other user
        if (msg.senderId !== authData?.user?.id && groupId && authData?.user) {
          const timestamp = new Date(msg.timestamp).getTime();
          if (!isNaN(timestamp)) {
            messageService.markGroupAsRead(Number(groupId), timestamp + 1);
          }
        }
        
        return updatedMessages;
      });
    }
  }, [groupId, authData]);
  useWebSocket(onMessageReceived);

  // Sort messages from newest to oldest for FlatList inverted
  const sortedMessages = React.useMemo(() => {
    return [...messages].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [messages]);

  // Send text message
  const handleSend = async () => {
    if (!input.trim() || !authData?.user) return; // Add null check
    try {
      await messageService.sendGroupMessage(Number(groupId), {
        senderId: authData.user.id,
        senderUsername: authData.user.username,
        content: input,
        replyToMessageId: replyState?.id,
        replyToMessageContent: replyState?.content,
        replyToMessageSender: replyState?.senderUsername,
      });
      setInput('');
      setReplyState(null); // Clear reply state after sending
    } catch (e) {
      // Optionally show error
    }
  };

  // Send image (refactored to use modal)
  const handleFileSelection = () => {
    setShowFileSelection(true);
  };

  const handleTakePhoto = async () => {
    if (!authData?.user) return;
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Camera permissions needed!');
      setPhotoPickerVisible(false);
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setIsUploading(true);
      try {
        const imageUrl = await fileService.upload(result.assets[0].uri);
        await messageService.sendGroupMessage(Number(groupId), {
          senderId: authData.user.id,
          senderUsername: authData.user.username,
          imageUrl,
          replyToMessageId: replyState?.id,
          replyToMessageContent: replyState?.content,
          replyToMessageSender: replyState?.senderUsername,
        });
        setReplyState(null); // Clear reply state after sending
      } catch (e) {
        Alert.alert('Error', 'Failed to send image.');
      } finally {
        setIsUploading(false);
      }
    }
    setPhotoPickerVisible(false);
  };

  const handleImageUpload = async (selectedImageUri: string) => {
    if (!authData?.user) return;
    setIsUploading(true);
    try {
      const imageUrl = await fileService.upload(selectedImageUri);
      await messageService.sendGroupMessage(Number(groupId), {
        senderId: authData.user.id,
        senderUsername: authData.user.username,
        imageUrl,
        replyToMessageId: replyState?.id,
        replyToMessageContent: replyState?.content,
        replyToMessageSender: replyState?.senderUsername,
      });
      setReplyState(null); // Clear reply state after sending
    } catch (e) {
      Alert.alert('Error', 'Failed to send image.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileUpload = async (fileUri: string, fileName: string, fileType: string) => {
    if (!authData?.user) return;
    setIsUploading(true);
    try {
      const fileUrl = await fileService.upload(fileUri, fileName, fileType);
      await messageService.sendGroupMessage(Number(groupId), {
        senderId: authData.user.id,
        senderUsername: authData.user.username,
        fileUrl,
        fileName,
        fileType,
        replyToMessageId: replyState?.id,
        replyToMessageContent: replyState?.content,
        replyToMessageSender: replyState?.senderUsername,
      });
      setReplyState(null); // Clear reply state after sending
    } catch (e) {
      Alert.alert('Error', 'Failed to send file.');
    } finally {
      setIsUploading(false);
    }
  };

  // Audio recording logic
  const startRecording = async () => {
    try {
      setRecordedUri(null);
      setRecordingDuration(0);
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Microphone permission is required.');
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(Audio.RECORDING_OPTIONS_PRESET_HIGH_QUALITY);
      rec.setOnRecordingStatusUpdate((status) => {
        if (status.isRecording) setRecordingDuration(status.durationMillis);
      });
      await rec.startAsync();
      setRecording(rec);
      setIsRecording(true);
    } catch (e) {
      Alert.alert('Error', 'Failed to start recording.');
    }
  };

  const stopRecording = async () => {
    try {
      if (!recording) return;
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecordedUri(uri);
      setRecording(null);
      setIsRecording(false);
    } catch (e) {
      Alert.alert('Error', 'Failed to stop recording.');
    }
  };

  const cancelRecording = () => {
    setRecording(null);
    setRecordedUri(null);
    setRecordingDuration(0);
    setIsRecording(false);
  };

  const sendAudioMessage = async () => {
    if (!recordedUri) return;
    setIsUploading(true);
    try {
      const audioUrl = await fileService.upload(recordedUri);
      await messageService.sendGroupMessage(Number(groupId), {
        senderId: authData.user.id,
        senderUsername: authData.user.username,
        audioUrl,
        audioDurationMillis: recordingDuration,
        replyToMessageId: replyState?.id,
        replyToMessageContent: replyState?.content,
        replyToMessageSender: replyState?.senderUsername,
      });
      setRecordedUri(null);
      setRecordingDuration(0);
      setReplyState(null); // Clear reply state after sending
    } catch (e) {
      Alert.alert('Error', 'Failed to send audio message.');
    } finally {
      setIsUploading(false);
    }
  };

  // Audio playback for received messages
  const playAudio = async (audioUrl) => {
    // If already loaded and paused, just resume
    if (playingAudioUrl === audioUrl && soundRef.current) {
      const status = await soundRef.current.getStatusAsync();
      if (!status.isPlaying) {
        await soundRef.current.playAsync();
        setIsPlaying(true);
        return;
      }
    }
    // Only reset progress if switching to a new audio
    if (soundRef.current && playingAudioUrl !== audioUrl) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
      soundRef.current = null;
      setAudioProgress(0);
    }
    setPlayingAudioUrl(audioUrl);
    try {
      const { sound } = await Audio.Sound.createAsync({ uri: audioUrl });
      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.durationMillis && (status.isPlaying || status.isBuffering)) {
          setAudioProgress(status.positionMillis / status.durationMillis);
        }
        setIsPlaying(!!status.isPlaying);
        if (status.didJustFinish) {
          setPlayingAudioUrl(null);
          setAudioProgress(0);
          setIsPlaying(false);
          sound.unloadAsync();
          soundRef.current = null;
        }
      });
      await sound.playAsync();
      setIsPlaying(true);
    } catch (e) {
      setPlayingAudioUrl(null);
      setAudioProgress(0);
      setIsPlaying(false);
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }
      Alert.alert('Error', 'Failed to play audio.');
    }
  };

  const pauseAudio = async () => {
    if (soundRef.current) {
      await soundRef.current.pauseAsync();
      setIsPlaying(false);
      // Do NOT reset audioProgress here!
    }
  };

  // Replace handleAudioRecord
  const handleAudioRecord = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  // Video call stub
  const handleVideoCall = () => {
    Alert.alert('Coming Soon', 'Group video call is under development.');
  };

  // Voice call stub
  const handleVoiceCall = () => {
    Alert.alert('Coming Soon', 'Group voice call is under development.');
  };

  // Navigate to group info
  const handleGroupInfo = () => {
    router.push({ pathname: '/group-info', params: { groupId } });
  };

  // Group avatar (use image if available, else initials or icon)
  const renderGroupAvatar = () => {
    console.log('Group object in header:', group);
    // TEMP: Hardcoded image for debug
    // return <Image source={{ uri: 'https://placekitten.com/200/200' }} style={styles.groupAvatar} />;
    if (group?.imageUrl && typeof group.imageUrl === 'string' && group.imageUrl.trim() !== '') {
      return <Image source={{ uri: group.imageUrl }} style={styles.groupAvatar} />;
    }
    if (group?.name) {
      const initials = group.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
      return (
        <View style={styles.groupAvatarFallback}>
          <Text style={styles.groupAvatarText}>{initials}</Text>
        </View>
      );
    }
    return (
      <View style={styles.groupAvatarFallback}>
        <Ionicons name="people" size={28} color="#007AFF" />
      </View>
    );
  };

  // Update renderItem to show audio messages
  const MessageBubbleWithPopover = ({ item, userId, isThisPlaying, readReceiptIcon, audioDurationSec, pauseAudio, playAudio, audioProgress, handleLongPress }) => {
    const bubbleRef = React.useRef(null);
    const handleBubbleLongPress = () => {
      const nodeHandle = findNodeHandle(bubbleRef.current);
      handleMessageLongPress(item);
    };
    return (
      <>
        <View ref={bubbleRef} collapsable={false}>
          <SwipeableMessageBubble onReply={() => handleReplyGesture(item)} onLongPressAnimated={handleBubbleLongPress}>
            <View style={[styles.messageBubble, item.senderId === userId ? styles.myMessage : styles.otherMessage]}>
              {/* Reply preview */}
              {item.replyToMessageId && (
                <View style={{ backgroundColor: '#f0f0f0', padding: 6, borderRadius: 6, marginBottom: 4, borderLeftWidth: 3, borderLeftColor: '#2196F3' }}>
                  <Text style={{ fontSize: 12, color: '#2196F3', fontWeight: 'bold' }}>
                    Replying to {item.replyToMessageSender === item.senderUsername ? 'you' : item.replyToMessageSender}
                  </Text>
                  <Text numberOfLines={1} style={{ fontSize: 12, color: '#666' }}>{item.replyToMessageContent}</Text>
                </View>
              )}
              {/* Only show username for messages from other users */}
              {item.senderId !== userId && (
                <Text style={styles.sender}>{item.senderUsername}</Text>
              )}
              {item.imageUrl && (
                <ImageMessageBubble 
                  imageUrl={item.imageUrl}
                  onLongPress={() => handleLongPress(item)}
                />
              )}
              {item.fileUrl && (
                <FileMessageBubble
                  fileName={item.fileName || 'Document'}
                  fileUrl={item.fileUrl}
                  fileType={item.fileType || 'application/octet-stream'}
                  fileSize={item.fileSize}
                  onLongPress={() => handleLongPress(item)}
                />
              )}
              {!item.imageUrl && !item.fileUrl && item.audioUrl ? (
                <View style={{ width: 180 }}>
                  <Pressable
                    onPress={() => (isThisPlaying ? pauseAudio() : playAudio(item.audioUrl))}
                    style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}
                  >
                    <Ionicons name={isThisPlaying ? 'pause' : 'play'} size={24} color="#007AFF" />
                    <View style={{ flex: 1, height: 8, backgroundColor: '#e0e0e0', borderRadius: 4, marginLeft: 8, marginRight: 8, justifyContent: 'center' }}>
                      <View style={{ width: isThisPlaying ? `${Math.round(audioProgress * 100)}%` : '0%', height: 8, backgroundColor: '#007AFF', borderRadius: 4 }} />
                    </View>
                  </Pressable>
                  {audioDurationSec !== null && (
                    <Text style={{ position: 'absolute', top: -18, right: 0, fontSize: 12, color: '#007AFF', fontWeight: 'bold' }}>{audioDurationSec}s</Text>
                  )}
                </View>
              ) : item.content ? (
                <Text style={styles.messageText}>{item.content}</Text>
              ) : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: 4 }}>
                <Text style={styles.timestamp}>{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                {item.senderId === userId && readReceiptIcon}
              </View>
            </View>
          </SwipeableMessageBubble>
        </View>
      </>
    );
  };

  const renderItem = ({ item }) => {
    if (!authData || !authData.user) return null;
    const isMyMessage = item.senderId === authData.user.id;
    // Calculate duration in seconds for audio messages
    const audioDurationSec = item.audioDurationMillis ? Math.round(item.audioDurationMillis / 1000) : null;
    const isThisPlaying = playingAudioUrl === item.audioUrl && isPlaying;
    // Use group.members to get member IDs
    const members = (group?.members || []).map(m => m.id);
    // Determine group read receipt icon
    let readReceiptIcon = null;
    if (isMyMessage && group && members.length > 0) {
      const msgTimestamp = new Date(item.timestamp).getTime();
      // Exclude sender from check
      const others = members.filter((id: number) => id !== authData.user.id);
      const allRead = others.every((uid: number) => (groupReadStatuses[uid] || 0) >= msgTimestamp);
      if (allRead) {
        readReceiptIcon = <Ionicons name="checkmark-done" size={16} color="#2196F3" style={{ marginLeft: 4 }} />;
      } else {
        readReceiptIcon = <Ionicons name="checkmark" size={16} color="#bbb" style={{ marginLeft: 4 }} />;
      }
    }
    return (
      <MessageBubbleWithPopover
        item={item}
        userId={authData.user.id}
        isThisPlaying={isThisPlaying}
        readReceiptIcon={readReceiptIcon}
        audioDurationSec={audioDurationSec}
        pauseAudio={pauseAudio}
        playAudio={playAudio}
        audioProgress={audioProgress}
        handleLongPress={handleLongPress}
      />
    );
  };

  // Improved group chat header: back button, clickable group info, call buttons
  const GroupChatHeader = () => {
    const [imageError, setImageError] = useState(false);
    return (
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#007AFF" />
        </Pressable>
        <Pressable style={styles.headerMain} onPress={handleGroupInfo}>
          <View style={styles.headerAvatarContainer}>
            {group?.imageUrl && !imageError ? (
              <Image source={{ uri: group.imageUrl }} style={styles.headerAvatarImage} onError={() => setImageError(true)} />
            ) : (
              <View style={styles.headerAvatar}>
                <Ionicons name="people" size={24} color="#007AFF" />
              </View>
            )}
          </View>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle} numberOfLines={1}>{group?.name || groupName || 'Group Chat'}</Text>
          </View>
        </Pressable>
        <View style={styles.headerActions}>
          <Pressable style={styles.headerIcon} onPress={handleVoiceCall}>
            <Ionicons name="call" size={24} color="#007AFF" />
          </Pressable>
          <Pressable style={styles.headerIcon} onPress={handleVideoCall}>
            <Ionicons name="videocam" size={24} color="#007AFF" />
          </Pressable>
        </View>
      </View>
    );
  };

  const handleLongPress = (message) => {
    // This function is now only for the swipeable bubble
    // No popover logic here
  };

  return (
    <SafeAreaView style={styles.container}>
      <GroupChatHeader />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={flatListRef}
          data={sortedMessages}
          renderItem={renderItem}
          keyExtractor={item => item.id?.toString() || `${item.senderId}-${item.timestamp}-${Math.random()}`}
          inverted
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', padding: 12 }}
          extraData={audioRenderTick}
        />
        {/* Reply Preview UI */}
        {replyState && (
          <View style={{ backgroundColor: '#eaf4ff', padding: 8, borderLeftWidth: 4, borderLeftColor: '#2196F3', margin: 8, borderRadius: 8 }}>
            <Text style={{ color: '#2196F3', fontWeight: 'bold' }}>Replying to: {replyState.senderUsername === authData?.user?.username ? 'you' : (replyState.senderUsername || 'User')}</Text>
            <Text numberOfLines={1} style={{ color: '#333' }}>{replyState.content}</Text>
            <Pressable onPress={() => setReplyState(null)} style={{ position: 'absolute', right: 8, top: 8 }}>
              <Ionicons name="close" size={18} color="#888" />
            </Pressable>
          </View>
        )}
        {isRecording ? (
          <AudioRecorderBar
            duration={recordingDuration}
            onStop={stopRecording}
            onCancel={cancelRecording}
            isUploading={isUploading}
          />
        ) : recordedUri ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 10 }}>
            <Text style={{ flex: 1, color: '#007AFF' }}>Ready to send audio ({Math.floor(recordingDuration / 1000)}s)</Text>
            <Pressable onPress={sendAudioMessage} style={{ marginHorizontal: 8 }} disabled={isUploading}>
              <Ionicons name="send" size={24} color="#007AFF" />
            </Pressable>
            <Pressable onPress={cancelRecording}>
              <Ionicons name="close" size={24} color="#F44336" />
            </Pressable>
          </View>
        ) : (
          <View style={styles.inputContainer}>
            <Pressable onPress={handleAudioRecord} style={styles.inputIcon}><Ionicons name="mic" size={24} color="#007AFF" /></Pressable>
                            <Pressable onPress={handleFileSelection} style={styles.inputIcon}><MaterialIcons name="photo-camera" size={24} color="#007AFF" /></Pressable>
            <TextInput
              ref={textInputRef}
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder="Type a message..."
              onSubmitEditing={handleSend}
              returnKeyType="send"
              editable={!isUploading}
            />
            <Pressable style={styles.sendButton} onPress={handleSend} disabled={isUploading}>
              <Ionicons name="send" size={22} color="#fff" />
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>

      {/* Message Action Popover */}
      <Modal
        visible={showMessageActions}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowMessageActions(false)}
      >
        <Pressable 
          style={styles.modalOverlay} 
          onPress={() => setShowMessageActions(false)}
        >
          <View style={styles.messageActionPopover}>
            <View style={styles.actionItem} onTouchEnd={handleReplyAction}>
              <Ionicons name="return-up-back" size={20} color="#007AFF" />
              <Text style={styles.actionText}>Reply</Text>
            </View>
            <View style={styles.actionItem} onTouchEnd={handleCopyAction}>
              <Ionicons name="copy-outline" size={20} color="#007AFF" />
              <Text style={styles.actionText}>Copy</Text>
            </View>
            {selectedMessage?.senderId === authData?.user?.id && (
              <>
                <View style={styles.actionItem} onTouchEnd={handleEditAction}>
                  <Ionicons name="create-outline" size={20} color="#007AFF" />
                  <Text style={styles.actionText}>Edit</Text>
                </View>
                <View style={styles.actionItem} onTouchEnd={handleDeleteAction}>
                  <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                  <Text style={[styles.actionText, { color: '#FF3B30' }]}>Delete</Text>
                </View>
              </>
            )}
          </View>
        </Pressable>
      </Modal>

      {/* Edit Message Modal */}
      <Modal
        visible={!!editingMessage}
        transparent={true}
        animationType="slide"
        onRequestClose={handleCancelEdit}
      >
        <View style={styles.editModalOverlay}>
          <View style={styles.editModal}>
            <Text style={styles.editModalTitle}>Edit Message</Text>
            <TextInput
              style={styles.editTextInput}
              value={editText}
              onChangeText={setEditText}
              multiline
              autoFocus
              placeholder="Edit your message..."
            />
            <View style={styles.editModalActions}>
              <Pressable style={styles.editCancelButton} onPress={handleCancelEdit}>
                <Text style={styles.editCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.editSaveButton} onPress={handleSaveEdit}>
                <Text style={styles.editSaveText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
      <CustomModal
        visible={showDeleteConfirmation}
        onClose={handleCancelDelete}
        title="Delete Message"
        subtitle="Are you sure you want to delete this message? This action cannot be undone."
        actions={[
          {
            label: 'Cancel',
            onPress: handleCancelDelete,
          },
          {
            label: 'Delete',
            onPress: handleConfirmDelete,
            color: '#FF3B30',
          },
        ]}
      />

      {/* File Selection Modal */}
      <CustomFileSelectionModal
        visible={showFileSelection}
        onClose={() => setShowFileSelection(false)}
        onImageSelected={handleImageUpload}
        onFileSelected={handleFileUpload}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f8' },
  headerContainer: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e0e0e0',
  },
  groupAvatar: { width: 40, height: 40, borderRadius: 20, marginRight: 10 },
  groupAvatarFallback: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#eef5ff', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  groupAvatarText: { fontSize: 18, color: '#007AFF', fontWeight: 'bold' },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: 'bold', color: '#222' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerIcon: { marginLeft: 8 },
  messageBubble: {
    marginVertical: 6,
    padding: 10,
    borderRadius: 12,
    maxWidth: '80%',
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  myMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#d1eaff',
  },
  otherMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
  },
  sender: { fontWeight: 'bold', fontSize: 13, color: '#007AFF', marginBottom: 2 },
  messageText: { fontSize: 16, marginTop: 2 },
  messageImage: { width: 180, height: 180, borderRadius: 10, marginTop: 6 },
  timestamp: { fontSize: 11, color: '#888', marginTop: 4, alignSelf: 'flex-end' },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  input: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 16,
    marginRight: 10,
  },
  inputIcon: { marginRight: 8 },
  sendButton: {
    backgroundColor: '#007AFF',
    borderRadius: 20,
    padding: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    padding: 8,
    marginRight: 4,
  },
  headerMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerAvatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
    backgroundColor: '#eef5ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#eef5ff', justifyContent: 'center', alignItems: 'center' },
  headerAvatarImage: { width: 36, height: 36, borderRadius: 18, resizeMode: 'cover', justifyContent: 'center', alignItems: 'center' },
  headerAvatarText: {
    fontSize: 18,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#222',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    // backgroundColor: 'rgba(255,0,0,0.1)', // Uncomment for debug
  },
  headerIcon: {
    padding: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageActionPopover: {
    backgroundColor: '#fff',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    width: 200,
    padding: 10,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
  },
  actionText: {
    marginLeft: 10,
    fontSize: 16,
    color: '#333',
  },
  editModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editModal: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    width: '90%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  editModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 15,
    textAlign: 'center',
  },
  editTextInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  editModalActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  editCancelButton: {
    backgroundColor: '#e0e0e0',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  editCancelText: {
    color: '#333',
    fontSize: 16,
    fontWeight: 'bold',
  },
  editSaveButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  editSaveText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default GroupChatScreen; 