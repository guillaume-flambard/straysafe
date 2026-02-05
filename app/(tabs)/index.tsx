import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { AlertTriangle, Filter, Grid, List, Plus, Search } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { DogGridSkeleton, DogListSkeleton } from '../../components/Skeletons';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';

type Dog = {
  id: string;
  name: string;
  gender: 'male' | 'female' | 'unknown';
  status: 'fostered' | 'available' | 'adopted' | 'injured' | 'missing' | 'hidden' | 'deceased';
  birth_date: string | null;
  sterilized: boolean;
  location_id: string;
  location_text: string | null;
  rescue_date: string | null;
  photo_url: string | null;
  notes: string | null;
  tags: string[];
  created_at: string;
};

export default function DogsScreen() {
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [filteredDogs, setFilteredDogs] = useState<Dog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedZone, setSelectedZone] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [genderFilter, setGenderFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const { userProfile } = useAuth();

  useEffect(() => {
    loadSelectedZone();
  }, []);

  // Refresh dogs when screen comes into focus (e.g., after adding a new dog)
  useFocusEffect(
    useCallback(() => {
      if (userProfile) {
        fetchDogs();
      }
    }, [userProfile])
  );

  useEffect(() => {
    applyFilters();
  }, [dogs, searchQuery, statusFilter, genderFilter]);

  const loadSelectedZone = async () => {
    try {
      const zone = await AsyncStorage.getItem('selected_rescue_zone');
      if (zone) {
        setSelectedZone(zone);
      }
    } catch (error) {
      console.error('Error loading selected zone:', error);
    }
  };

  const applyFilters = () => {
    let filtered = dogs;

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(dog => 
        dog.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        dog.location_text?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(dog => dog.status === statusFilter);
    }

    // Gender filter
    if (genderFilter !== 'all') {
      filtered = filtered.filter(dog => dog.gender === genderFilter);
    }

    setFilteredDogs(filtered);
  };

  const getZoneDisplayName = (zoneId: string) => {
    const zoneMap: Record<string, string> = {
      'koh-phangan': 'Koh Phangan 🇹🇭',
      'chiang-mai': 'Chiang Mai 🇹🇭',
      'bali': 'Bali 🇮🇩',
      'athens': 'Athens 🇬🇷'
    };
    return zoneMap[zoneId] || zoneId;
  };

  const fetchDogs = async () => {
    if (!userProfile) return;

    setLoading(true);
    
    let query = supabase
      .from('dogs')
      .select('*')
      .eq('location_id', userProfile.location_id);

    // Apply role-based filtering
    switch (userProfile.role) {
      case 'viewer':
        // Viewers can only see available dogs (not hidden, sensitive, or deceased)
        query = query.in('status', ['available', 'fostered', 'adopted']);
        break;
        
      case 'volunteer':
        // Volunteers can ONLY see dogs they're assigned to (rescuer or foster)
        query = query.or(`rescuer_id.eq.${userProfile.id},foster_id.eq.${userProfile.id}`);
        break;
        
      case 'vet':
        // Vets can see dogs assigned to them OR dogs needing medical attention
        query = query.or(`vet_id.eq.${userProfile.id},status.eq.injured`);
        break;
        
      case 'admin':
        // Admins can see all dogs (no additional filtering)
        break;
    }

    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching dogs:', error);
    } else {
      console.log('Fetched dogs:', data?.length || 0, 'dogs for role:', userProfile.role);
      setDogs(data || []);
    }
    setLoading(false);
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

  const getTagIcon = (tag: string) => {
    switch (tag.toLowerCase()) {
      case 'urgent': return '🚨';
      case 'puppy': return '🐶';
      case 'senior': return '👴';
      case 'shy': return '😟';
      case 'friendly': return '😊';
      case 'medical': return '🏥';
      case 'special': return '⭐';
      default: return '';
    }
  };

  const getTagColor = (tag: string) => {
    switch (tag.toLowerCase()) {
      case 'urgent': return { bg: '#fecaca', text: '#dc2626' };
      case 'puppy': return { bg: '#dbeafe', text: '#2563eb' };
      case 'senior': return { bg: '#fef3c7', text: '#d97706' };
      case 'shy': return { bg: '#f3f4f6', text: '#6b7280' };
      case 'friendly': return { bg: '#d1fae5', text: '#059669' };
      case 'medical': return { bg: '#fecaca', text: '#dc2626' };
      case 'special': return { bg: '#e9d5ff', text: '#7c3aed' };
      default: return { bg: '#f3f4f6', text: '#6b7280' };
    }
  };

  const getDogImageUrl = (dogId: string, size: number = 200) => {
    // Use a consistent seed based on dog ID for consistent images
    const dogImages = [
      'https://images.unsplash.com/photo-1552053831-71594a27632d?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1518717758536-85ae29035b6d?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1561037404-61cd46aa615b?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1558788353-f76d92427f16?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1552053831-71594a27632d?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1537151625747-768eb6cf92b2?w=400&h=400&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1517849845537-4d257902454a?w=400&h=400&fit=crop&crop=face'
    ];
    
    // Use hash of dogId to get consistent image for same dog
    let hash = 0;
    for (let i = 0; i < dogId.length; i++) {
      const char = dogId.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    const index = Math.abs(hash) % dogImages.length;
    return dogImages[index];
  };

  const renderDogCard = (item: Dog) => {
    const isGridMode = viewMode === 'grid';
    
    // Choose image source - prioritize uploaded photo
    const imageSource = item.photo_url ? { uri: item.photo_url } : { uri: getDogImageUrl(item.id) };
    
    if (isGridMode) {
      // Grid layout (vertical)
      return (
        <TouchableOpacity
          key={item.id}
          style={[styles.card, styles.gridCard]}
          onPress={() => router.push(`/dog/${item.id}` as any)}
        >
          {/* Photo */}
          <View style={styles.photoContainer}>
            <Image 
              source={imageSource}
              style={styles.gridImage}
              onError={(error) => {
                console.log(`Failed to load image for ${item.name}:`, item.photo_url, error.nativeEvent.error);
              }}
            />
            
            {/* Status badge */}
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
              <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
            </View>

            {/* Urgent/Priority indicators */}
            {item.tags.includes('urgent') && (
              <View style={[styles.urgentBadge, { backgroundColor: '#ef4444' }]}>
                <AlertTriangle size={12} color="white" />
                <Text style={styles.urgentText}>URGENT</Text>
              </View>
            )}
          </View>

          {/* Info */}
          <View style={styles.infoContainer}>
            <Text style={styles.dogName} numberOfLines={1}>{item.name}</Text>
            
            <View style={styles.dogDetails}>
              <Text style={styles.dogDetailText}>
                {item.gender === 'male' ? '♂️' : '♀️'} {item.gender}
              </Text>
              {item.birth_date && (
                <Text style={styles.dogDetailText}>
                  • {new Date().getFullYear() - new Date(item.birth_date).getFullYear()}y
                </Text>
              )}
            </View>

            {/* Tags */}
            {item.tags && item.tags.length > 0 && (
              <View style={styles.tagsContainer}>
                {item.tags.slice(0, 3).map((tag, index) => {
                  const tagColors = getTagColor(tag);
                  return (
                    <View
                      key={index}
                      style={[styles.tag, { backgroundColor: tagColors.bg }]}
                    >
                      <Text style={[styles.tagText, { color: tagColors.text }]}>
                        {getTagIcon(tag)} {tag}
                      </Text>
                    </View>
                  );
                })}
                {item.tags.length > 3 && (
                  <View style={[styles.tag, { backgroundColor: '#f3f4f6' }]}>
                    <Text style={[styles.tagText, { color: '#6b7280' }]}>
                      +{item.tags.length - 3}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        </TouchableOpacity>
      );
    } else {
      // List layout (horizontal)
      return (
        <TouchableOpacity
          key={item.id}
          style={[styles.card, styles.listCard]}
          onPress={() => router.push(`/dog/${item.id}` as any)}
        >
          {/* Photo */}
          <View style={styles.photoContainer}>
            <Image 
              source={imageSource}
              style={styles.listImage}
            />
            
            {/* Priority indicator */}
            {item.tags.includes('urgent') && (
              <View style={[styles.priorityIndicator, { backgroundColor: '#ef4444' }]}>
                <AlertTriangle size={12} color="white" />
              </View>
            )}
          </View>
          
          {/* Main content */}
          <View style={styles.listContent}>
            <View style={styles.listHeader}>
              <Text style={styles.listDogName} numberOfLines={1}>{item.name}</Text>
              <View style={[styles.listStatusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                <Text style={styles.listStatusText}>{item.status}</Text>
              </View>
            </View>
            
            <View style={styles.listDetails}>
              <Text style={styles.listDetailText}>
                {item.gender === 'male' ? '♂️' : '♀️'} {item.gender}
              </Text>
              {item.birth_date && (
                <Text style={styles.listDetailText}>
                  • {new Date().getFullYear() - new Date(item.birth_date).getFullYear()}y
                </Text>
              )}
              {item.sterilized && (
                <Text style={[styles.listDetailText, { color: '#059669' }]}>• ✅ Sterilized</Text>
              )}
            </View>

            {/* Tags */}
            {item.tags && item.tags.length > 0 && (
              <View style={styles.listTagsContainer}>
                {item.tags.slice(0, 4).map((tag, index) => {
                  const tagColors = getTagColor(tag);
                  return (
                    <View
                      key={index}
                      style={[styles.listTag, { backgroundColor: tagColors.bg }]}
                    >
                      <Text style={[styles.listTagText, { color: tagColors.text }]}>
                        {getTagIcon(tag)} {tag}
                      </Text>
                    </View>
                  );
                })}
                {item.tags.length > 4 && (
                  <View style={[styles.listTag, { backgroundColor: '#f3f4f6' }]}>
                    <Text style={[styles.listTagText, { color: '#6b7280' }]}>
                      +{item.tags.length - 4}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Location */}
            {item.location_text && (
              <Text style={styles.locationText}>📍 {item.location_text}</Text>
            )}
          </View>
        </TouchableOpacity>
      );
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            Dogs in {selectedZone ? getZoneDisplayName(selectedZone) : 'Unknown Location'}
          </Text>
          <Text style={styles.headerSubtitle}>Loading dogs...</Text>
        </View>
        
        {/* Skeleton based on view mode */}
        {viewMode === 'grid' ? <DogGridSkeleton /> : <DogListSkeleton />}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          Dogs in {selectedZone ? getZoneDisplayName(selectedZone) : 'Unknown Location'}
        </Text>
        <Text style={styles.headerSubtitle}>
          {filteredDogs.length} {filteredDogs.length === 1 ? 'dog' : 'dogs'} found
        </Text>
        
        {/* Controls Row */}
        <View style={styles.controlsRow}>
          {/* View toggle */}
          <View style={styles.viewToggle}>
            <TouchableOpacity
              style={[styles.toggleButton, viewMode === 'list' && styles.toggleButtonActive]}
              onPress={() => setViewMode('list')}
            >
              <List size={20} color={viewMode === 'list' ? 'white' : '#6b7280'} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleButton, viewMode === 'grid' && styles.toggleButtonActive]}
              onPress={() => setViewMode('grid')}
            >
              <Grid size={20} color={viewMode === 'grid' ? 'white' : '#6b7280'} />
            </TouchableOpacity>
          </View>
          
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => router.push('/add-dog')}
          >
            <Plus size={20} color="white" />
            <Text style={styles.addButtonText}>Add Dog</Text>
          </TouchableOpacity>
        </View>

        {/* Search and Filter */}
        <View style={styles.searchFilterRow}>
          <View style={styles.searchContainer}>
            <Search size={16} color="#6b7280" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search dogs..."
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setFilterOpen(true)}
          >
            <Filter size={20} color="#6b7280" />
          </TouchableOpacity>
        </View>
      </View>
      
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredDogs.length > 0 ? (
          viewMode === 'grid' ? (
            <View style={styles.gridContainer}>
              {filteredDogs.map(renderDogCard)}
            </View>
          ) : (
            <View style={styles.listContainer}>
              {filteredDogs.map(renderDogCard)}
            </View>
          )
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>
              {dogs.length === 0 ? '🐕 No dogs found' : '🔍 No dogs match your filters'}
            </Text>
            <Text style={styles.emptyStateSubtitle}>
              {dogs.length === 0 ? 'Add your first dog to get started with rescue operations' : 'Try adjusting your search terms or filters'}
            </Text>
            {dogs.length > 0 && (
              <TouchableOpacity
                style={styles.clearButton}
                onPress={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setGenderFilter('all');
                }}
              >
                <Text style={styles.clearButtonText}>Clear Filters</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>

      {/* Filter Modal */}
      <Modal
        visible={filterOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setFilterOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Filter Dogs</Text>
            
            {/* Status Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Status</Text>
              <View style={styles.filterButtons}>
                {['all', 'available', 'fostered', 'adopted', 'injured', 'missing'].map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.modalFilterButton,
                      statusFilter === status && styles.modalFilterButtonActive
                    ]}
                    onPress={() => setStatusFilter(status)}
                  >
                    <Text style={[
                      styles.modalFilterButtonText,
                      statusFilter === status && styles.modalFilterButtonTextActive
                    ]}>
                      {status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Gender Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Gender</Text>
              <View style={styles.filterButtons}>
                {['all', 'male', 'female'].map((gender) => (
                  <TouchableOpacity
                    key={gender}
                    style={[
                      styles.modalFilterButton,
                      genderFilter === gender && styles.modalFilterButtonActive
                    ]}
                    onPress={() => setGenderFilter(gender)}
                  >
                    <Text style={[
                      styles.modalFilterButtonText,
                      genderFilter === gender && styles.modalFilterButtonTextActive
                    ]}>
                      {gender === 'all' ? 'All' : gender.charAt(0).toUpperCase() + gender.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Reset and Close */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.resetButton}
                onPress={() => {
                  setStatusFilter('all');
                  setGenderFilter('all');
                  setSearchQuery('');
                }}
              >
                <Text style={styles.resetButtonText}>Reset All</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.applyButton}
                onPress={() => setFilterOpen(false)}
              >
                <Text style={styles.applyButtonText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    textAlign: 'center',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 2,
  },
  toggleButton: {
    padding: 8,
    borderRadius: 6,
  },
  toggleButtonActive: {
    backgroundColor: '#3b82f6',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addButtonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 8,
  },
  searchFilterRow: {
    flexDirection: 'row',
    gap: 12,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  searchInput: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    fontSize: 14,
  },
  filterButton: {
    padding: 12,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  listContainer: {
    gap: 12,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  gridCard: {
    width: '48%',
    marginBottom: 12,
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 12,
  },
  photoContainer: {
    position: 'relative',
  },
  gridImage: {
    width: '100%',
    height: 120,
    borderRadius: 8,
  },
  listImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  statusBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 10,
    color: 'white',
    fontWeight: '700',
  },
  urgentBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  urgentText: {
    fontSize: 10,
    color: 'white',
    fontWeight: '700',
  },
  priorityIndicator: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoContainer: {
    padding: 12,
  },
  dogName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 4,
  },
  dogDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  dogDetailText: {
    fontSize: 12,
    color: '#6b7280',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  tag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '600',
  },
  listContent: {
    flex: 1,
    marginLeft: 12,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  listDogName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
    flex: 1,
  },
  listStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  listStatusText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  listDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  listDetailText: {
    fontSize: 14,
    color: '#6b7280',
  },
  listTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 4,
  },
  listTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  listTagText: {
    fontSize: 10,
    fontWeight: '600',
  },
  locationText: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
    marginTop: 32,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1f2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  clearButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#3b82f6',
    borderRadius: 8,
  },
  clearButtonText: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    minHeight: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    textAlign: 'center',
    marginBottom: 24,
  },
  filterSection: {
    marginBottom: 24,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  filterButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalFilterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#3b82f6',
    borderRadius: 20,
  },
  modalFilterButtonActive: {
    backgroundColor: '#3b82f6',
  },
  modalFilterButtonText: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  modalFilterButtonTextActive: {
    color: 'white',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 32,
  },
  resetButton: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#9ca3af',
    borderRadius: 12,
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#6b7280',
    fontWeight: '600',
  },
  applyButton: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    alignItems: 'center',
  },
  applyButtonText: {
    color: 'white',
    fontWeight: '600',
  },
});
