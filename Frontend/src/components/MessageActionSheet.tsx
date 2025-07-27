import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

interface MessageActionSheetProps {
  visible: boolean;
  onClose: () => void;
  onReply: () => void;
  onCopy: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  isMine: boolean;
  message?: any;
  anchorRef?: any;
}

const MessageActionSheet: React.FC<MessageActionSheetProps> = ({
  visible, // not used, parent controls visibility
  onClose,
  onReply,
  onCopy,
  onEdit,
  onDelete,
  isMine,
  message,
}) => {
  const actions = [
    { label: 'Reply', onPress: () => { onReply(); onClose(); } },
    { label: 'Copy', onPress: () => { onCopy(); onClose(); } },
    ...(isMine ? [
      { label: 'Edit', onPress: () => { onEdit && onEdit(); onClose(); } },
      { label: 'Delete', onPress: () => { onDelete && onDelete(); onClose(); }, color: '#D32F2F' },
    ] : []),
    { label: 'Cancel', onPress: onClose, color: '#888' },
  ];
  return (
    <View style={{ backgroundColor: '#fff', borderRadius: 10, minWidth: 140, paddingVertical: 4 }}>
      {actions.map((action, idx) => (
        <TouchableOpacity
          key={action.label + idx}
          onPress={action.onPress}
          style={{
            paddingVertical: 12,
            alignItems: 'center',
            borderBottomWidth: idx === actions.length - 1 ? 0 : 1,
            borderColor: '#eee',
          }}
        >
          <Text style={{ color: action.color || '#007AFF', fontSize: 16 }}>{action.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

export default MessageActionSheet; 