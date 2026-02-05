import React, { useState, useEffect } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { supabase } from '../../lib/supabase';
import { router } from 'expo-router';
import { LogOut, ChevronRight, MapPin, User, Bell, Shield, HelpCircle, Info, Moon, Sun } from 'lucide-react-native';
import { Card, Text } from '../../components/ui';

type Location = {
  id: string
  name: string
  country: string
}

export default function SettingsScreen() {
  const [locations, setLocations] = useState<Location[]>([]);
  const { userProfile, signOut } = useAuth();
  const { theme, colorScheme, toggleColorScheme } = useTheme();
  const isDark = colorScheme === 'dark';
  
  const styles = createStyles(theme, isDark);

  useEffect(() => {
    fetchLocations();
  }, []);

  const fetchLocations = async () => {
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .order('country, name');
    
    if (error) {
      console.error('Error fetching locations:', error);
    } else {
      setLocations(data || []);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/(auth)/login');
          }
        }
      ]
    );
  };

  const currentLocationName = locations.find(loc => loc.id === userProfile?.location_id);

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return '#dc2626';
      case 'volunteer': return '#3b82f6';
      case 'vet': return '#10b981';
      case 'viewer': return '#6b7280';
      default: return '#6b7280';
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return '👑';
      case 'volunteer': return '🤝';
      case 'vet': return '🩺';
      case 'viewer': return '👁️';
      default: return '👤';
    }
  };

  const getInitials = (name: string | null, email: string) => {
    if (name) {
      return name.split(' ').map(n => n.charAt(0)).join('').toUpperCase();
    }
    return email.charAt(0).toUpperCase();
  };

  const SettingsItem = ({ 
    icon, 
    iconColor, 
    title, 
    subtitle, 
    onPress, 
    rightComponent 
  }: {
    icon: React.ReactNode;
    iconColor: string;
    title: string;
    subtitle?: string;
    onPress?: () => void;
    rightComponent?: React.ReactNode;
  }) => (
    <TouchableOpacity onPress={onPress} disabled={!onPress}>
      <Card style={styles.settingsItem}>
        <View style={styles.settingsItemContent}>
          <View style={styles.settingsItemLeft}>
            <View style={[styles.iconContainer, { backgroundColor: iconColor }]}>
              {icon}
            </View>
            <View style={styles.settingsItemText}>
              <Text variant="subheading" style={styles.settingsItemTitle}>
                {title}
              </Text>
              {subtitle && (
                <Text color="secondary" style={styles.settingsItemSubtitle}>
                  {subtitle}
                </Text>
              )}
            </View>
          </View>
          {rightComponent || (onPress && <ChevronRight size={20} color={theme.colors.text} />)}
        </View>
      </Card>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text variant="heading" style={styles.headerTitle}>
          Settings
        </Text>
        
        {/* Profile Card */}
        <Card style={styles.profileCard}>
          <View style={styles.profileContent}>
            {/* Avatar with role indicator */}
            <View style={styles.avatarContainer}>
              <View style={styles.avatar}>
                <Text variant="subheading" style={styles.avatarText}>
                  {getInitials(userProfile?.full_name || null, userProfile?.email || '')}
                </Text>
              </View>
              {/* Role indicator */}
              <View style={[
                styles.roleIndicator,
                { backgroundColor: getRoleColor(userProfile?.role || 'viewer') }
              ]}>
                <Text style={styles.roleIcon}>
                  {getRoleIcon(userProfile?.role || 'viewer')}
                </Text>
              </View>
            </View>
            
            <View style={styles.profileInfo}>
              <Text variant="subheading" style={styles.profileName}>
                {userProfile?.full_name || 'Anonymous User'}
              </Text>
              <Text color="secondary" style={styles.profileEmail}>
                {userProfile?.email}
              </Text>
              <View style={styles.profileMeta}>
                <View style={[
                  styles.roleBadge,
                  { 
                    backgroundColor: `${getRoleColor(userProfile?.role || 'viewer')}15`,
                    borderColor: getRoleColor(userProfile?.role || 'viewer'),
                  }
                ]}>
                  <Text style={[
                    styles.roleBadgeText,
                    { color: getRoleColor(userProfile?.role || 'viewer') }
                  ]}>
                    {userProfile?.role || 'viewer'}
                  </Text>
                </View>
                {currentLocationName && (
                  <View style={styles.locationInfo}>
                    <MapPin size={12} color={theme.colors.text} />
                    <Text color="secondary" style={styles.locationText}>
                      {currentLocationName.name}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </Card>
      </View>
      
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Location Settings */}
        <View style={styles.section}>
          <Text variant="subheading" style={styles.sectionTitle}>
            📍 Location
          </Text>
          
          <SettingsItem
            icon={<MapPin size={16} color="white" />}
            iconColor="#10b981"
            title="Change Location"
            subtitle={currentLocationName ? `Currently: ${currentLocationName.name}, ${currentLocationName.country}` : 'Not set'}
            onPress={() => router.push('/change-location')}
          />
        </View>

        {/* App Settings */}
        <View style={styles.section}>
          <Text variant="subheading" style={styles.sectionTitle}>
            ⚙️ App Settings
          </Text>
          
          {/* Dark Mode Toggle */}
          <SettingsItem
            icon={isDark ? <Moon size={16} color="white" /> : <Sun size={16} color="white" />}
            iconColor={isDark ? "#a855f7" : "#eab308"}
            title="Dark Mode"
            subtitle={isDark ? 'Dark theme enabled' : 'Light theme enabled'}
            rightComponent={
              <Switch
                value={isDark}
                onValueChange={toggleColorScheme}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                thumbColor={isDark ? theme.colors.primaryText : theme.colors.card}
              />
            }
          />
        </View>

        {/* Account Settings */}
        <View style={styles.section}>
          <Text variant="subheading" style={styles.sectionTitle}>
            👤 Account
          </Text>
          
          <SettingsItem
            icon={<User size={16} color="white" />}
            iconColor="#3b82f6"
            title="Edit Profile"
            onPress={() => {}}
          />
          
          <SettingsItem
            icon={<Bell size={16} color="white" />}
            iconColor="#f59e0b"
            title="Notifications"
            onPress={() => {}}
          />
          
          <SettingsItem
            icon={<Shield size={16} color="white" />}
            iconColor="#10b981"
            title="Privacy"
            onPress={() => {}}
          />
        </View>

        {/* App Info */}
        <View style={styles.section}>
          <Text variant="subheading" style={styles.sectionTitle}>
            ℹ️ App
          </Text>
          
          <SettingsItem
            icon={<HelpCircle size={16} color="white" />}
            iconColor="#8b5cf6"
            title="Help & Support"
            onPress={() => {}}
          />
          
          <SettingsItem
            icon={<Info size={16} color="white" />}
            iconColor="#6b7280"
            title="About StraySafe"
            onPress={() => {}}
          />
        </View>

        {/* Sign Out */}
        <TouchableOpacity
          style={styles.signOutButton}
          onPress={handleSignOut}
        >
          <LogOut size={20} color="white" />
          <Text style={styles.signOutText}>
            Sign Out
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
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
  headerTitle: {
    textAlign: 'center',
    marginBottom: 16,
  },
  profileCard: {
    marginBottom: 0,
  },
  profileContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.colors.card,
    borderWidth: 2,
    borderColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontWeight: 'bold',
  },
  roleIndicator: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.background,
  },
  roleIcon: {
    fontSize: 10,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    marginBottom: 2,
  },
  profileEmail: {
    marginBottom: 8,
  },
  profileMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roleBadge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 12,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    marginBottom: 16,
    fontWeight: 'bold',
  },
  settingsItem: {
    marginBottom: 12,
  },
  settingsItemContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingsItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconContainer: {
    borderRadius: theme.borderRadius.medium,
    padding: 8,
  },
  settingsItemText: {
    flex: 1,
  },
  settingsItemTitle: {
    marginBottom: 2,
  },
  settingsItemSubtitle: {
    fontSize: 12,
  },
  signOutButton: {
    backgroundColor: '#dc2626',
    borderRadius: theme.borderRadius.medium,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
    marginBottom: 40,
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  signOutText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
  },
});