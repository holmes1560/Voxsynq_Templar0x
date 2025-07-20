import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';

// A reusable component for each settings item
const SettingsItem = ({ icon, label, onPress }) => (
  <Pressable style={styles.itemContainer} onPress={onPress}>
    <Ionicons name={icon} size={22} color="#555" style={styles.itemIcon} />
    <Text style={styles.itemLabel}>{label}</Text>
    <Ionicons name="chevron-forward" size={20} color="#ccc" />
  </Pressable>
);

const SettingsScreen = () => {
  const router = useRouter();
  const { signOut } = useAuth();

  const handleLogout = () => {
    // We will add the actual logout logic here later
    //console.log("Logout pressed");
    // After logging out, we should navigate back to the auth flow
    //router.replace('/(auth)/login');
    signOut();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Custom Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <SettingsItem icon="person-circle-outline" label="Edit Profile" onPress={() => console.log("Edit Profile pressed")} />
          <SettingsItem icon="lock-closed-outline" label="Change Password" onPress={() => console.log("Change Password pressed")} />
          <SettingsItem icon="notifications-outline" label="Notifications" onPress={() => console.log("Notifications pressed")} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support & About</Text>
          <SettingsItem icon="help-circle-outline" label="Help & Support" onPress={() => console.log("Help pressed")} />
          <SettingsItem icon="document-text-outline" label="Terms and Conditions" onPress={() => console.log("Terms pressed")} />
          <SettingsItem icon="shield-checkmark-outline" label="Privacy Policy" onPress={() => console.log("Privacy pressed")} />
        </View>

        {/* Logout Button */}
        <View style={styles.logoutSection}>
          <Pressable style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={22} color="#D32F2F" style={styles.logoutIcon} />
            <Text style={styles.logoutText}>Log Out</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// Styles matching the existing app design
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  section: {
    marginTop: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e0e0e0',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 8,
    textTransform: 'uppercase',
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderColor: '#f0f0f0',
  },
  itemIcon: {
    marginRight: 15,
  },
  itemLabel: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  logoutSection: {
    marginTop: 30,
    paddingHorizontal: 20,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  logoutIcon: {
    marginRight: 10,
  },
  logoutText: {
    fontSize: 16,
    color: '#D32F2F',
    fontWeight: '600',
  },
});

export default SettingsScreen;