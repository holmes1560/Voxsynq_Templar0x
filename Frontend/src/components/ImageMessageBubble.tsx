import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import ImageViewing from 'react-native-image-viewing';

interface ImageMessageBubbleProps {
  imageUrl: string;
  style?: any;
  onLongPress?: () => void;
}

const ImageMessageBubble: React.FC<ImageMessageBubbleProps> = ({ 
  imageUrl, 
  style, 
  onLongPress 
}) => {
  const [isImageViewerVisible, setIsImageViewerVisible] = useState(false);

  const handleImagePress = () => {
    setIsImageViewerVisible(true);
  };

  const handleCloseImageViewer = () => {
    setIsImageViewerVisible(false);
  };

  return (
    <>
      <Pressable 
        onPress={handleImagePress}
        onLongPress={onLongPress}
        style={[styles.imageContainer, style]}
      >
        <Image 
          source={{ uri: imageUrl }} 
          style={styles.image}
          resizeMode="cover"
        />
      </Pressable>
      
      <ImageViewing
        images={[{ uri: imageUrl }]}
        imageIndex={0}
        visible={isImageViewerVisible}
        onRequestClose={handleCloseImageViewer}
        swipeToCloseEnabled={true}
        doubleTapToZoomEnabled={true}
      />
    </>
  );
};

const styles = StyleSheet.create({
  imageContainer: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 6,
  },
  image: {
    width: 180,
    height: 180,
    borderRadius: 12,
  },
});

export default ImageMessageBubble; 