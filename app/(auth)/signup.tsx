import React, { useState, useEffect } from 'react'
import { 
  Alert, 
  Image, 
  Keyboard, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView, 
  StyleSheet, 
  View,
  ActivityIndicator
} from 'react-native'
import { Button, Input, Text } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../contexts/ThemeContext'
import { router } from 'expo-router'
import { UserPlus } from 'lucide-react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

export default function SignUpScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectedZone, setSelectedZone] = useState<string>('')
  const [keyboardVisible, setKeyboardVisible] = useState(false)
  const { signUp } = useAuth()
  const { theme } = useTheme()
  
  const styles = createStyles(theme)

  useEffect(() => {
    const keyboardShowListener = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true)
    })
    const keyboardHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false)
    })

    const getSelectedZone = async () => {
      try {
        const zone = await AsyncStorage.getItem('selected_rescue_zone')
        if (zone) {
          setSelectedZone(zone)
        } else {
          Alert.alert('Location Required', 'Please select a rescue zone first', [
            { text: 'OK', onPress: () => router.replace('/location-selection') }
          ])
        }
      } catch (error) {
        console.error('Error getting selected zone:', error)
      }
    }

    getSelectedZone()

    return () => {
      keyboardShowListener?.remove()
      keyboardHideListener?.remove()
    }
  }, [])

  const getZoneDisplayName = (zoneId: string) => {
    const zoneMap: Record<string, string> = {
      'koh-phangan': 'Koh Phangan 🇹🇭',
      'chiang-mai': 'Chiang Mai 🇹🇭',
      'bali': 'Bali 🇮🇩',
      'athens': 'Athens 🇬🇷'
    }
    return zoneMap[zoneId] || zoneId
  }

  const handleSignUp = async () => {
    if (!fullName || !email || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields')
      return
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match')
      return
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters')
      return
    }

    if (!selectedZone) {
      Alert.alert('Error', 'Please select a rescue zone first')
      return
    }

    setLoading(true)
    const { error } = await signUp(email, password, {
      full_name: fullName,
      rescue_zone: selectedZone
    })
    
    if (error) {
      Alert.alert('Error', error.message)
    } else {
      Alert.alert(
        'Success!', 
        'Please check your email and click the confirmation link to complete registration.',
        [
          { text: 'OK', onPress: () => router.replace('/(auth)/login') }
        ]
      )
    }
    setLoading(false)
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { justifyContent: keyboardVisible ? 'flex-start' : 'center' }
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Logo Section */}
        <View style={styles.logoSection}>
          <Image 
            source={require('../../assets/images/straysafe_logo.png')} 
            style={styles.logo}
            resizeMode="contain"
          />
          <Text variant="heading" style={styles.welcomeText}>
            Join StraySafe
          </Text>
          <Text color="secondary" style={styles.subtitleText}>
            Create your account for {getZoneDisplayName(selectedZone)}
          </Text>
        </View>
        
        {/* Form Section */}
        <View style={styles.formSection}>
          <View style={styles.formContainer}>
            <Input
              placeholder="Full Name"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
              style={styles.input}
            />
            
            <Input
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />
            
            <Input
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              style={styles.input}
            />
            
            <Input
              placeholder="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              style={styles.input}
            />
            
            <Button
              onPress={handleSignUp}
              disabled={loading}
              style={styles.signUpButton}
            >
              {loading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color="white" />
                  <Text style={styles.loadingText}>
                    Creating account...
                  </Text>
                </View>
              ) : (
                <View style={styles.buttonContent}>
                  <UserPlus size={16} color="white" />
                  <Text style={styles.buttonText}>
                    Sign Up
                  </Text>
                </View>
              )}
            </Button>
            
            <Button
              variant="secondary"
              onPress={() => router.push('/(auth)/login')}
              style={styles.signInButton}
            >
              <Text style={styles.signInText}>
                Already have an account? Sign in
              </Text>
            </Button>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const createStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logo: {
    width: 180,
    height: 180,
    marginBottom: 16,
  },
  welcomeText: {
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: '300',
    letterSpacing: 1,
  },
  subtitleText: {
    textAlign: 'center',
    fontWeight: '400',
  },
  formSection: {
    maxWidth: 400,
    alignSelf: 'center',
    width: '100%',
  },
  formContainer: {
    gap: 16,
  },
  input: {
    marginBottom: 0,
  },
  signUpButton: {
    marginTop: 8,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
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
  signInButton: {
    marginTop: 8,
    backgroundColor: 'transparent',
  },
  signInText: {
    fontSize: 14,
    color: theme.colors.primary,
  },
});