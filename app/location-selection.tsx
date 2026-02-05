import React, { useState } from 'react'
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native'
import { Button, Card, Text } from '../components/ui'
import { useTheme } from '../contexts/ThemeContext'
import { router } from 'expo-router'
import { MapPin, ChevronRight, Waves, Mountain, Building2, Trees } from 'lucide-react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

type RescueZone = {
  id: string
  name: string
  country: string
  description: string
  flag: string
  icon: React.ReactNode
}

export default function LocationSelectionScreen() {
  const [selectedZone, setSelectedZone] = useState<string>('')
  const { theme } = useTheme()
  
  const styles = createStyles(theme)

  const rescueZones: RescueZone[] = [
    {
      id: 'koh-phangan',
      name: 'Koh Phangan',
      country: 'Thailand',
      description: 'Paradise island with growing stray population',
      flag: '🇹🇭',
      icon: <Waves size={20} color="white" />
    },
    {
      id: 'chiang-mai',
      name: 'Chiang Mai',
      country: 'Thailand',
      description: 'Cultural hub in northern Thailand',
      flag: '🇹🇭',
      icon: <Mountain size={20} color="white" />
    },
    {
      id: 'bali',
      name: 'Bali',
      country: 'Indonesia',
      description: 'Tropical island with active rescue community',
      flag: '🇮🇩',
      icon: <Trees size={20} color="white" />
    },
    {
      id: 'athens',
      name: 'Athens',
      country: 'Greece',
      description: 'Historic city with established rescue networks',
      flag: '🇬🇷',
      icon: <Building2 size={20} color="white" />
    }
  ]

  const handleZoneSelection = async (zoneId: string) => {
    try {
      await AsyncStorage.setItem('selected_rescue_zone', zoneId)
      setSelectedZone(zoneId)
    } catch (error) {
      console.error('Error saving selected zone:', error)
    }
  }

  const handleContinue = () => {
    if (selectedZone) {
      router.replace('/(auth)/signup')
    }
  }

  const getZoneColor = (zoneId: string) => {
    const colors = {
      'koh-phangan': '#0ea5e9',
      'chiang-mai': '#f59e0b',
      'bali': '#10b981',
      'athens': '#8b5cf6'
    }
    return colors[zoneId as keyof typeof colors] || '#6b7280'
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Image 
          source={require('../assets/images/straysafe_logo.png')} 
          style={styles.logo}
          resizeMode="contain"
        />
        <Text variant="heading" style={styles.title}>
          Choose Your Rescue Zone
        </Text>
        <Text color="secondary" style={styles.subtitle}>
          Select the location where you'll be helping rescue dogs
        </Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.zonesContainer}>
          {rescueZones.map((zone) => (
            <TouchableOpacity
              key={zone.id}
              onPress={() => handleZoneSelection(zone.id)}
            >
              <Card style={[
                styles.zoneCard,
                selectedZone === zone.id && styles.selectedZoneCard
              ]}>
                <View style={styles.zoneContent}>
                  <View style={styles.zoneHeader}>
                    <View style={[
                      styles.zoneIcon,
                      { backgroundColor: getZoneColor(zone.id) }
                    ]}>
                      {zone.icon}
                    </View>
                    <View style={styles.zoneInfo}>
                      <View style={styles.zoneTitle}>
                        <Text variant="subheading" style={styles.zoneName}>
                          {zone.name}
                        </Text>
                        <Text style={styles.zoneFlag}>
                          {zone.flag}
                        </Text>
                      </View>
                      <Text color="secondary" style={styles.zoneCountry}>
                        {zone.country}
                      </Text>
                      <Text color="secondary" style={styles.zoneDescription}>
                        {zone.description}
                      </Text>
                    </View>
                    <View style={styles.zoneActions}>
                      {selectedZone === zone.id ? (
                        <View style={styles.selectedIndicator}>
                          <Text style={styles.selectedText}>✓</Text>
                        </View>
                      ) : (
                        <ChevronRight size={20} color={theme.colors.textSecondary} />
                      )}
                    </View>
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.actionSection}>
          <Button
            onPress={handleContinue}
            disabled={!selectedZone}
            style={[
              styles.continueButton,
              !selectedZone && styles.disabledButton
            ]}
          >
            <View style={styles.buttonContent}>
              <MapPin size={16} color="white" />
              <Text style={styles.buttonText}>
                Continue to Sign Up
              </Text>
            </View>
          </Button>
          
          <Text color="secondary" style={styles.helpText}>
            Don't see your location? We're expanding to new areas regularly.
          </Text>
        </View>
      </ScrollView>
    </View>
  )
}

const createStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    paddingTop: 60,
    backgroundColor: theme.colors.card,
    borderBottomLeftRadius: theme.borderRadius.large,
    borderBottomRightRadius: theme.borderRadius.large,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    alignItems: 'center',
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 16,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 16,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  zonesContainer: {
    gap: 12,
    marginBottom: 32,
  },
  zoneCard: {
    marginBottom: 0,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedZoneCard: {
    borderColor: theme.colors.primary,
    backgroundColor: `${theme.colors.primary}08`,
  },
  zoneContent: {
    padding: 0,
  },
  zoneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  zoneIcon: {
    borderRadius: theme.borderRadius.medium,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  zoneInfo: {
    flex: 1,
  },
  zoneTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  zoneName: {
    fontWeight: '600',
  },
  zoneFlag: {
    fontSize: 18,
  },
  zoneCountry: {
    fontSize: 14,
    marginBottom: 4,
  },
  zoneDescription: {
    fontSize: 12,
    lineHeight: 16,
  },
  zoneActions: {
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
  actionSection: {
    alignItems: 'center',
    gap: 16,
  },
  continueButton: {
    width: '100%',
    maxWidth: 300,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  helpText: {
    textAlign: 'center',
    fontSize: 12,
    fontStyle: 'italic',
  },
});