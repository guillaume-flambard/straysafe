import AsyncStorage from '@react-native-async-storage/async-storage'
import { router } from 'expo-router'
import React, { useEffect } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { Text } from '../components/ui'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'

export default function IndexScreen() {
  const { session, loading } = useAuth()
  const { theme } = useTheme()
  
  const styles = createStyles(theme)

  useEffect(() => {
    const checkInitialRoute = async () => {
      try {
        // Check if user has selected a rescue zone
        const selectedZone = await AsyncStorage.getItem('selected_rescue_zone')
        
        if (!selectedZone) {
          // No zone selected, go to location selection
          router.replace('/location-selection')
          return
        }

        // Zone is selected, check auth status
        if (session) {
          // User is authenticated, go to main app
          router.replace('/(tabs)')
        } else {
          // User not authenticated, go to login
          router.replace('/(auth)/login')
        }
      } catch (error) {
        console.error('Error checking initial route:', error)
        // Fallback to location selection
        router.replace('/location-selection')
      }
    }

    // Only proceed when auth loading is complete
    if (!loading) {
      checkInitialRoute()
    }
  }, [session, loading])

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
      <Text style={styles.loadingText}>
        Loading StraySafe...
      </Text>
    </View>
  )
}

const createStyles = (theme: any) => StyleSheet.create({
  container: {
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
});