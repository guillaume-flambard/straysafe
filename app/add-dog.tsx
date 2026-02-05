import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { ArrowLeft, Calendar, Camera, MapPin, Plus, Tag, User } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { 
  Alert, 
  Image, 
  Keyboard, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView, 
  StyleSheet, 
  Switch, 
  TouchableOpacity, 
  View 
} from 'react-native';
import { Button, Card, Input, Text } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useLoading } from '../contexts/LoadingContext';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';

export default function AddDogScreen() {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'unknown'>('unknown');
  const [status, setStatus] = useState<'fostered' | 'available' | 'adopted' | 'injured' | 'missing' | 'hidden' | 'deceased'>('available');
  const [birthDate, setBirthDate] = useState('');
  const [sterilized, setSterilized] = useState(false);
  const [locationText, setLocationText] = useState('');
  const [rescueDate, setRescueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [showBirthDatePicker, setShowBirthDatePicker] = useState(false);
  const [showRescueDatePicker, setShowRescueDatePicker] = useState(false);
  const [birthDateObj, setBirthDateObj] = useState<Date | null>(null);
  const [rescueDateObj, setRescueDateObj] = useState<Date | null>(null);
  
  const { userProfile } = useAuth();
  const { setLoading: setGlobalLoading } = useLoading();
  const { theme, colorScheme } = useTheme();
  const isDark = colorScheme === 'dark';
  
  const styles = createStyles(theme, isDark);

  useEffect(() => {
    const keyboardShowListener = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
    });
    const keyboardHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false);
    });

    return () => {
      keyboardShowListener?.remove();
      keyboardHideListener?.remove();
    };
  }, []);

  const predefinedTags = [
    'urgent', 'puppy', 'senior', 'shy', 'friendly', 'medical', 'special',
    'aggressive', 'calm', 'playful', 'trained', 'needs_attention'
  ];

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera roll permissions to add photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera permissions to take photos');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const showImagePicker = () => {
    Alert.alert(
      'Select Photo',
      'Choose how to add a photo for this dog',
      [
        { text: 'Camera', onPress: takePhoto },
        { text: 'Photo Library', onPress: pickImage },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const addTag = (tag: string) => {
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleBirthDateChange = (event: any, selectedDate?: Date) => {
    setShowBirthDatePicker(false);
    if (selectedDate) {
      setBirthDateObj(selectedDate);
      setBirthDate(selectedDate.toISOString().split('T')[0]);
    }
  };

  const handleRescueDateChange = (event: any, selectedDate?: Date) => {
    setShowRescueDatePicker(false);
    if (selectedDate) {
      setRescueDateObj(selectedDate);
      setRescueDate(selectedDate.toISOString().split('T')[0]);
    }
  };

  const uploadPhoto = async (uri: string): Promise<string | null> => {
    try {
      const filename = `dog_${Date.now()}.jpg`;
      
      const file = {
        uri,
        type: 'image/jpeg',
        name: filename,
      };

      const { data, error } = await supabase.storage
        .from('dogs-photos')
        .upload(filename, file as any, {
          contentType: 'image/jpeg',
          upsert: false
        });

      if (error) {
        console.error('Upload error:', error);
        Alert.alert('Photo Upload Warning', 'The dog was added but the photo could not be uploaded. You can add a photo later.');
        return null;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('dogs-photos')
        .getPublicUrl(filename);

      return publicUrl;
    } catch (error) {
      console.error('Error uploading photo:', error);
      Alert.alert('Photo Upload Warning', 'The dog was added but the photo could not be uploaded. You can add a photo later.');
      return null;
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a name for the dog');
      return;
    }

    if (!userProfile?.location_id) {
      Alert.alert('Error', 'Could not determine your location');
      return;
    }

    setLoading(true);
    setGlobalLoading(true, 'Adding dog...');

    try {
      let photoUrl: string | null = null;
      
      if (photoUri) {
        photoUrl = await uploadPhoto(photoUri);
      }

      const dogData = {
        name: name.trim(),
        gender,
        status,
        birth_date: birthDate || null,
        sterilized,
        location_id: userProfile.location_id,
        location_text: locationText.trim() || null,
        rescue_date: rescueDate || null,
        rescuer_id: userProfile.id,
        notes: notes.trim() || null,
        tags,
        photo_url: photoUrl,
      };

      const { error } = await supabase
        .from('dogs')
        .insert([dogData]);

      if (error) {
        console.error('Error adding dog:', error);
        Alert.alert('Error', `Failed to add dog: ${error.message}`);
      } else {
        Alert.alert(
          'Success!', 
          `${name} has been added successfully!`,
          [
            { text: 'OK', onPress: () => router.back() }
          ]
        );
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      Alert.alert('Error', 'An unexpected error occurred');
    }

    setLoading(false);
    setGlobalLoading(false);
  };

  const getTagColor = (tag: string) => {
    switch (tag.toLowerCase()) {
      case 'urgent': return { bg: '#fef2f2', text: '#dc2626', border: '#fca5a5' };
      case 'puppy': return { bg: '#f0f9ff', text: '#0369a1', border: '#7dd3fc' };
      case 'senior': return { bg: '#fefce8', text: '#ca8a04', border: '#fde047' };
      case 'shy': return { bg: '#f3f4f6', text: '#6b7280', border: '#d1d5db' };
      case 'friendly': return { bg: '#f0fdf4', text: '#16a34a', border: '#86efac' };
      case 'medical': return { bg: '#fef2f2', text: '#dc2626', border: '#fca5a5' };
      case 'special': return { bg: '#faf5ff', text: '#9333ea', border: '#d8b4fe' };
      default: return { bg: '#f3f4f6', text: '#6b7280', border: '#d1d5db' };
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={16} color={theme.colors.text} />
          </TouchableOpacity>
          <Text variant="heading" style={styles.title}>
            Add New Dog
          </Text>
        </View>
        
        <Text color="secondary" style={styles.subtitle}>
          Register a new rescue dog in the system
        </Text>
      </View>
      
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Photo Section */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={[styles.iconContainer, { backgroundColor: '#8b5cf6' }]}>
              <Camera size={16} color="white" />
            </View>
            <Text variant="subheading">Photo</Text>
          </View>
          
          <View style={styles.photoSection}>
            {photoUri ? (
              <View style={styles.photoContainer}>
                <Image source={{ uri: photoUri }} style={styles.photo} />
              </View>
            ) : (
              <View style={styles.emptyPhotoContainer}>
                <Camera size={32} color={theme.colors.textSecondary} />
                <Text color="secondary" style={styles.emptyPhotoText}>
                  No photo
                </Text>
              </View>
            )}
            
            <Button
              variant="outline"
              onPress={showImagePicker}
              style={styles.photoButton}
            >
              {photoUri ? 'Change Photo' : 'Add Photo'}
            </Button>
          </View>
        </Card>

        {/* Basic Information */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={[styles.iconContainer, { backgroundColor: '#3b82f6' }]}>
              <User size={16} color="white" />
            </View>
            <Text variant="subheading">Basic Information</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Name *</Text>
            <Input
              placeholder="Enter dog's name"
              value={name}
              onChangeText={setName}
              style={styles.input}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Gender</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={gender}
                onValueChange={(value) => setGender(value)}
                style={[styles.picker, { color: theme.colors.text }]}
              >
                <Picker.Item label="Unknown" value="unknown" color={theme.colors.text} />
                <Picker.Item label="Male" value="male" color={theme.colors.text} />
                <Picker.Item label="Female" value="female" color={theme.colors.text} />
              </Picker>
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Status</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={status}
                onValueChange={(value) => setStatus(value)}
                style={[styles.picker, { color: theme.colors.text }]}
              >
                <Picker.Item label="Available" value="available" color={theme.colors.text} />
                <Picker.Item label="Fostered" value="fostered" color={theme.colors.text} />
                <Picker.Item label="Adopted" value="adopted" color={theme.colors.text} />
                <Picker.Item label="Injured" value="injured" color={theme.colors.text} />
                <Picker.Item label="Missing" value="missing" color={theme.colors.text} />
                <Picker.Item label="Hidden" value="hidden" color={theme.colors.text} />
                <Picker.Item label="Deceased" value="deceased" color={theme.colors.text} />
              </Picker>
            </View>
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.label}>Sterilized</Text>
            <Switch
              value={sterilized}
              onValueChange={setSterilized}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              thumbColor={sterilized ? theme.colors.primaryText : theme.colors.card}
            />
          </View>
        </Card>

        {/* Dates */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={[styles.iconContainer, { backgroundColor: '#10b981' }]}>
              <Calendar size={16} color="white" />
            </View>
            <Text variant="subheading">Important Dates</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Birth Date (optional)</Text>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => {
                if (!birthDateObj) {
                  setBirthDateObj(new Date());
                }
                setShowBirthDatePicker(true);
              }}
            >
              <Calendar size={16} color={theme.colors.text} />
              <Text style={styles.dateButtonText}>
                {birthDate || 'Select birth date'}
              </Text>
            </TouchableOpacity>
            {showBirthDatePicker && birthDateObj && (
              <DateTimePicker
                value={birthDateObj}
                mode="date"
                display="default"
                onChange={handleBirthDateChange}
                themeVariant={isDark ? "dark" : "light"}
              />
            )}
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Rescue Date</Text>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => {
                if (!rescueDateObj) {
                  setRescueDateObj(new Date());
                }
                setShowRescueDatePicker(true);
              }}
            >
              <Calendar size={16} color={theme.colors.text} />
              <Text style={styles.dateButtonText}>
                {rescueDate || 'Select rescue date'}
              </Text>
            </TouchableOpacity>
            {showRescueDatePicker && rescueDateObj && (
              <DateTimePicker
                value={rescueDateObj}
                mode="date"
                display="default"
                onChange={handleRescueDateChange}
                themeVariant={isDark ? "dark" : "light"}
              />
            )}
          </View>
        </Card>

        {/* Location */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={[styles.iconContainer, { backgroundColor: '#f59e0b' }]}>
              <MapPin size={16} color="white" />
            </View>
            <Text variant="subheading">Location</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Specific Location (optional)</Text>
            <Input
              placeholder="e.g., Beach Road, Thong Sala"
              value={locationText}
              onChangeText={setLocationText}
              style={styles.input}
            />
          </View>
        </Card>

        {/* Tags */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={[styles.iconContainer, { backgroundColor: '#ef4444' }]}>
              <Tag size={16} color="white" />
            </View>
            <Text variant="subheading">Tags</Text>
          </View>

          {/* Current Tags */}
          {tags.length > 0 && (
            <View style={styles.tagsContainer}>
              {tags.map((tag, index) => {
                const tagColors = getTagColor(tag);
                return (
                  <View
                    key={index}
                    style={[
                      styles.tag,
                      {
                        backgroundColor: tagColors.bg,
                        borderColor: tagColors.border,
                      }
                    ]}
                  >
                    <Text style={[styles.tagText, { color: tagColors.text }]}>
                      {tag}
                    </Text>
                    <TouchableOpacity
                      onPress={() => removeTag(tag)}
                      style={styles.tagRemove}
                    >
                      <Text style={[styles.tagRemoveText, { color: tagColors.text }]}>
                        ×
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          )}

          {/* Predefined Tags */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Quick Tags</Text>
            <View style={styles.tagsContainer}>
              {predefinedTags.map((tag) => (
                <TouchableOpacity
                  key={tag}
                  style={[
                    styles.quickTag,
                    {
                      backgroundColor: tags.includes(tag) ? theme.colors.primary : 'transparent',
                      borderColor: theme.colors.primary,
                    }
                  ]}
                  onPress={() => tags.includes(tag) ? removeTag(tag) : addTag(tag)}
                >
                  <Text style={[
                    styles.quickTagText,
                    { color: tags.includes(tag) ? theme.colors.primaryText : theme.colors.primary }
                  ]}>
                    {tag}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Custom Tag Input */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Add Custom Tag</Text>
            <View style={styles.customTagContainer}>
              <Input
                placeholder="Enter tag name"
                value={newTag}
                onChangeText={setNewTag}
                style={[styles.input, styles.customTagInput]}
              />
              <TouchableOpacity
                style={styles.addTagButton}
                onPress={() => addTag(newTag)}
              >
                <Plus size={16} color={theme.colors.primaryText} />
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        {/* Notes */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={[styles.iconContainer, { backgroundColor: '#6b7280' }]}>
              <Text style={styles.iconEmoji}>📝</Text>
            </View>
            <Text variant="subheading">Notes</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Additional Information (optional)</Text>
            <Input
              placeholder="Any additional information about the dog..."
              value={notes}
              onChangeText={setNotes}
              style={[styles.input, styles.notesInput]}
              multiline
              numberOfLines={4}
            />
          </View>
        </Card>

        {/* Submit Button */}
        <Button
          onPress={handleSubmit}
          disabled={loading}
          style={styles.submitButton}
        >
          {loading ? 'Adding Dog...' : 'Add Dog'}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (theme: any, isDark: boolean) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    paddingTop: 48,
    backgroundColor: theme.colors.card,
    borderBottomLeftRadius: theme.borderRadius.large,
    borderBottomRightRadius: theme.borderRadius.large,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  backButton: {
    padding: 8,
    borderRadius: theme.borderRadius.medium,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  title: {
    flex: 1,
  },
  subtitle: {
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  section: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  iconContainer: {
    borderRadius: theme.borderRadius.medium,
    padding: 8,
  },
  iconEmoji: {
    fontSize: 12,
    color: 'white',
  },
  photoSection: {
    alignItems: 'center',
    gap: 12,
  },
  photoContainer: {
    width: 120,
    height: 120,
    borderRadius: theme.borderRadius.large,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  emptyPhotoContainer: {
    width: 120,
    height: 120,
    borderRadius: theme.borderRadius.large,
    backgroundColor: theme.colors.card,
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyPhotoText: {
    textAlign: 'center',
    marginTop: 4,
  },
  photoButton: {
    paddingHorizontal: 24,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 8,
    fontWeight: '600',
    color: theme.colors.text,
  },
  input: {
    marginBottom: 0,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.medium,
    backgroundColor: theme.colors.inputBackground,
  },
  picker: {
    marginHorizontal: 8,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.inputBackground,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.medium,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  dateButtonText: {
    color: theme.colors.text,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  tag: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tagRemove: {
    padding: 0,
    minHeight: 16,
    minWidth: 16,
  },
  tagRemoveText: {
    fontWeight: 'bold',
  },
  quickTag: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginBottom: 8,
  },
  quickTagText: {
    fontWeight: '600',
  },
  customTagContainer: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  customTagInput: {
    flex: 1,
  },
  addTagButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.medium,
    padding: 12,
  },
  notesInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  submitButton: {
    marginTop: 16,
    marginBottom: 16,
  },
});