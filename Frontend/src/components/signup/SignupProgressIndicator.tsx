import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface SignupProgressIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

const SignupProgressIndicator: React.FC<SignupProgressIndicatorProps> = ({
  currentStep,
  totalSteps,
}) => {
  const steps = [
    { title: 'Account', icon: 'person' },
    { title: 'Personal', icon: 'information' },
    { title: 'Profile', icon: 'camera' },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.progressBar}>
        {steps.map((step, index) => (
          <View key={index} style={styles.stepContainer}>
            <View
              style={[
                styles.stepCircle,
                index < currentStep && styles.stepCompleted,
                index === currentStep - 1 && styles.stepCurrent,
              ]}
            >
              {index < currentStep ? (
                <Ionicons name="checkmark" size={16} color="#fff" />
              ) : (
                <Ionicons name={step.icon as any} size={16} color="#666" />
              )}
            </View>
            <Text
              style={[
                styles.stepTitle,
                index < currentStep && styles.stepTitleCompleted,
                index === currentStep - 1 && styles.stepTitleCurrent,
              ]}
            >
              {step.title}
            </Text>
            {index < steps.length - 1 && (
              <View
                style={[
                  styles.stepLine,
                  index < currentStep - 1 && styles.stepLineCompleted,
                ]}
              />
            )}
          </View>
        ))}
      </View>
      
      <Text style={styles.progressText}>
        Step {currentStep} of {totalSteps}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  progressBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  stepContainer: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  stepCompleted: {
    backgroundColor: '#2196F3',
  },
  stepCurrent: {
    backgroundColor: '#2196F3',
    shadowColor: '#2196F3',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  stepTitle: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
    marginTop: 4,
  },
  stepTitleCompleted: {
    color: '#2196F3',
  },
  stepTitleCurrent: {
    color: '#2196F3',
    fontWeight: 'bold',
  },
  stepLine: {
    width: 40,
    height: 2,
    backgroundColor: '#f0f0f0',
    marginHorizontal: 4,
  },
  stepLineCompleted: {
    backgroundColor: '#2196F3',
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
});

export default SignupProgressIndicator; 