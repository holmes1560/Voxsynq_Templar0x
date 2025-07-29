import { userService } from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import CustomModal from '../src/components/CustomModal';

const EditProfileScreen = () => {
  const router = useRouter();
  
  // Form state for all editable fields
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    bio: '',
    country: '',
    timezone: '',
    gender: '',
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [genderModalVisible, setGenderModalVisible] = useState(false);
  const [countryModalVisible, setCountryModalVisible] = useState(false);

  // Gender options
  const genderOptions = [
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
    { value: 'other', label: 'Other' },
    { value: 'prefer-not-to-say', label: 'Prefer not to say' },
  ];

  // Popular countries with timezones
  const countryOptions = [
    { name: 'United States', timezone: 'America/New_York' },
    { name: 'Canada', timezone: 'America/Toronto' },
    { name: 'United Kingdom', timezone: 'Europe/London' },
    { name: 'Germany', timezone: 'Europe/Berlin' },
    { name: 'France', timezone: 'Europe/Paris' },
    { name: 'Spain', timezone: 'Europe/Madrid' },
    { name: 'Italy', timezone: 'Europe/Rome' },
    { name: 'Netherlands', timezone: 'Europe/Amsterdam' },
    { name: 'Sweden', timezone: 'Europe/Stockholm' },
    { name: 'Norway', timezone: 'Europe/Oslo' },
    { name: 'Denmark', timezone: 'Europe/Copenhagen' },
    { name: 'Finland', timezone: 'Europe/Helsinki' },
    { name: 'Switzerland', timezone: 'Europe/Zurich' },
    { name: 'Austria', timezone: 'Europe/Vienna' },
    { name: 'Belgium', timezone: 'Europe/Brussels' },
    { name: 'Ireland', timezone: 'Europe/Dublin' },
    { name: 'Portugal', timezone: 'Europe/Lisbon' },
    { name: 'Greece', timezone: 'Europe/Athens' },
    { name: 'Poland', timezone: 'Europe/Warsaw' },
    { name: 'Czech Republic', timezone: 'Europe/Prague' },
    { name: 'Hungary', timezone: 'Europe/Budapest' },
    { name: 'Slovakia', timezone: 'Europe/Bratislava' },
    { name: 'Slovenia', timezone: 'Europe/Ljubljana' },
    { name: 'Croatia', timezone: 'Europe/Zagreb' },
    { name: 'Serbia', timezone: 'Europe/Belgrade' },
    { name: 'Bulgaria', timezone: 'Europe/Sofia' },
    { name: 'Romania', timezone: 'Europe/Bucharest' },
    { name: 'Ukraine', timezone: 'Europe/Kiev' },
    { name: 'Belarus', timezone: 'Europe/Minsk' },
    { name: 'Lithuania', timezone: 'Europe/Vilnius' },
    { name: 'Latvia', timezone: 'Europe/Riga' },
    { name: 'Estonia', timezone: 'Europe/Tallinn' },
    { name: 'Russia', timezone: 'Europe/Moscow' },
    { name: 'Turkey', timezone: 'Europe/Istanbul' },
    { name: 'Israel', timezone: 'Asia/Jerusalem' },
    { name: 'Saudi Arabia', timezone: 'Asia/Riyadh' },
    { name: 'United Arab Emirates', timezone: 'Asia/Dubai' },
    { name: 'Qatar', timezone: 'Asia/Qatar' },
    { name: 'Kuwait', timezone: 'Asia/Kuwait' },
    { name: 'Bahrain', timezone: 'Asia/Bahrain' },
    { name: 'Oman', timezone: 'Asia/Muscat' },
    { name: 'Jordan', timezone: 'Asia/Amman' },
    { name: 'Lebanon', timezone: 'Asia/Beirut' },
    { name: 'Syria', timezone: 'Asia/Damascus' },
    { name: 'Iraq', timezone: 'Asia/Baghdad' },
    { name: 'Iran', timezone: 'Asia/Tehran' },
    { name: 'Afghanistan', timezone: 'Asia/Kabul' },
    { name: 'Pakistan', timezone: 'Asia/Karachi' },
    { name: 'India', timezone: 'Asia/Kolkata' },
    { name: 'Bangladesh', timezone: 'Asia/Dhaka' },
    { name: 'Sri Lanka', timezone: 'Asia/Colombo' },
    { name: 'Nepal', timezone: 'Asia/Kathmandu' },
    { name: 'Bhutan', timezone: 'Asia/Thimphu' },
    { name: 'Myanmar', timezone: 'Asia/Yangon' },
    { name: 'Thailand', timezone: 'Asia/Bangkok' },
    { name: 'Laos', timezone: 'Asia/Vientiane' },
    { name: 'Cambodia', timezone: 'Asia/Phnom_Penh' },
    { name: 'Vietnam', timezone: 'Asia/Ho_Chi_Minh' },
    { name: 'Malaysia', timezone: 'Asia/Kuala_Lumpur' },
    { name: 'Singapore', timezone: 'Asia/Singapore' },
    { name: 'Indonesia', timezone: 'Asia/Jakarta' },
    { name: 'Philippines', timezone: 'Asia/Manila' },
    { name: 'Brunei', timezone: 'Asia/Brunei' },
    { name: 'East Timor', timezone: 'Asia/Dili' },
    { name: 'China', timezone: 'Asia/Shanghai' },
    { name: 'Hong Kong', timezone: 'Asia/Hong_Kong' },
    { name: 'Taiwan', timezone: 'Asia/Taipei' },
    { name: 'Macau', timezone: 'Asia/Macau' },
    { name: 'Japan', timezone: 'Asia/Tokyo' },
    { name: 'South Korea', timezone: 'Asia/Seoul' },
    { name: 'North Korea', timezone: 'Asia/Pyongyang' },
    { name: 'Mongolia', timezone: 'Asia/Ulaanbaatar' },
    { name: 'Kazakhstan', timezone: 'Asia/Almaty' },
    { name: 'Uzbekistan', timezone: 'Asia/Tashkent' },
    { name: 'Kyrgyzstan', timezone: 'Asia/Bishkek' },
    { name: 'Tajikistan', timezone: 'Asia/Dushanbe' },
    { name: 'Turkmenistan', timezone: 'Asia/Ashgabat' },
    { name: 'Azerbaijan', timezone: 'Asia/Baku' },
    { name: 'Georgia', timezone: 'Asia/Tbilisi' },
    { name: 'Armenia', timezone: 'Asia/Yerevan' },
    { name: 'Australia', timezone: 'Australia/Sydney' },
    { name: 'New Zealand', timezone: 'Pacific/Auckland' },
    { name: 'Fiji', timezone: 'Pacific/Fiji' },
    { name: 'Papua New Guinea', timezone: 'Pacific/Port_Moresby' },
    { name: 'Solomon Islands', timezone: 'Pacific/Guadalcanal' },
    { name: 'Vanuatu', timezone: 'Pacific/Efate' },
    { name: 'New Caledonia', timezone: 'Pacific/Noumea' },
    { name: 'French Polynesia', timezone: 'Pacific/Tahiti' },
    { name: 'Samoa', timezone: 'Pacific/Apia' },
    { name: 'Tonga', timezone: 'Pacific/Tongatapu' },
    { name: 'Cook Islands', timezone: 'Pacific/Rarotonga' },
    { name: 'Niue', timezone: 'Pacific/Niue' },
    { name: 'Tokelau', timezone: 'Pacific/Fakaofo' },
    { name: 'Tuvalu', timezone: 'Pacific/Funafuti' },
    { name: 'Kiribati', timezone: 'Pacific/Tarawa' },
    { name: 'Nauru', timezone: 'Pacific/Nauru' },
    { name: 'Marshall Islands', timezone: 'Pacific/Majuro' },
    { name: 'Micronesia', timezone: 'Pacific/Pohnpei' },
    { name: 'Palau', timezone: 'Pacific/Palau' },
    { name: 'Northern Mariana Islands', timezone: 'Pacific/Saipan' },
    { name: 'Guam', timezone: 'Pacific/Guam' },
    { name: 'American Samoa', timezone: 'Pacific/Pago_Pago' },
    { name: 'Wallis and Futuna', timezone: 'Pacific/Wallis' },
    { name: 'Pitcairn Islands', timezone: 'Pacific/Pitcairn' },
    { name: 'Mexico', timezone: 'America/Mexico_City' },
    { name: 'Guatemala', timezone: 'America/Guatemala' },
    { name: 'Belize', timezone: 'America/Belize' },
    { name: 'El Salvador', timezone: 'America/El_Salvador' },
    { name: 'Honduras', timezone: 'America/Tegucigalpa' },
    { name: 'Nicaragua', timezone: 'America/Managua' },
    { name: 'Costa Rica', timezone: 'America/Costa_Rica' },
    { name: 'Panama', timezone: 'America/Panama' },
    { name: 'Colombia', timezone: 'America/Bogota' },
    { name: 'Venezuela', timezone: 'America/Caracas' },
    { name: 'Guyana', timezone: 'America/Guyana' },
    { name: 'Suriname', timezone: 'America/Paramaribo' },
    { name: 'French Guiana', timezone: 'America/Cayenne' },
    { name: 'Brazil', timezone: 'America/Sao_Paulo' },
    { name: 'Ecuador', timezone: 'America/Guayaquil' },
    { name: 'Peru', timezone: 'America/Lima' },
    { name: 'Bolivia', timezone: 'America/La_Paz' },
    { name: 'Paraguay', timezone: 'America/Asuncion' },
    { name: 'Uruguay', timezone: 'America/Montevideo' },
    { name: 'Argentina', timezone: 'America/Argentina/Buenos_Aires' },
    { name: 'Chile', timezone: 'America/Santiago' },
    { name: 'Falkland Islands', timezone: 'Atlantic/Stanley' },
    { name: 'South Georgia', timezone: 'Atlantic/South_Georgia' },
    { name: 'South Africa', timezone: 'Africa/Johannesburg' },
    { name: 'Namibia', timezone: 'Africa/Windhoek' },
    { name: 'Botswana', timezone: 'Africa/Gaborone' },
    { name: 'Zimbabwe', timezone: 'Africa/Harare' },
    { name: 'Zambia', timezone: 'Africa/Lusaka' },
    { name: 'Malawi', timezone: 'Africa/Blantyre' },
    { name: 'Mozambique', timezone: 'Africa/Maputo' },
    { name: 'Tanzania', timezone: 'Africa/Dar_es_Salaam' },
    { name: 'Kenya', timezone: 'Africa/Nairobi' },
    { name: 'Uganda', timezone: 'Africa/Kampala' },
    { name: 'Rwanda', timezone: 'Africa/Kigali' },
    { name: 'Burundi', timezone: 'Africa/Bujumbura' },
    { name: 'Democratic Republic of the Congo', timezone: 'Africa/Kinshasa' },
    { name: 'Republic of the Congo', timezone: 'Africa/Brazzaville' },
    { name: 'Gabon', timezone: 'Africa/Libreville' },
    { name: 'Equatorial Guinea', timezone: 'Africa/Malabo' },
    { name: 'Cameroon', timezone: 'Africa/Douala' },
    { name: 'Central African Republic', timezone: 'Africa/Bangui' },
    { name: 'Chad', timezone: 'Africa/Ndjamena' },
    { name: 'Niger', timezone: 'Africa/Niamey' },
    { name: 'Nigeria', timezone: 'Africa/Lagos' },
    { name: 'Benin', timezone: 'Africa/Porto-Novo' },
    { name: 'Togo', timezone: 'Africa/Lome' },
    { name: 'Ghana', timezone: 'Africa/Accra' },
    { name: 'Ivory Coast', timezone: 'Africa/Abidjan' },
    { name: 'Liberia', timezone: 'Africa/Monrovia' },
    { name: 'Sierra Leone', timezone: 'Africa/Freetown' },
    { name: 'Guinea', timezone: 'Africa/Conakry' },
    { name: 'Guinea-Bissau', timezone: 'Africa/Bissau' },
    { name: 'Senegal', timezone: 'Africa/Dakar' },
    { name: 'The Gambia', timezone: 'Africa/Banjul' },
    { name: 'Mauritania', timezone: 'Africa/Nouakchott' },
    { name: 'Mali', timezone: 'Africa/Bamako' },
    { name: 'Burkina Faso', timezone: 'Africa/Ouagadougou' },
    { name: 'Algeria', timezone: 'Africa/Algiers' },
    { name: 'Tunisia', timezone: 'Africa/Tunis' },
    { name: 'Libya', timezone: 'Africa/Tripoli' },
    { name: 'Egypt', timezone: 'Africa/Cairo' },
    { name: 'Sudan', timezone: 'Africa/Khartoum' },
    { name: 'South Sudan', timezone: 'Africa/Juba' },
    { name: 'Ethiopia', timezone: 'Africa/Addis_Ababa' },
    { name: 'Eritrea', timezone: 'Africa/Asmara' },
    { name: 'Djibouti', timezone: 'Africa/Djibouti' },
    { name: 'Somalia', timezone: 'Africa/Mogadishu' },
    { name: 'Morocco', timezone: 'Africa/Casablanca' },
    { name: 'Western Sahara', timezone: 'Africa/El_Aaiun' },
    { name: 'Cape Verde', timezone: 'Atlantic/Cape_Verde' },
    { name: 'Mauritius', timezone: 'Indian/Mauritius' },
    { name: 'Seychelles', timezone: 'Indian/Mahe' },
    { name: 'Comoros', timezone: 'Indian/Comoro' },
    { name: 'Madagascar', timezone: 'Indian/Antananarivo' },
    { name: 'Mayotte', timezone: 'Indian/Mayotte' },
    { name: 'Réunion', timezone: 'Indian/Reunion' },
    { name: 'Greenland', timezone: 'America/Godthab' },
    { name: 'Iceland', timezone: 'Atlantic/Reykjavik' },
    { name: 'Faroe Islands', timezone: 'Atlantic/Faroe' },
    { name: 'Svalbard and Jan Mayen', timezone: 'Arctic/Longyearbyen' },
    { name: 'Antarctica', timezone: 'Antarctica/McMurdo' },
  ].sort((a, b) => a.name.localeCompare(b.name));

  useEffect(() => {
    let mounted = true;
    userService.getMe().then((data) => {
      if (mounted) {
        setFormData({
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          bio: data.bio || '',
          country: data.country || '',
          timezone: data.timezone || '',
          gender: data.gender || '',
        });
      }
    });
    return () => { mounted = false; };
  }, []);

  const handleSave = async () => {
    setLoading(true);
    setError('');
    try {
      await userService.updateMe(formData);
      Alert.alert('Success', 'Profile updated successfully!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (e: any) {
      setError(e.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleGenderSelect = (gender) => {
    setFormData(prev => ({ ...prev, gender }));
    setGenderModalVisible(false);
  };

  const handleCountrySelect = (country, timezone) => {
    setFormData(prev => ({ ...prev, country, timezone }));
    setCountryModalVisible(false);
  };

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getGenderLabel = (value) => {
    const option = genderOptions.find(opt => opt.value === value);
    return option ? option.label : 'Select gender';
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}>
          <Ionicons name="close" size={24} color="#666" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <TouchableOpacity onPress={handleSave} disabled={loading} style={styles.headerButton}>
          <Text style={[styles.saveButton, loading && styles.saveButtonDisabled]}>
            {loading ? 'Saving...' : 'Save'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {error ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={20} color="#D32F2F" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Personal Information Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>First Name</Text>
            <TextInput
              style={styles.input}
              value={formData.firstName}
              onChangeText={(value) => updateFormData('firstName', value)}
              placeholder="Enter your first name"
              placeholderTextColor="#999"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Last Name</Text>
            <TextInput
              style={styles.input}
              value={formData.lastName}
              onChangeText={(value) => updateFormData('lastName', value)}
              placeholder="Enter your last name"
              placeholderTextColor="#999"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Gender</Text>
            <TouchableOpacity
              style={styles.pickerButton}
              onPress={() => setGenderModalVisible(true)}
            >
              <Text style={[styles.pickerButtonText, !formData.gender && styles.placeholderText]}>
                {getGenderLabel(formData.gender)}
              </Text>
              <Ionicons name="chevron-down" size={20} color="#666" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Location Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Location</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Country</Text>
            <TouchableOpacity
              style={styles.pickerButton}
              onPress={() => setCountryModalVisible(true)}
            >
              <Text style={[styles.pickerButtonText, !formData.country && styles.placeholderText]}>
                {formData.country || 'Select your country'}
              </Text>
              <Ionicons name="chevron-down" size={20} color="#666" />
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Timezone</Text>
            <Text style={styles.timezoneText}>
              {formData.timezone || 'Will be set automatically based on country'}
            </Text>
          </View>
        </View>

        {/* About Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Bio</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={formData.bio}
              onChangeText={(value) => updateFormData('bio', value)}
              placeholder="Tell us about yourself (max 150 characters)"
              placeholderTextColor="#999"
              multiline
              numberOfLines={4}
              maxLength={150}
            />
            <Text style={styles.charCount}>
              {formData.bio.length}/150
            </Text>
          </View>
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[styles.saveButtonLarge, loading && styles.saveButtonLargeDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          <Ionicons name="checkmark" size={20} color="#fff" />
          <Text style={styles.saveButtonLargeText}>
            {loading ? 'Saving Changes...' : 'Save Changes'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Gender Selection Modal */}
      <CustomModal
        visible={genderModalVisible}
        onClose={() => setGenderModalVisible(false)}
        title="Select Gender"
        subtitle="Choose your gender:"
        actions={[
          ...genderOptions.map(option => ({
            label: option.label,
            onPress: () => handleGenderSelect(option.value)
          })),
          { label: 'Cancel', onPress: () => setGenderModalVisible(false), color: '#D32F2F' }
        ]}
      />

      {/* Country Selection Modal */}
      <CustomModal
        visible={countryModalVisible}
        onClose={() => setCountryModalVisible(false)}
        title="Select Country"
        subtitle="Choose your country:"
        actions={[
          ...countryOptions.slice(0, 20).map(country => ({
            label: country.name,
            onPress: () => handleCountrySelect(country.name, country.timezone)
          })),
          { label: 'Show More Countries', onPress: () => {
            // For now, just show first 20 countries
            // In a real app, you'd implement pagination or search
            Alert.alert('Info', 'More countries available in the full version');
          }},
          { label: 'Cancel', onPress: () => setCountryModalVisible(false), color: '#D32F2F' }
        ]}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  saveButton: {
    color: '#2196F3',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButtonDisabled: {
    color: '#ccc',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffebee',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  errorText: {
    color: '#D32F2F',
    marginLeft: 8,
    fontSize: 14,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 15,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#333',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
    marginTop: 5,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 15,
    backgroundColor: '#fff',
  },
  pickerButtonText: {
    fontSize: 16,
    color: '#333',
  },
  placeholderText: {
    color: '#999',
  },
  timezoneText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 5,
  },
  saveButtonLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2196F3',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 10,
    marginBottom: 30,
    shadowColor: '#2196F3',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  saveButtonLargeDisabled: {
    backgroundColor: '#ccc',
    shadowOpacity: 0,
  },
  saveButtonLargeText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
});

export default EditProfileScreen; 