import AudioPreviewBar from '@/components/audio/AudioPreviewBar';
import AudioRecorderBar from '@/components/audio/AudioRecorderBar';
import Avatar from '@/components/Avatar';
import StatusIndicator from '@/components/StatusIndicator';
import UserStatusText from '@/components/UserStatusText';
import { useAuth } from '@/context/AuthContext';
import { useCallSignal } from '@/context/CallSignalContext';
import { useUserStatus } from '@/hooks/useUserStatus';
import { callService, fileService, messageService } from '@/services/api';
import { usePrivateReadStatusWebSocket, useWebSocket } from '@/services/useWebSocket';
import { useActionSheet } from '@expo/react-native-action-sheet';
import { Ionicons } from "@expo/vector-icons";
import { Audio } from 'expo-av';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    FlatList,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    View
} from "react-native";
import { PanGestureHandler } from 'react-native-gesture-handler';

import Animated, { Easing, runOnJS, useAnimatedGestureHandler, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import CustomFileSelectionModal from '../../src/components/CustomFileSelectionModal';
import CustomModal from '../../src/components/CustomModal';
import FileMessageBubble from '../../src/components/FileMessageBubble';
import ImageMessageBubble from '../../src/components/ImageMessageBubble';

type ChatMessage = any;

const MAX_RECORDING_DURATION = 60000; // 60 seconds
const PROGRESS_BAR_COLOR = '#2196F3';
const PROGRESS_BAR_BG = '#e0e0e0';
const PROGRESS_BAR_HEIGHT = 4;
const SCREEN_WIDTH = Dimensions.get('window').width;

// SwipeableMessageBubble component
const SWIPE_THRESHOLD = 60;
const ICON_START_OFFSET = -56; // further left for more slide-in
const ICON_END_OFFSET = 8;    // stops just before bubble
const ICON_SIZE = 24;
const ICON_BG_SIZE = 40;

// Static style for reply icon background and shadow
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
  // Icon animates from left to right as you swipe
  const iconStyle = useAnimatedStyle(() => {
    const progress = Math.min(Math.abs(translateX.value) / SWIPE_THRESHOLD, 1);
    const iconStart = -ICON_BG_SIZE - 32; // off-screen left
    const iconEnd = 8; // just before bubble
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
      translateX.value = withTiming(0, { duration: 180, easing: Easing.out(Easing.cubic) });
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
      {/* Reply icon animates from left to right, independent of bubble */}
      <Animated.View
        style={[replyIconStaticStyle, iconStyle, { top: undefined, bottom: undefined }]} // Remove top for flex centering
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

const ChatDetailScreen = () => {
  const router = useRouter();
  const { authData } = useAuth();

  const { id: contactId, contactName } = useLocalSearchParams<{ id: string, contactName: string }>();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [inputText, setInputText] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [showFileSelection, setShowFileSelection] = useState(false);

  // Audio player state
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [soundObj, setSoundObj] = useState<Audio.Sound | null>(null);
  const [audioStatus, setAudioStatus] = useState<any>(null);
  const [audioDurations, setAudioDurations] = useState<{ [id: string]: number }>({});

  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  // No lock/cancel state needed
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [recordingTimer, setRecordingTimer] = useState<NodeJS.Timeout | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [previewSound, setPreviewSound] = useState<Audio.Sound | null>(null);
  const [previewStatus, setPreviewStatus] = useState<any>(null);

  const { showActionSheetWithOptions } = useActionSheet();
  const [replyState, setReplyState] = useState<ChatMessage | null>(null);

  // Add ref for TextInput to focus it when reply gesture is performed
  const textInputRef = useRef<TextInput>(null);

  // Add state for message action popover
  const [selectedMessage, setSelectedMessage] = useState<ChatMessage | null>(null);
  const [showMessageActions, setShowMessageActions] = useState(false);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [editText, setEditText] = useState('');
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);

  const { isConnected, sendCallSignal } = useCallSignal();

  // Function to focus the text input when reply gesture is performed
  const focusTextInput = () => {
    if (textInputRef.current) {
      textInputRef.current.focus();
    }
  };

  // Function to handle reply gesture - set reply state and focus input
  const handleReplyGesture = (message: ChatMessage) => {
    setReplyState(message);
    focusTextInput();
  };

  // Function to handle long press - show message actions
  const handleMessageLongPress = (message: ChatMessage) => {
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
      await Clipboard.setStringAsync(selectedMessage?.content || '');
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
    setEditText(selectedMessage?.content || '');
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
      await messageService.deletePrivateMessage(selectedMessage?.id);
      setMessages(prev => prev.filter(msg => msg.id !== selectedMessage?.id));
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
    if (!editText.trim() || !editingMessage) return;
    
    try {
      await messageService.editPrivateMessage(editingMessage.id, editText);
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

  // Add state for recipient's last read timestamp
  const [recipientLastRead, setRecipientLastRead] = useState<number>(0);
  const [contactProfilePictureUrl, setContactProfilePictureUrl] = useState<string | null>(null);

  // Add user status hook for the contact
  const { statusData, status, loading: statusLoading } = useUserStatus(Number(contactId));

  // Subscribe to real-time private chat read status updates
  usePrivateReadStatusWebSocket(Number(contactId), (payload) => {
    console.log('Private Chat: Received read status update', payload);
    if (payload && payload.userId !== Number(authData?.user?.id)) {
      setRecipientLastRead(payload.lastReadTimestamp || 0);
    }
  });

  // Move onMessageReceived definition here
  const onMessageReceived = useCallback((newMessage: ChatMessage) => {
    setMessages(previousMessages => {
        const isOptimisticDuplicate =
            newMessage.senderId === Number(authData?.user?.id) &&
            previousMessages.some(msg => msg.id.toString().startsWith('temp-') && msg.content === newMessage.content);

        if (isOptimisticDuplicate) {
            return previousMessages.map(msg =>
                (msg.id.toString().startsWith('temp-') && msg.content === newMessage.content) ? newMessage : msg
            );
        } else {
            // If the new message is from the other user and we're in the chat, mark as read instantly
            if (newMessage.senderId !== Number(authData?.user?.id) && contactId && authData?.user) {
              const timestamp = new Date(newMessage.timestamp).getTime();
              if (!isNaN(timestamp)) {
                console.log('Private Chat: Marking as read on message receive', { contactId, timestamp });
                messageService.markPrivateAsRead(Number(contactId), timestamp + 1);
              }
            }
            return [newMessage, ...previousMessages];
        }
    });
  }, [authData, contactId]);

  const { isConnected: wsConnected, sendMessage } = useWebSocket(onMessageReceived);

  // Cleanup sound on unmount
  useEffect(() => {
    return () => {
      if (soundObj) {
        soundObj.unloadAsync();
      }
    };
  }, [soundObj]);

  // Play or pause audio
  const handleAudioPress = async (audioUrl: string, messageId: string) => {
    // If already playing this audio, pause it
    if (playingAudioId === messageId && soundObj && audioStatus?.isPlaying) {
      await soundObj.pauseAsync();
      setAudioStatus({ ...audioStatus, isPlaying: false });
      return;
    }
    // If playing another audio, stop it
    if (soundObj) {
      await soundObj.unloadAsync();
      setSoundObj(null);
      setPlayingAudioId(null);
      setAudioStatus(null);
    }
    // Load and play new audio
    const { sound } = await Audio.Sound.createAsync(
      { uri: audioUrl },
      { shouldPlay: true },
      (status: any) => {
        setAudioStatus(status);
        if (status.isLoaded && typeof status.durationMillis === 'number' && !audioDurations[messageId]) {
          setAudioDurations((prev) => ({ ...prev, [messageId]: status.durationMillis || 0 }));
        }
        if ('didJustFinish' in status && status.didJustFinish) {
          setPlayingAudioId(null);
          setSoundObj(null);
          setAudioStatus(null);
        }
      }
    );
    setSoundObj(sound);
    setPlayingAudioId(messageId);
  };

  // Start or stop recording (toggle)
  const handleMicPress = async () => {
    if (isRecording) {
      // Stop recording
      await stopRecording(false);
    } else {
      // Start recording
      try {
        await Audio.requestPermissionsAsync();
        await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
        const rec = new Audio.Recording();
        await rec.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
        await rec.startAsync();
        setRecording(rec);
        setIsRecording(true);
        setRecordingDuration(0);
        setRecordedUri(null);
        setIsPreviewing(false);
        setIsPlayingPreview(false);
        setPreviewSound(null);
        setPreviewStatus(null);
        // Timer
        const timer = setInterval(async () => {
          const status = await rec.getStatusAsync();
          if (status.isRecording) {
            setRecordingDuration(status.durationMillis);
          }
        }, 200);
        setRecordingTimer(timer as NodeJS.Timeout);
      } catch (e) {
        console.log('Recording error:', e);
        Alert.alert('Recording Error', 'Could not start audio recording.');
        setIsRecording(false);
      }
    }
  };

  // Stop recording
  const stopRecording = async (canceled: boolean) => {
    if (recording) {
      try {
        await recording.stopAndUnloadAsync();
        const uri = recording.getURI();
        setRecording(null);
        setIsRecording(false);
        if (recordingTimer) clearInterval(recordingTimer);
        setRecordingTimer(null);
        setRecordingDuration(0);
        if (!canceled && uri) {
          setRecordedUri(uri);
          setIsPreviewing(true);
        } else {
          setRecordedUri(null);
          setIsPreviewing(false);
        }
      } catch (e) {
        setRecording(null);
        setIsRecording(false);
        setRecordedUri(null);
        setIsPreviewing(false);
      }
    } else {
      // If not currently recording, ensure preview is not shown
      setIsRecording(false);
      setIsPreviewing(false);
    }
  };

  // Lock recording: stop pan responder, keep recording until user taps stop/send
  useEffect(() => {
    if (isRecording) {
      if (recordingTimer) clearInterval(recordingTimer);
      // Timer continues
      const timer = setInterval(async () => {
        if (recording) {
          const status = await recording.getStatusAsync();
          if (status.isRecording) {
            setRecordingDuration(status.durationMillis);
          }
        }
      }, 200);
      setRecordingTimer(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRecording]);

  // Cancel recording
  const cancelRecording = () => {
    stopRecording(true);
  };

  // Play preview
  const playPreview = async () => {
    if (!recordedUri) return;
    if (previewSound) {
      await previewSound.unloadAsync();
      setPreviewSound(null);
      setIsPlayingPreview(false);
      setPreviewStatus(null);
    }
    const { sound } = await Audio.Sound.createAsync(
      { uri: recordedUri },
      { shouldPlay: true },
      (status: any) => {
        setPreviewStatus(status);
        if ('didJustFinish' in status && status.didJustFinish) {
          setIsPlayingPreview(false);
        }
      }
    );
    setPreviewSound(sound);
    setIsPlayingPreview(true);
  };

  // Stop preview
  const stopPreview = async () => {
    if (previewSound) {
      await previewSound.pauseAsync();
      setIsPlayingPreview(false);
    }
  };

  // Send audio
  const sendAudio = async () => {
    if (!recordedUri) return;
    setIsUploading(true);
    let durationMillis = 0;
    try {
      // Get audio duration
      const { sound } = await Audio.Sound.createAsync({ uri: recordedUri });
      const status = await sound.getStatusAsync();
      durationMillis = status.durationMillis || 0;
      await sound.unloadAsync();
    } catch (e) {
      durationMillis = 0;
    }
    const optimisticMessage = {
      id: `temp-audio-${Date.now()}`,
      audioUrl: recordedUri,
      content: null,
      senderId: Number(authData?.user?.id),
      timestamp: new Date().toISOString(),
      audioDurationMillis: durationMillis,
    };
    setMessages(prev => [optimisticMessage, ...prev]);
    try {
      const uploadedUrl = await fileService.upload(recordedUri);
      sendMessage({
        content: null,
        audioUrl: uploadedUrl,
        imageUrl: null,
        recipientId: contactId,
        recipientUsername: contactName,
        audioDurationMillis: durationMillis,
      });
      setIsPreviewing(false);
      setRecordedUri(null);
    } catch (e) {
      Alert.alert('Upload Failed', 'Could not upload audio.');
      setMessages(prev => prev.filter(msg => msg.id !== optimisticMessage.id));
    } finally {
      setIsUploading(false);
    }
  };

  // Format milliseconds to mm:ss
  const formatMillis = (ms?: number) => {
    if (!ms) return '0:00';
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (contactId && authData) {
      setLoadingHistory(true);
      messageService.getChatHistory(Number(contactId))
        .then((history: any) => { setMessages(history.reverse()); })
        .catch((err: any) => console.error("Failed to fetch history:", err))
        .finally(() => setLoadingHistory(false));
    }
  }, [contactId, authData]);

  useEffect(() => {
    if (contactId && authData) {
      // Fetch recipient's last read timestamp
      messageService.getPrivateReadStatus(Number(contactId)).then((data: any) => {
        setRecipientLastRead(data?.lastReadTimestamp || 0);
      });
    }
  }, [contactId, authData]);

  useEffect(() => {
    // Fetch the other user's profile picture if not present
    if (!contactProfilePictureUrl && contactId) {
      messageService.getConversations().then(convos => {
        const convo = convos.find(
          c => (c.senderId === Number(contactId) && c.recipientId === authData?.user?.id) ||
               (c.recipientId === Number(contactId) && c.senderId === authData?.user?.id)
        );
        if (convo) {
          const url = convo.senderId === Number(contactId) ? convo.senderProfilePictureUrl : convo.recipientProfilePictureUrl;
          setContactProfilePictureUrl(url);
        }
      });
    }
  }, [contactId, authData, contactProfilePictureUrl]);

  // Mark messages as read when chat screen is focused
  useFocusEffect(
    React.useCallback(() => {
      if (messages.length > 0 && contactId && authData?.user) {
        // Find the latest message timestamp
        const latestMessage = messages[0]; // assuming messages are sorted newest first
        if (latestMessage) {
          const latestTimestamp = new Date(latestMessage.timestamp).getTime();
          if (!isNaN(latestTimestamp)) {
            // Mark as read up to the latest message
            console.log('Private Chat: Marking as read on focus', { contactId, latestTimestamp });
            messageService.markPrivateAsRead(Number(contactId), latestTimestamp + 1);
          }
        }
      }
    }, [messages, contactId, authData?.user])
  );

  // Mark messages as read when new messages arrive (if user is at bottom)
  useEffect(() => {
    if (messages.length > 0 && contactId && authData?.user) {
      const latestMessage = messages[0];
      if (latestMessage && latestMessage.senderId !== Number(authData.user.id)) {
        // Only mark as read if the latest message is from the other user
        const latestTimestamp = new Date(latestMessage.timestamp).getTime();
        if (!isNaN(latestTimestamp)) {
          console.log('Private Chat: Marking as read on new message', { contactId, latestTimestamp });
          messageService.markPrivateAsRead(Number(contactId), latestTimestamp + 1);
        }
      }
    }
  }, [messages, contactId, authData?.user]);

  const sendMessageHandler = () => {
    if (inputText.trim().length === 0 || !contactId || !contactName || !authData?.user) {
      return;
    }

    const optimisticMessage = {
      id: `temp-${Date.now()}`,
      content: inputText,
      senderId: Number(authData.user.id),
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [optimisticMessage, ...prev]);

    sendMessage({
      content: inputText,
      recipientId: contactId,
      recipientUsername: contactName,
      replyToMessageId: replyState?.id,
      replyToMessageContent: replyState?.content,
      replyToMessageSender: replyState?.senderUsername,
    });

    setInputText('');
    setReplyState(null); // Clear reply state after sending
  };

  const handleVoiceNote = () => Alert.alert("Feature Coming Soon", "Voice messaging is under development.");
  const handleFileSelection = () => {
    setShowFileSelection(true);
  };

  const handleTakePhoto = async () => {
    if (!authData?.user) return;
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Camera permissions are required.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      handleImageUpload(result.assets[0].uri);
    }
  };

  const handleChooseFromGallery = async () => {
    if (!authData?.user) return;
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Camera roll permissions are required.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      handleImageUpload(result.assets[0].uri);
    }
  };

  const handleImageUpload = async (selectedImageUri: string) => {
    const optimisticMessage = {
      id: `temp-img-${Date.now()}`,
      imageUrl: selectedImageUri,
      content: null,
      senderId: Number(authData?.user?.id),
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [optimisticMessage, ...prev]);
    setIsUploading(true);
    try {
      const uploadedUrl = await fileService.upload(selectedImageUri);
      sendMessage({
        content: null,
        imageUrl: uploadedUrl,
        audioUrl: null,
        recipientId: contactId,
        recipientUsername: contactName,
      });
    } catch (error: any) {
      Alert.alert('Upload Failed', error.message);
      setMessages(prev => prev.filter(msg => msg.id !== optimisticMessage.id));
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileUpload = async (fileUri: string, fileName: string, fileType: string) => {
    const optimisticMessage = {
      id: `temp-file-${Date.now()}`,
      fileUrl: fileUri,
      fileName: fileName,
      fileType: fileType,
      content: null,
      senderId: Number(authData?.user?.id),
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [optimisticMessage, ...prev]);
    setIsUploading(true);
    try {
      const uploadedUrl = await fileService.upload(fileUri, fileName, fileType);
      sendMessage({
        content: null,
        fileUrl: uploadedUrl,
        fileName: fileName,
        fileType: fileType,
        audioUrl: null,
        recipientId: contactId,
        recipientUsername: contactName,
      });
    } catch (error: any) {
      Alert.alert('Upload Failed', error.message);
      setMessages(prev => prev.filter(msg => msg.id !== optimisticMessage.id));
    } finally {
      setIsUploading(false);
    }
  };
  const renderMessage = ({ item: message }: { item: ChatMessage }) => {
    if (!authData?.user) return null;
    const isMyMessage = message.senderId === Number(authData.user.id);
    const isAudio = !!message.audioUrl;
    // Determine read receipt icon
    let readReceiptIcon = null;
    if (isMyMessage) {
      const msgTimestamp = new Date(message.timestamp).getTime();
      if (recipientLastRead >= msgTimestamp) {
        readReceiptIcon = <Ionicons name="checkmark-done" size={16} color="#2196F3" style={{ marginLeft: 4 }} />; // double tick
      } else {
        readReceiptIcon = <Ionicons name="checkmark" size={16} color="#bbb" style={{ marginLeft: 4 }} />; // single tick
      }
    }
    const isThisPlaying = playingAudioId === message.id && audioStatus?.isPlaying;
    return (
      <SwipeableMessageBubble
        onReply={() => handleReplyGesture(message)}
        onLongPressAnimated={() => handleMessageLongPress(message)}
      >
        <View style={[ styles.messageBubble, isMyMessage ? styles.fromMe : styles.fromThem, isAudio && styles.audioBubble ]}>
          {/* Reply preview */}
          {message.replyToMessageId && (
            <View style={{ backgroundColor: '#f0f0f0', padding: 6, borderRadius: 6, marginBottom: 4, borderLeftWidth: 3, borderLeftColor: '#2196F3' }}>
              <Text style={{ fontSize: 12, color: '#2196F3', fontWeight: 'bold' }}>Replying to {message.replyToMessageSender === message.senderUsername ? 'you' : message.replyToMessageSender}</Text>
              <Text numberOfLines={1} style={{ fontSize: 12, color: '#666' }}>{message.replyToMessageContent}</Text>
            </View>
          )}
          {message.imageUrl ? (
            <ImageMessageBubble 
              imageUrl={message.imageUrl}
              onLongPress={() => handleMessageLongPress(message)}
            />
          ) : message.fileUrl ? (
            <>
              <FileMessageBubble
                fileName={message.fileName || 'Document'}
                fileUrl={message.fileUrl}
                fileType={message.fileType || 'application/octet-stream'}
                fileSize={message.fileSize}
                onLongPress={() => handleMessageLongPress(message)}
              />
              <View style={styles.messageTimeContainer}>
                <Text style={[styles.messageTime, !isMyMessage && { color: '#888' }]}> 
                  {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit'})}
                </Text>
                {isMyMessage && readReceiptIcon}
              </View>
            </>
          ) : isAudio ? (
            <View style={{ width: 180, paddingTop: 18, justifyContent: 'center' }}>
              <Text style={{
                position: 'absolute',
                top: 0,
                right: 0,
                fontSize: 12,
                color: '#007AFF',
                fontWeight: 'bold'
              }}>
                {playingAudioId === message.id && audioStatus?.positionMillis
                  ? formatMillis(audioStatus.positionMillis)
                  : formatMillis(
                      message.audioDurationMillis ||
                      audioDurations[message.id] ||
                      message.durationMillis ||
                      0
                    )}
              </Text>
              <Pressable
                onPress={() => isThisPlaying
                  ? (soundObj && soundObj.pauseAsync() && setAudioStatus({ ...audioStatus, isPlaying: false }))
                  : handleAudioPress(message.audioUrl, message.id)
                }
                style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
              >
                <Ionicons name={isThisPlaying ? 'pause' : 'play'} size={24} color="#2196F3" />
                <View style={{ flex: 1, height: 8, backgroundColor: '#e0e0e0', borderRadius: 4, marginLeft: 8, marginRight: 8, justifyContent: 'center' }}>
                  <View style={{
                    width: playingAudioId === message.id && audioStatus?.positionMillis && (message.audioDurationMillis || audioDurations[message.id] || message.durationMillis)
                      ? `${Math.round((audioStatus.positionMillis / (message.audioDurationMillis || audioDurations[message.id] || message.durationMillis)) * 100)}%`
                      : '0%',
                    height: 8,
                    backgroundColor: '#007AFF',
                    borderRadius: 4
                  }} />
                </View>
              </Pressable>
              <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: 4 }}>
                <Text style={styles.messageTime}>
                  {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit'})}
                </Text>
                {isMyMessage && readReceiptIcon}
              </View>
            </View>
          ) : message.content ? (
            <Text style={ isMyMessage ? styles.myMessageText : styles.otherMessageText }>{message.content}</Text>
          ) : null}
          {!isAudio && !message.fileUrl && (
            <View style={styles.messageTimeContainer}>
              <Text style={[styles.messageTime, !isMyMessage && { color: '#888' }]}> 
                {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit'})}
              </Text>
              {isMyMessage && readReceiptIcon}
            </View>
          )}
        </View>
      </SwipeableMessageBubble>
    );
  };

  if (loadingHistory) {
      return (
          <SafeAreaView style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
              <ActivityIndicator size="large" />
          </SafeAreaView>
      )
  }

  return (
    <>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color="#007AFF" />
          </Pressable>
          <View style={styles.headerMain}>
           <View style={styles.headerAvatarContainer}>
                 <View style={{ position: 'relative', width: 36, height: 36 }}>
                   <Avatar imageUrl={contactProfilePictureUrl} name={contactName} size={36} />
                   <StatusIndicator status={status} size="small" showIndicator={!statusLoading} />
                 </View>
           </View>
              <View style={styles.headerTitleContainer}>
                <Text style={styles.headerTitle} numberOfLines={1}>{contactName || 'Chat'}</Text>
                {statusData && (
                  <UserStatusText statusText={statusData.statusText} statusColor={statusData.statusColor} size="small" />
                )}
              </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable style={styles.headerIcon} onPress={async () => {
              try {
                const calleeId = Number(contactId);
                const startedCall = await callService.startCall(authData.user.id, calleeId, 'VIDEO');
                if (sendCallSignal) {
                  sendCallSignal({
                    type: 'CALL_OFFER',
                    fromUserId: authData.user.id,
                    toUserId: calleeId,
                    callId: startedCall.id,
                    fromUserName: authData.user.username,
                    callType: 'VIDEO',
                  });
                }
                router.push({
                  pathname: '/video-call-background',
                  params: {
                    name: contactName,
                    avatar: '',
                    callId: startedCall.id,
                    toUserId: calleeId,
                  },
                });
              } catch (e) {
                console.error('Failed to start video call', e);
                Alert.alert('Failed to start video call');
              }
            }}>
              <Ionicons name="videocam" size={24} color="#007AFF" />
            </Pressable>
            <Pressable style={styles.headerIcon} onPress={async () => {
              try {
                const calleeId = Number(contactId);
                console.log('Starting call with:', {
                  callerId: authData.user.id,
                  calleeId,
                  type: 'VOICE'
                });
                const startedCall = await callService.startCall(authData.user.id, calleeId, 'VOICE');
                if (sendCallSignal) {
                  sendCallSignal({
                    type: 'CALL_OFFER',
                    fromUserId: authData.user.id,
                    toUserId: calleeId,
                    callId: startedCall.id,
                    fromUserName: authData.user.username,
                  });
                } else {
                  console.error('sendCallSignal is not defined');
                }
                router.push({
                  pathname: '/call-background',
                  params: {
                    name: contactName,
                    avatar: '',
                    callId: startedCall.id,
                    toUserId: calleeId,
                  },
                });
              } catch (e) {
                console.error('Failed to start call', e);
                Alert.alert('Failed to start call');
              }
            }}>
              <Ionicons name="call" size={24} color="#007AFF" />
            </Pressable>
          </View>
        </View>

        {/* Message List */}
        <FlatList
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id?.toString() || `${item.senderId}-${item.timestamp}-${Math.random()}`}
          style={styles.messagesListStyle}
          contentContainerStyle={styles.messagesContainer}
          inverted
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
        {/* Input Toolbar */}
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
          <View style={styles.inputContainer}>
            {isPreviewing ? (
              <AudioPreviewBar
                duration={previewStatus?.durationMillis || 0}
                isPlaying={isPlayingPreview}
                onPlayPause={isPlayingPreview ? stopPreview : playPreview}
                onSend={sendAudio}
                onCancel={cancelRecording}
                isUploading={isUploading}
              />
            ) : isRecording ? (
              <AudioRecorderBar
                duration={recordingDuration}
                onStop={() => handleMicPress()}
                onCancel={cancelRecording}
                isUploading={isUploading}
              >
                {isRecording && (
                  <View style={{ marginVertical: 8 }}>
                    <View style={{
                      width: '100%',
                      height: PROGRESS_BAR_HEIGHT,
                      backgroundColor: PROGRESS_BAR_BG,
                      borderRadius: 2,
                      overflow: 'hidden',
                    }}>
                      <View style={{
                        width: `${Math.min(100, (recordingDuration / MAX_RECORDING_DURATION) * 100)}%`,
                        height: '100%',
                        backgroundColor: PROGRESS_BAR_COLOR,
                      }} />
                    </View>
                  </View>
                )}
              </AudioRecorderBar>
            ) : (
              <>
                <Pressable
                  style={styles.inputIcon}
                  onPress={handleMicPress}
                >
                  <Ionicons name="mic" size={24} color="#007AFF" />
                </Pressable>
                <Pressable style={styles.inputIcon} onPress={handleFileSelection}>
                  <Ionicons name="camera" size={24} color="#007AFF" />
                </Pressable>
                <TextInput
                  style={styles.input}
                  value={inputText}
                  onChangeText={setInputText}
                  placeholder="Type a message..."
                  placeholderTextColor="#999"
                  multiline
                  ref={textInputRef}
                />
                {inputText.trim().length > 0 && (
                  <Pressable style={styles.sendButton} onPress={sendMessageHandler}>
                    <Ionicons name="send" size={20} color="#fff" />
                  </Pressable>
                )}
                {isUploading && (
                  <ActivityIndicator style={{ marginLeft: 10 }} color="#007AFF" />
                )}
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>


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
            {selectedMessage?.senderId === Number(authData?.user?.id) && (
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
    </>
  );
};

// --- STYLES with the visibility fix ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f0f2f5" },
  header: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 10,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#e5e5e5",
    backgroundColor: "#fff",
  },
  backButton: { padding: 5 },
  headerMain: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
      marginLeft: 10
  },
  headerAvatarContainer: { // New container for positioning
    width: 36,
    height: 36,
     marginRight: 10,
  },
  headerAvatar: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: "#eef5ff",
    justifyContent: "center", alignItems: "center", marginRight: 10,
  },
  headerAvatarText: { fontSize: 18, color: "#007AFF", fontWeight: "bold" },
  headerTitleContainer: { flex: 1 },
  headerTitle: { fontSize: 17, fontWeight: "bold" },
  headerStatus: { fontSize: 12, color: '#4CAF50' },
  headerActions: { flexDirection: "row", alignItems: "center" },
  headerIcon: { padding: 6, marginLeft: 10 },

  messagesListStyle: {
    flex: 1,
    paddingHorizontal: 10,
  },
  messagesContainer: {
    paddingVertical: 10,
  },
  messageBubble: {
    maxWidth: "80%", borderRadius: 20, padding: 12, marginBottom: 10,
  },
  fromMe: {
    backgroundColor: "#007AFF", alignSelf: "flex-end", borderBottomRightRadius: 5,
  },
  // CORRECTED STYLE for visibility
  fromThem: {
    backgroundColor: "#fff",
    alignSelf: "flex-start",
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderColor: '#e5e5e5',
  },
  myMessageText: {
      color: "#fff",
      fontSize: 16,
  },
  otherMessageText: {
      color: "#000",
      fontSize: 16,
  },
  messageTimeContainer: {
    flexDirection: "row", alignItems: "center", marginTop: 5, alignSelf: 'flex-end',
  },
  messageTime: { fontSize: 11, color: "#a0cfff" }, // Default light color for 'fromMe'
  readIcon: { marginLeft: 5 },
  inputContainer: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 10,
    paddingVertical: 8, borderTopWidth: 1, borderTopColor: "#e5e5e5",
    backgroundColor: "#fff",
  },
  inputIcon: { padding: 8, marginRight: 4 },
  input: {
    flex: 1, backgroundColor: "#f0f2f5", borderRadius: 20, paddingHorizontal: 15,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8, fontSize: 16, maxHeight: 100,
  },
  sendButton: {
    marginLeft: 10, backgroundColor: "#007AFF", borderRadius: 20,
    width: 40, height: 40, justifyContent: "center", alignItems: "center",
  },
  audioBubble: {
    backgroundColor: '#eaf4ff',
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginBottom: 10,
    minWidth: 120,
    maxWidth: '80%',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  audioContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  audioPlayButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    marginRight: 10,
  },
  audioTimer: {
    fontSize: 16,
    color: '#2196F3',
    fontWeight: 'bold',
    minWidth: 40,
    textAlign: 'center',
    marginRight: 10,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  messageActionPopover: {
    backgroundColor: '#fff',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    width: '80%',
    alignItems: 'center',
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    width: '100%',
  },
  actionText: {
    marginLeft: 10,
    fontSize: 16,
    color: '#333',
  },
  editModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  editModal: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    width: '90%',
    alignItems: 'center',
  },
  editModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  editTextInput: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  editModalActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  editCancelButton: {
    backgroundColor: '#e0e0e0',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  editCancelText: {
    color: '#007AFF',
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

export default ChatDetailScreen;