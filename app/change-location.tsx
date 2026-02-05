import React, { useState, useEffect } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Card, Text } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';
import { router } from 'expo-router';
import { ArrowLeft, MapPin, ChevronRight } from 'lucide-react-native';

type Location = {
  id: string;
  name: string;
  country: string;
};

export default function ChangeLocationScreen() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLocationId, setSelectedLocationId] = useState<string>('');
  const { userProfile, refreshUserProfile } = useAuth();
  const { theme } = useTheme();
  
  const styles = createStyles(theme);

  useEffect(() => {
    fetchLocations();
    if (userProfile?.location_id) {
      setSelectedLocationId(userProfile.location_id);
    }
  }, [userProfile]);

  const fetchLocations = async () => {
    try {
      const { data, error } = await supabase
        .from('locations')
        .select('*')
        .order('country, name');

      if (error) {
        console.error('Error fetching locations:', error);
        Alert.alert('Error', 'Failed to load locations');
      } else {
        setLocations(data || []);
      }
    } catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleLocationChange = async () => {
    if (!selectedLocationId || selectedLocationId === userProfile?.location_id) {
      router.back();
      return;
    }

    try {
      setLoading(true);
      
      const { error } = await supabase
        .from('user_profiles')
        .update({ location_id: selectedLocationId })
        .eq('id', userProfile?.id);

      if (error) {
        console.error('Error updating location:', error);
        Alert.alert('Error', 'Failed to update location');
      } else {
        await refreshUserProfile();
        Alert.alert(
          'Success',
          'Location updated successfully!',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      }
    } catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const selectedLocation = locations.find(loc => loc.id === selectedLocationId);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={16} color={theme.colors.text} />
          </TouchableOpacity>
          <Text variant="heading" style={styles.title}>
            Change Location
          </Text>
        </View>
        
        <Text color="secondary" style={styles.subtitle}>
          Select your rescue location
        </Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        {locations.map((location) => (
          <TouchableOpacity
            key={location.id}
            onPress={() => setSelectedLocationId(location.id)}
          >
            <Card style={[
              styles.locationCard,
              selectedLocationId === location.id && styles.selectedCard
            ]}>
              <View style={styles.locationContent}>
                <View style={styles.locationInfo}>
                  <View style={styles.locationIcon}>
                    <MapPin size={16} color="white" />
                  </View>
                  <View style={styles.locationText}>
                    <Text variant="subheading" style={styles.locationName}>
                      {location.name}
                    </Text>
                    <Text color="secondary" style={styles.locationCountry}>
                      {location.country}
                    </Text>
                  </View>
                </View>
                <View style={styles.locationActions}>
                  {selectedLocationId === location.id ? (
                    <View style={styles.selectedIndicator}>
                      <Text style={styles.selectedText}>✓</Text>
                    </View>
                  ) : (
                    <ChevronRight size={20} color={theme.colors.textSecondary} />
                  )}
                </View>
              </View>
            </Card>
          </TouchableOpacity>
        ))}

        <Button
          onPress={handleLocationChange}
          disabled={loading || !selectedLocationId || selectedLocationId === userProfile?.location_id}
          style={styles.saveButton}
        >
          {loading ? 'Updating...' : 'Save Changes'}
        </Button>
      </ScrollView>
    </View>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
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
  locationCard: {
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedCard: {
    borderColor: theme.colors.primary,
    backgroundColor: `${theme.colors.primary}08`,
  },
  locationContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 0,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  locationIcon: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.medium,
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  locationText: {
    flex: 1,
  },
  locationName: {
    marginBottom: 2,
    fontWeight: '600',
  },
  locationCountry: {
    fontSize: 14,
  },
  locationActions: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedIndicator: {
    backgroundColor: theme.colors.primary,
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  saveButton: {
    marginTop: 32,
    marginBottom: 16,
  },
});