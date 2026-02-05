import React, { useEffect, useState } from 'react';
import { Alert, RefreshControl } from 'react-native';
import {
  YStack,
  XStack,
  Text,
  ScrollView,
  Button,
  Card,
  H3,
  Separator,
} from 'tamagui';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { Users, Shield, Crown, Stethoscope, Eye } from 'lucide-react-native';

type User = {
  id: string;
  email: string;
  full_name: string | null;
  role: 'admin' | 'volunteer' | 'vet' | 'viewer';
  location_id: string;
  created_at: string;
};

export default function AdminScreen() {
  const { userProfile } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Check if current user is admin
  if (userProfile?.role !== 'admin') {
    return (
      <YStack flex={1} justifyContent="center" alignItems="center" padding="$6">
        <Shield size={64} color="#dc2626" />
        <Text fontSize="$6" fontWeight="600" color="#dc2626" marginTop="$4" textAlign="center">
          Access Denied
        </Text>
        <Text fontSize="$4" color="#6b7280" textAlign="center" marginTop="$2">
          Only administrators can access this page
        </Text>
      </YStack>
    );
  }

  const fetchUsers = async () => {
    try {
      // Get users from same location as current admin
      const { data, error } = await supabase
        .from('users')
        .select('id, email, full_name, role, location_id, created_at')
        .eq('location_id', userProfile.location_id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching users:', error);
        Alert.alert('Error', 'Failed to load users');
        return;
      }

      setUsers(data || []);
    } catch (error) {
      console.error('Unexpected error:', error);
      Alert.alert('Error', 'An unexpected error occurred');
    }
  };

  const updateUserRole = async (userId: string, newRole: string) => {
    try {
      const { error } = await supabase
        .from('users')
        .update({ role: newRole })
        .eq('id', userId);

      if (error) {
        console.error('Error updating user role:', error);
        Alert.alert('Error', 'Failed to update user role');
        return;
      }

      Alert.alert('Success', 'User role updated successfully');
      fetchUsers(); // Refresh the list
    } catch (error) {
      console.error('Unexpected error:', error);
      Alert.alert('Error', 'An unexpected error occurred');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchUsers();
    setRefreshing(false);
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return <Crown size={16} color="#8b5cf6" />;
      case 'volunteer': return <Users size={16} color="#10b981" />;
      case 'vet': return <Stethoscope size={16} color="#3b82f6" />;
      case 'viewer': return <Eye size={16} color="#6b7280" />;
      default: return <Eye size={16} color="#6b7280" />;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return '#8b5cf6';
      case 'volunteer': return '#10b981';
      case 'vet': return '#3b82f6';
      case 'viewer': return '#6b7280';
      default: return '#6b7280';
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchUsers();
      setLoading(false);
    };
    
    if (userProfile?.role === 'admin') {
      loadData();
    }
  }, [userProfile]);

  if (loading) {
    return (
      <YStack flex={1} justifyContent="center" alignItems="center">
        <Text>Loading users...</Text>
      </YStack>
    );
  }

  return (
    <YStack flex={1} backgroundColor="$background">
      {/* Header */}
      <YStack
        paddingHorizontal="$6"
        paddingVertical="$4"
        paddingTop="$12"
        backgroundColor="$backgroundStrong"
        borderBottomLeftRadius="$4"
        borderBottomRightRadius="$4"
        borderBottomWidth={1}
        borderBottomColor="$borderColor"
      >
        <XStack alignItems="center" gap="$3">
          <Shield size={28} color="$purple9" />
          <YStack flex={1}>
            <H3 color="$color12">User Management</H3>
            <Text fontSize="$3" color="$color12">
              {users.length} users in your location
            </Text>
          </YStack>
        </XStack>
      </YStack>

      <ScrollView
        flex={1}
        padding="$4"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <YStack gap="$3">
          {users.map((user) => (
            <Card
              key={user.id}
              backgroundColor="$backgroundStrong"
              borderRadius="$4"
              borderWidth={1}
              borderColor="$borderColor"
              padding="$4"
            >
              <YStack gap="$3">
                {/* User Info */}
                <XStack justifyContent="space-between" alignItems="flex-start">
                  <YStack flex={1} gap="$1">
                    <Text fontSize="$5" fontWeight="600" color="$color12">
                      {user.full_name || 'No name'}
                    </Text>
                    <Text fontSize="$3" color="$color12">
                      {user.email}
                    </Text>
                    <Text fontSize="$2" color="$colorTransparent">
                      Joined {new Date(user.created_at).toLocaleDateString()}
                    </Text>
                  </YStack>

                  <XStack gap="$2" alignItems="center">
                    {getRoleIcon(user.role)}
                    <Text 
                      fontSize="$2" 
                      fontWeight="600"
                      color={getRoleColor(user.role)}
                      backgroundColor={getRoleColor(user.role) + '20'}
                      paddingHorizontal="$2"
                      paddingVertical="$1"
                      borderRadius="$2"
                    >
                      {user.role.toUpperCase()}
                    </Text>
                  </XStack>
                </XStack>

                <Separator />

                {/* Role Management */}
                {user.id !== userProfile.id && (
                  <YStack gap="$2">
                    <Text fontSize="$3" color="$color12">
                      Change role:
                    </Text>
                    <XStack gap="$2" flexWrap="wrap">
                      {(['viewer', 'volunteer', 'vet', 'admin'] as const).map((role) => (
                        <Button
                          key={role}
                          size="$2"
                          variant="outlined"
                          backgroundColor={user.role === role ? getRoleColor(role) : "transparent"}
                          borderColor={getRoleColor(role)}
                          color={user.role === role ? "white" : getRoleColor(role)}
                          onPress={() => {
                            if (user.role !== role) {
                              Alert.alert(
                                'Update Role',
                                `Change ${user.full_name || user.email}'s role to ${role}?`,
                                [
                                  { text: 'Cancel', style: 'cancel' },
                                  { 
                                    text: 'Update', 
                                    onPress: () => updateUserRole(user.id, role) 
                                  }
                                ]
                              );
                            }
                          }}
                        >
                          {role}
                        </Button>
                      ))}
                    </XStack>
                  </YStack>
                )}

                {user.id === userProfile.id && (
                  <XStack justifyContent="center">
                    <Text fontSize="$3" color="$colorTransparent" fontStyle="italic">
                      This is you - cannot change your own role
                    </Text>
                  </XStack>
                )}
              </YStack>
            </Card>
          ))}

          {users.length === 0 && (
            <Card
              backgroundColor="$backgroundStrong"
              borderRadius="$4"
              borderWidth={1}
              borderColor="$borderColor"
              padding="$6"
              alignItems="center"
            >
              <Users size={48} color="$colorTransparent" />
              <Text fontSize="$5" fontWeight="600" color="$color12" marginTop="$3">
                No users found
              </Text>
              <Text fontSize="$3" color="$color12" textAlign="center" marginTop="$1">
                No other users in this location yet
              </Text>
            </Card>
          )}
        </YStack>
      </ScrollView>
    </YStack>
  );
}