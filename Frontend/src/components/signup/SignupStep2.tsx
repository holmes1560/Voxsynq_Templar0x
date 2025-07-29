import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

interface SignupStep2Props {
  firstName: string;
  setFirstName: (firstName: string) => void;
  lastName: string;
  setLastName: (lastName: string) => void;
  birthday: Date | null;
  setBirthday: (birthday: Date | null) => void;
  country: string;
  setCountry: (country: string) => void;
  timezone: string;
  setTimezone: (timezone: string) => void;
  onNext: () => void;
  onBack: () => void;
}

const SignupStep2: React.FC<SignupStep2Props> = ({
  firstName,
  setFirstName,
  lastName,
  setLastName,
  birthday,
  setBirthday,
  country,
  setCountry,
  timezone,
  setTimezone,
  onNext,
  onBack,
}) => {
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const countries = [
    { name: 'Afghanistan', timezone: 'Asia/Kabul' },
    { name: 'Albania', timezone: 'Europe/Tirane' },
    { name: 'Algeria', timezone: 'Africa/Algiers' },
    { name: 'Andorra', timezone: 'Europe/Andorra' },
    { name: 'Angola', timezone: 'Africa/Luanda' },
    { name: 'Antigua and Barbuda', timezone: 'America/Antigua' },
    { name: 'Argentina', timezone: 'America/Argentina/Buenos_Aires' },
    { name: 'Armenia', timezone: 'Asia/Yerevan' },
    { name: 'Australia', timezone: 'Australia/Sydney' },
    { name: 'Austria', timezone: 'Europe/Vienna' },
    { name: 'Azerbaijan', timezone: 'Asia/Baku' },
    { name: 'Bahamas', timezone: 'America/Nassau' },
    { name: 'Bahrain', timezone: 'Asia/Bahrain' },
    { name: 'Bangladesh', timezone: 'Asia/Dhaka' },
    { name: 'Barbados', timezone: 'America/Barbados' },
    { name: 'Belarus', timezone: 'Europe/Minsk' },
    { name: 'Belgium', timezone: 'Europe/Brussels' },
    { name: 'Belize', timezone: 'America/Belize' },
    { name: 'Benin', timezone: 'Africa/Porto-Novo' },
    { name: 'Bhutan', timezone: 'Asia/Thimphu' },
    { name: 'Bolivia', timezone: 'America/La_Paz' },
    { name: 'Bosnia and Herzegovina', timezone: 'Europe/Sarajevo' },
    { name: 'Botswana', timezone: 'Africa/Gaborone' },
    { name: 'Brazil', timezone: 'America/Sao_Paulo' },
    { name: 'Brunei', timezone: 'Asia/Brunei' },
    { name: 'Bulgaria', timezone: 'Europe/Sofia' },
    { name: 'Burkina Faso', timezone: 'Africa/Ouagadougou' },
    { name: 'Burundi', timezone: 'Africa/Bujumbura' },
    { name: 'Cambodia', timezone: 'Asia/Phnom_Penh' },
    { name: 'Cameroon', timezone: 'Africa/Douala' },
    { name: 'Canada', timezone: 'America/Toronto' },
    { name: 'Cape Verde', timezone: 'Atlantic/Cape_Verde' },
    { name: 'Central African Republic', timezone: 'Africa/Bangui' },
    { name: 'Chad', timezone: 'Africa/Ndjamena' },
    { name: 'Chile', timezone: 'America/Santiago' },
    { name: 'China', timezone: 'Asia/Shanghai' },
    { name: 'Colombia', timezone: 'America/Bogota' },
    { name: 'Comoros', timezone: 'Indian/Comoro' },
    { name: 'Congo', timezone: 'Africa/Brazzaville' },
    { name: 'Costa Rica', timezone: 'America/Costa_Rica' },
    { name: 'Croatia', timezone: 'Europe/Zagreb' },
    { name: 'Cuba', timezone: 'America/Havana' },
    { name: 'Cyprus', timezone: 'Asia/Nicosia' },
    { name: 'Czech Republic', timezone: 'Europe/Prague' },
    { name: 'Democratic Republic of the Congo', timezone: 'Africa/Kinshasa' },
    { name: 'Denmark', timezone: 'Europe/Copenhagen' },
    { name: 'Djibouti', timezone: 'Africa/Djibouti' },
    { name: 'Dominica', timezone: 'America/Dominica' },
    { name: 'Dominican Republic', timezone: 'America/Santo_Domingo' },
    { name: 'East Timor', timezone: 'Asia/Dili' },
    { name: 'Ecuador', timezone: 'America/Guayaquil' },
    { name: 'Egypt', timezone: 'Africa/Cairo' },
    { name: 'El Salvador', timezone: 'America/El_Salvador' },
    { name: 'Equatorial Guinea', timezone: 'Africa/Malabo' },
    { name: 'Eritrea', timezone: 'Africa/Asmara' },
    { name: 'Estonia', timezone: 'Europe/Tallinn' },
    { name: 'Eswatini', timezone: 'Africa/Mbabane' },
    { name: 'Ethiopia', timezone: 'Africa/Addis_Ababa' },
    { name: 'Fiji', timezone: 'Pacific/Fiji' },
    { name: 'Finland', timezone: 'Europe/Helsinki' },
    { name: 'France', timezone: 'Europe/Paris' },
    { name: 'Gabon', timezone: 'Africa/Libreville' },
    { name: 'Gambia', timezone: 'Africa/Banjul' },
    { name: 'Georgia', timezone: 'Asia/Tbilisi' },
    { name: 'Germany', timezone: 'Europe/Berlin' },
    { name: 'Ghana', timezone: 'Africa/Accra' },
    { name: 'Greece', timezone: 'Europe/Athens' },
    { name: 'Grenada', timezone: 'America/Grenada' },
    { name: 'Guatemala', timezone: 'America/Guatemala' },
    { name: 'Guinea', timezone: 'Africa/Conakry' },
    { name: 'Guinea-Bissau', timezone: 'Africa/Bissau' },
    { name: 'Guyana', timezone: 'America/Guyana' },
    { name: 'Haiti', timezone: 'America/Port-au-Prince' },
    { name: 'Honduras', timezone: 'America/Tegucigalpa' },
    { name: 'Hungary', timezone: 'Europe/Budapest' },
    { name: 'Iceland', timezone: 'Atlantic/Reykjavik' },
    { name: 'India', timezone: 'Asia/Kolkata' },
    { name: 'Indonesia', timezone: 'Asia/Jakarta' },
    { name: 'Iran', timezone: 'Asia/Tehran' },
    { name: 'Iraq', timezone: 'Asia/Baghdad' },
    { name: 'Ireland', timezone: 'Europe/Dublin' },
    { name: 'Israel', timezone: 'Asia/Jerusalem' },
    { name: 'Italy', timezone: 'Europe/Rome' },
    { name: 'Ivory Coast', timezone: 'Africa/Abidjan' },
    { name: 'Jamaica', timezone: 'America/Jamaica' },
    { name: 'Japan', timezone: 'Asia/Tokyo' },
    { name: 'Jordan', timezone: 'Asia/Amman' },
    { name: 'Kazakhstan', timezone: 'Asia/Almaty' },
    { name: 'Kenya', timezone: 'Africa/Nairobi' },
    { name: 'Kiribati', timezone: 'Pacific/Tarawa' },
    { name: 'Kuwait', timezone: 'Asia/Kuwait' },
    { name: 'Kyrgyzstan', timezone: 'Asia/Bishkek' },
    { name: 'Laos', timezone: 'Asia/Vientiane' },
    { name: 'Latvia', timezone: 'Europe/Riga' },
    { name: 'Lebanon', timezone: 'Asia/Beirut' },
    { name: 'Lesotho', timezone: 'Africa/Maseru' },
    { name: 'Liberia', timezone: 'Africa/Monrovia' },
    { name: 'Libya', timezone: 'Africa/Tripoli' },
    { name: 'Liechtenstein', timezone: 'Europe/Vaduz' },
    { name: 'Lithuania', timezone: 'Europe/Vilnius' },
    { name: 'Luxembourg', timezone: 'Europe/Luxembourg' },
    { name: 'Madagascar', timezone: 'Indian/Antananarivo' },
    { name: 'Malawi', timezone: 'Africa/Blantyre' },
    { name: 'Malaysia', timezone: 'Asia/Kuala_Lumpur' },
    { name: 'Maldives', timezone: 'Indian/Maldives' },
    { name: 'Mali', timezone: 'Africa/Bamako' },
    { name: 'Malta', timezone: 'Europe/Malta' },
    { name: 'Marshall Islands', timezone: 'Pacific/Majuro' },
    { name: 'Mauritania', timezone: 'Africa/Nouakchott' },
    { name: 'Mauritius', timezone: 'Indian/Mauritius' },
    { name: 'Mexico', timezone: 'America/Mexico_City' },
    { name: 'Micronesia', timezone: 'Pacific/Pohnpei' },
    { name: 'Moldova', timezone: 'Europe/Chisinau' },
    { name: 'Monaco', timezone: 'Europe/Monaco' },
    { name: 'Mongolia', timezone: 'Asia/Ulaanbaatar' },
    { name: 'Montenegro', timezone: 'Europe/Podgorica' },
    { name: 'Morocco', timezone: 'Africa/Casablanca' },
    { name: 'Mozambique', timezone: 'Africa/Maputo' },
    { name: 'Myanmar', timezone: 'Asia/Yangon' },
    { name: 'Namibia', timezone: 'Africa/Windhoek' },
    { name: 'Nauru', timezone: 'Pacific/Nauru' },
    { name: 'Nepal', timezone: 'Asia/Kathmandu' },
    { name: 'Netherlands', timezone: 'Europe/Amsterdam' },
    { name: 'New Zealand', timezone: 'Pacific/Auckland' },
    { name: 'Nicaragua', timezone: 'America/Managua' },
    { name: 'Niger', timezone: 'Africa/Niamey' },
    { name: 'Nigeria', timezone: 'Africa/Lagos' },
    { name: 'North Korea', timezone: 'Asia/Pyongyang' },
    { name: 'North Macedonia', timezone: 'Europe/Skopje' },
    { name: 'Norway', timezone: 'Europe/Oslo' },
    { name: 'Oman', timezone: 'Asia/Muscat' },
    { name: 'Pakistan', timezone: 'Asia/Karachi' },
    { name: 'Palau', timezone: 'Pacific/Palau' },
    { name: 'Panama', timezone: 'America/Panama' },
    { name: 'Papua New Guinea', timezone: 'Pacific/Port_Moresby' },
    { name: 'Paraguay', timezone: 'America/Asuncion' },
    { name: 'Peru', timezone: 'America/Lima' },
    { name: 'Philippines', timezone: 'Asia/Manila' },
    { name: 'Poland', timezone: 'Europe/Warsaw' },
    { name: 'Portugal', timezone: 'Europe/Lisbon' },
    { name: 'Qatar', timezone: 'Asia/Qatar' },
    { name: 'Romania', timezone: 'Europe/Bucharest' },
    { name: 'Russia', timezone: 'Europe/Moscow' },
    { name: 'Rwanda', timezone: 'Africa/Kigali' },
    { name: 'Saint Kitts and Nevis', timezone: 'America/St_Kitts' },
    { name: 'Saint Lucia', timezone: 'America/St_Lucia' },
    { name: 'Saint Vincent and the Grenadines', timezone: 'America/St_Vincent' },
    { name: 'Samoa', timezone: 'Pacific/Apia' },
    { name: 'San Marino', timezone: 'Europe/San_Marino' },
    { name: 'Sao Tome and Principe', timezone: 'Africa/Sao_Tome' },
    { name: 'Saudi Arabia', timezone: 'Asia/Riyadh' },
    { name: 'Senegal', timezone: 'Africa/Dakar' },
    { name: 'Serbia', timezone: 'Europe/Belgrade' },
    { name: 'Seychelles', timezone: 'Indian/Mahe' },
    { name: 'Sierra Leone', timezone: 'Africa/Freetown' },
    { name: 'Singapore', timezone: 'Asia/Singapore' },
    { name: 'Slovakia', timezone: 'Europe/Bratislava' },
    { name: 'Slovenia', timezone: 'Europe/Ljubljana' },
    { name: 'Solomon Islands', timezone: 'Pacific/Guadalcanal' },
    { name: 'Somalia', timezone: 'Africa/Mogadishu' },
    { name: 'South Africa', timezone: 'Africa/Johannesburg' },
    { name: 'South Korea', timezone: 'Asia/Seoul' },
    { name: 'South Sudan', timezone: 'Africa/Juba' },
    { name: 'Spain', timezone: 'Europe/Madrid' },
    { name: 'Sri Lanka', timezone: 'Asia/Colombo' },
    { name: 'Sudan', timezone: 'Africa/Khartoum' },
    { name: 'Suriname', timezone: 'America/Paramaribo' },
    { name: 'Sweden', timezone: 'Europe/Stockholm' },
    { name: 'Switzerland', timezone: 'Europe/Zurich' },
    { name: 'Syria', timezone: 'Asia/Damascus' },
    { name: 'Taiwan', timezone: 'Asia/Taipei' },
    { name: 'Tajikistan', timezone: 'Asia/Dushanbe' },
    { name: 'Tanzania', timezone: 'Africa/Dar_es_Salaam' },
    { name: 'Thailand', timezone: 'Asia/Bangkok' },
    { name: 'Togo', timezone: 'Africa/Lome' },
    { name: 'Tonga', timezone: 'Pacific/Tongatapu' },
    { name: 'Trinidad and Tobago', timezone: 'America/Port_of_Spain' },
    { name: 'Tunisia', timezone: 'Africa/Tunis' },
    { name: 'Turkey', timezone: 'Europe/Istanbul' },
    { name: 'Turkmenistan', timezone: 'Asia/Ashgabat' },
    { name: 'Tuvalu', timezone: 'Pacific/Funafuti' },
    { name: 'Uganda', timezone: 'Africa/Kampala' },
    { name: 'Ukraine', timezone: 'Europe/Kiev' },
    { name: 'United Arab Emirates', timezone: 'Asia/Dubai' },
    { name: 'United Kingdom', timezone: 'Europe/London' },
    { name: 'United States', timezone: 'America/New_York' },
    { name: 'Uruguay', timezone: 'America/Montevideo' },
    { name: 'Uzbekistan', timezone: 'Asia/Tashkent' },
    { name: 'Vanuatu', timezone: 'Pacific/Efate' },
    { name: 'Vatican City', timezone: 'Europe/Vatican' },
    { name: 'Venezuela', timezone: 'America/Caracas' },
    { name: 'Vietnam', timezone: 'Asia/Ho_Chi_Minh' },
    { name: 'Yemen', timezone: 'Asia/Aden' },
    { name: 'Zambia', timezone: 'Africa/Lusaka' },
    { name: 'Zimbabwe', timezone: 'Africa/Harare' },
  ];

  const validateFields = () => {
    const newErrors: { [key: string]: string } = {};

    if (!firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }

    if (!country) {
      newErrors.country = 'Please select your country';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateFields()) {
      onNext();
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setBirthday(selectedDate);
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getAge = (birthDate: Date) => {
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  };

  const handleCountryChange = (text: string) => {
    setCountry(text);
    if (errors.country) setErrors({ ...errors, country: '' });
    
    // Auto-set timezone based on country
    const selectedCountry = countries.find(c => 
      c.name.toLowerCase() === text.toLowerCase()
    );
    if (selectedCountry) {
      setTimezone(selectedCountry.timezone);
    }
  };

  const handleCountrySelect = (selectedCountry: { name: string; timezone: string }) => {
    setCountry(selectedCountry.name);
    setTimezone(selectedCountry.timezone);
    setShowCountryPicker(false);
    setCountrySearch('');
    if (errors.country) setErrors({ ...errors, country: '' });
  };

  const filteredCountries = countries.filter(country =>
    country.name.toLowerCase().includes(countrySearch.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Personal Info</Text>
          <Text style={styles.subtitle}>Tell us a bit about yourself</Text>
        </View>

        <View style={styles.form}>
          {/* First Name Input */}
          <View style={styles.inputContainer}>
            <Ionicons name="person" size={20} color="#666" style={styles.inputIcon} />
            <TextInput
              style={[styles.textInput, errors.firstName && styles.inputError]}
              placeholder="First Name"
              placeholderTextColor="#999"
              value={firstName}
              onChangeText={(text) => {
                setFirstName(text);
                if (errors.firstName) setErrors({ ...errors, firstName: '' });
              }}
              autoCapitalize="words"
              autoCorrect={false}
            />
          </View>
          {errors.firstName && <Text style={styles.errorText}>{errors.firstName}</Text>}

          {/* Last Name Input */}
          <View style={styles.inputContainer}>
            <Ionicons name="person" size={20} color="#666" style={styles.inputIcon} />
            <TextInput
              style={styles.textInput}
              placeholder="Last Name (Optional)"
              placeholderTextColor="#999"
              value={lastName}
              onChangeText={setLastName}
              autoCapitalize="words"
              autoCorrect={false}
            />
          </View>

          {/* Birthday Picker */}
          <Pressable
            style={styles.datePickerContainer}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons name="calendar" size={20} color="#666" style={styles.inputIcon} />
            <Text style={[styles.textInput, !birthday && styles.placeholderText]}>
              {birthday ? formatDate(birthday) : 'Birthday (Optional)'}
            </Text>
            {birthday && (
              <Text style={styles.ageText}>
                ({getAge(birthday)} years old)
              </Text>
            )}
          </Pressable>

          {/* Country Picker */}
          <Pressable
            style={[styles.inputContainer, errors.country && styles.inputError]}
            onPress={() => setShowCountryPicker(true)}
          >
            <Ionicons name="globe" size={20} color="#666" style={styles.inputIcon} />
            <Text style={[styles.textInput, !country && styles.placeholderText]}>
              {country || 'Country'}
            </Text>
            <Ionicons name="chevron-down" size={20} color="#666" />
          </Pressable>
          {errors.country && <Text style={styles.errorText}>{errors.country}</Text>}

          {/* Timezone (auto-filled based on country) */}
          {country && (
            <View style={styles.inputContainer}>
              <Ionicons name="time" size={20} color="#666" style={styles.inputIcon} />
              <TextInput
                style={styles.textInput}
                placeholder="Timezone"
                placeholderTextColor="#999"
                value={timezone}
                onChangeText={setTimezone}
                editable={false}
              />
            </View>
          )}

          {/* Navigation Buttons */}
          <View style={styles.buttonContainer}>
            <Pressable style={styles.backButton} onPress={onBack}>
              <Ionicons name="arrow-back" size={20} color="#666" />
              <Text style={styles.backButtonText}>Back</Text>
            </Pressable>

            <Pressable style={styles.nextButton} onPress={handleNext}>
              <Text style={styles.nextButtonText}>Next</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {showDatePicker && (
        <Modal
          transparent={true}
          visible={showDatePicker}
          animationType="slide"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Birthday</Text>
                <Pressable onPress={() => setShowDatePicker(false)} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color="#666" />
                </Pressable>
              </View>
              <DateTimePicker
                value={birthday || new Date()}
                mode="date"
                display="default"
                onChange={handleDateChange}
                maximumDate={new Date()}
                minimumDate={new Date(1900, 0, 1)}
              />
            </View>
          </View>
        </Modal>
      )}

      {showCountryPicker && (
        <Modal
          transparent={true}
          visible={showCountryPicker}
          animationType="slide"
          onRequestClose={() => setShowCountryPicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Country</Text>
                <Pressable onPress={() => setShowCountryPicker(false)} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color="#666" />
                </Pressable>
              </View>
              <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search countries..."
                  placeholderTextColor="#999"
                  value={countrySearch}
                  onChangeText={setCountrySearch}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              <ScrollView style={styles.countryList} showsVerticalScrollIndicator={false}>
                {filteredCountries.map((countryOption, index) => (
                  <Pressable
                    key={countryOption.name}
                    style={[
                      styles.countryOption,
                      countryOption.name === country && styles.countryOptionSelected
                    ]}
                    onPress={() => handleCountrySelect(countryOption)}
                  >
                    <Text style={[
                      styles.countryOptionText,
                      countryOption.name === country && styles.countryOptionTextSelected
                    ]}>
                      {countryOption.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  form: {
    flex: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  datePickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  inputIcon: {
    marginRight: 12,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  placeholderText: {
    color: '#999',
  },
  ageText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  inputError: {
    borderColor: '#ff6b6b',
  },
  errorText: {
    color: '#ff6b6b',
    fontSize: 14,
    marginBottom: 16,
    marginLeft: 4,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    backgroundColor: '#fff',
  },
  backButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  nextButton: {
    backgroundColor: '#2196F3',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    shadowColor: '#2196F3',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 8,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
    alignItems: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 5,
  },
  countryList: {
    width: '100%',
    maxHeight: 300,
  },
  countryOption: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  countryOptionSelected: {
    backgroundColor: '#e0f2f7',
    borderRadius: 8,
  },
  countryOptionText: {
    fontSize: 16,
    color: '#333',
  },
  countryOptionTextSelected: {
    fontWeight: 'bold',
    color: '#2196F3',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
    width: '100%',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
});

export default SignupStep2; 