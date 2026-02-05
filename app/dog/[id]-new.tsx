import { useLocalSearchParams, router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { 
  ActivityIndicator, 
  Alert, 
  Image, 
  ScrollView, 
  StyleSheet, 
  TouchableOpacity, 
  View 
} from 'react-native';
import { ArrowLeft, Calendar, Edit3, MapPin, Plus, User } from 'lucide-react-native';
import { Button, Card, Text } from '../../components/ui';
import TimelineEventModal from '../../components/TimelineEventModal';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { Database } from '../../lib/database.types';
import { supabase } from '../../lib/supabase';

type Dog = Database['public']['Tables']['dogs']['Row'];
type Event = Database['public']['Tables']['events']['Row'];

export default function DogProfileScreen() {
  const { id } = useLocalSearchParams();
  const [dog, setDog] = useState<Dog | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const { userProfile } = useAuth();
  const { theme } = useTheme();
  
  const styles = createStyles(theme);

  useEffect(() => {
    if (id) {
      fetchDog();
      fetchEvents();
    }
  }, [id]);

  const fetchDog = async () => {
    try {
      const { data, error } = await supabase
        .from('dogs')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        console.error('Error fetching dog:', error);
        Alert.alert('Error', 'Failed to load dog profile');
      } else {
        setDog(data);
      }
    } catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'An unexpected error occurred');
    }
  };

  const fetchEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('dog_id', id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching events:', error);
      } else {
        setEvents(data || []);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return '#10b981';
      case 'fostered': return '#3b82f6';
      case 'adopted': return '#8b5cf6';
      case 'injured': return '#ef4444';
      case 'missing': return '#f59e0b';
      case 'hidden': return '#6b7280';
      case 'deceased': return '#374151';
      default: return '#6b7280';
    }
  };

  const getGenderIcon = (gender: string) => {
    switch (gender) {
      case 'male': return '♂️';
      case 'female': return '♀️';
      default: return '❓';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getDogImageUrl = (dogId: string) => {
    const dogImages = [
      'https://images.unsplash.com/photo-1552053831-71594a27632d?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1518717758536-85ae29035b6d?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1561037404-61cd46aa615b?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=400&h=400&fit=crop&crop=face',
    ];
    
    let hash = 0;
    for (let i = 0; i < dogId.length; i++) {
      const char = dogId.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    const index = Math.abs(hash) % dogImages.length;
    return dogImages[index];
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading dog profile...</Text>
      </View>
    );
  }

  if (!dog) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Dog not found</Text>
        <Button onPress={() => router.back()}>
          Go Back
        </Button>
      </View>
    );
  }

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
            {dog.name}
          </Text>
          <TouchableOpacity style={styles.editButton}>
            <Edit3 size={16} color={theme.colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Dog Photo and Basic Info */}
        <Card style={styles.profileCard}>
          <View style={styles.profileHeader}>
            <View style={styles.photoContainer}>
              <Image 
                source={{ uri: dog.photo_url || getDogImageUrl(dog.id) }}
                style={styles.dogPhoto}
              />
              <View style={[
                styles.statusBadge,
                { backgroundColor: getStatusColor(dog.status) }
              ]}>
                <Text style={styles.statusText}>
                  {dog.status.toUpperCase()}
                </Text>
              </View>
            </View>
            
            <View style={styles.basicInfo}>
              <Text variant="heading" style={styles.dogName}>
                {dog.name}
              </Text>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  {getGenderIcon(dog.gender)} {dog.gender}
                </Text>
                {dog.birth_date && (
                  <Text style={styles.infoLabel}>
                    • {new Date().getFullYear() - new Date(dog.birth_date).getFullYear()}y
                  </Text>
                )}
                {dog.sterilized && (
                  <Text style={styles.infoLabel}>
                    • ✅ Sterilized
                  </Text>
                )}
              </View>

              {dog.location_text && (
                <View style={styles.locationInfo}>
                  <MapPin size={12} color={theme.colors.textSecondary} />
                  <Text color="secondary" style={styles.locationText}>
                    {dog.location_text}
                  </Text>
                </View>
              )}

              {dog.tags && dog.tags.length > 0 && (
                <View style={styles.tagsContainer}>
                  {dog.tags.slice(0, 4).map((tag, index) => (
                    <View key={index} style={styles.tag}>
                      <Text style={styles.tagText}>{tag}</Text>
                    </View>
                  ))}
                  {dog.tags.length > 4 && (
                    <View style={styles.tag}>
                      <Text style={styles.tagText}>+{dog.tags.length - 4}</Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          </View>

          {dog.notes && (
            <View style={styles.notesSection}>
              <Text variant="subheading" style={styles.notesTitle}>
                Notes
              </Text>
              <Text color="secondary" style={styles.notesText}>
                {dog.notes}
              </Text>
            </View>
          )}
        </Card>

        {/* Important Dates */}
        <Card style={styles.datesCard}>
          <Text variant="subheading" style={styles.sectionTitle}>
            📅 Important Dates
          </Text>
          
          <View style={styles.datesList}>
            {dog.rescue_date && (
              <View style={styles.dateItem}>
                <Text style={styles.dateLabel}>Rescue Date</Text>
                <Text color="secondary">{formatDate(dog.rescue_date)}</Text>
              </View>
            )}
            {dog.birth_date && (
              <View style={styles.dateItem}>
                <Text style={styles.dateLabel}>Birth Date</Text>
                <Text color="secondary">{formatDate(dog.birth_date)}</Text>
              </View>
            )}
            <View style={styles.dateItem}>
              <Text style={styles.dateLabel}>Added to System</Text>
              <Text color="secondary">{formatDate(dog.created_at)}</Text>
            </View>
          </View>
        </Card>

        {/* Timeline Events */}
        <Card style={styles.eventsCard}>
          <View style={styles.eventsHeader}>
            <Text variant="subheading" style={styles.sectionTitle}>
              📝 Timeline
            </Text>
            <Button
              size="small"
              onPress={() => setEventModalOpen(true)}
              style={styles.addEventButton}
            >
              <View style={styles.addEventContent}>
                <Plus size={12} color="white" />
                <Text style={styles.addEventText}>Add Event</Text>
              </View>
            </Button>
          </View>

          {events.length > 0 ? (
            <View style={styles.eventsList}>
              {events.map((event, index) => (
                <View key={event.id} style={styles.eventItem}>
                  <View style={styles.eventHeader}>
                    <Text style={styles.eventType}>{event.type}</Text>
                    <Text color="secondary" style={styles.eventDate}>
                      {formatDate(event.created_at)}
                    </Text>
                  </View>
                  <Text color="secondary" style={styles.eventDescription}>
                    {event.description}
                  </Text>
                  {index < events.length - 1 && <View style={styles.eventDivider} />}
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.noEvents}>
              <Text color="secondary" style={styles.noEventsText}>
                No events recorded yet
              </Text>
            </View>
          )}
        </Card>
      </ScrollView>

      {/* Add Event Modal */}
      <TimelineEventModal
        visible={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        dogId={id as string}
        onEventAdded={() => {
          fetchEvents();
          setEventModalOpen(false);
        }}
      />
    </View>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: theme.colors.text,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    gap: 16,
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: theme.colors.text,
    textAlign: 'center',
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
    justifyContent: 'space-between',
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
    textAlign: 'center',
    marginHorizontal: 16,
  },
  editButton: {
    padding: 8,
    borderRadius: theme.borderRadius.medium,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  profileCard: {
    marginBottom: 16,
  },
  profileHeader: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  photoContainer: {
    position: 'relative',
  },
  dogPhoto: {
    width: 120,
    height: 120,
    borderRadius: theme.borderRadius.large,
  },
  statusBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  basicInfo: {
    flex: 1,
    gap: 8,
  },
  dogName: {
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: theme.colors.text,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 12,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  tag: {
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.border,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  tagText: {
    fontSize: 10,
    color: theme.colors.text,
    fontWeight: '600',
  },
  notesSection: {
    gap: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  notesTitle: {
    fontWeight: '600',
  },
  notesText: {
    lineHeight: 20,
  },
  datesCard: {
    marginBottom: 16,
  },
  sectionTitle: {
    marginBottom: 16,
    fontWeight: '600',
  },
  datesList: {
    gap: 12,
  },
  dateItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateLabel: {
    fontWeight: '500',
    color: theme.colors.text,
  },
  eventsCard: {
    marginBottom: 16,
  },
  eventsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  addEventButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  addEventContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addEventText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  eventsList: {
    gap: 16,
  },
  eventItem: {
    gap: 8,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eventType: {
    fontWeight: '600',
    color: theme.colors.text,
  },
  eventDate: {
    fontSize: 12,
  },
  eventDescription: {
    lineHeight: 18,
  },
  eventDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginTop: 8,
  },
  noEvents: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  noEventsText: {
    fontStyle: 'italic',
  },
});