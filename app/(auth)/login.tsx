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
import { supabase } from '../../lib/supabase'
import { router } from 'expo-router'
import { LogIn } from 'lucide-react-native'
import * as LocalAuthentication from 'expo-local-authentication'
import * as SecureStore from 'expo-secure-store'

export default function LoginScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [keyboardVisible, setKeyboardVisible] = useState(false)
  const { signIn } = useAuth()
  const { theme } = useTheme()
  
  const styles = createStyles(theme)

  useEffect(() => {
    // Setup keyboard listeners
    const keyboardShowListener = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true)
    })
    const keyboardHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false)
    })

    // Check and setup biometrics
    setupBiometrics()

    return () => {
      keyboardShowListener?.remove()
      keyboardHideListener?.remove()
    }
  }, [])

  const setupBiometrics = async () => {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync()
      const enrolled = await LocalAuthentication.isEnrolledAsync()
      const storedEmail = await SecureStore.getItemAsync('stored_email')
      const storedPassword = await SecureStore.getItemAsync('stored_password')
      
      // Auto-fill email if stored
      if (storedEmail) {
        setEmail(storedEmail)
      }
      
      // Auto-authenticate if biometrics available and credentials stored
      if (compatible && enrolled && storedEmail && storedPassword) {
        // Small delay to let UI render
        setTimeout(async () => {
          const result = await LocalAuthentication.authenticateAsync({
            promptMessage: 'Sign in to StraySafe',
            cancelLabel: 'Use Password',
            disableDeviceFallback: false,
          })

          if (result.success) {
            const { error } = await signIn(storedEmail, storedPassword)
            if (!error) {
              router.replace('/(tabs)')
            }
          }
        }, 500)
      }
    } catch (error) {
      console.error('Biometric setup error:', error)
    }
  }

  const resendConfirmation = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email')
      return
    }
    
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email
    })
    
    if (error) {
      Alert.alert('Error', error.message)
    } else {
      Alert.alert('Success', 'Confirmation email sent!')
    }
  }

  const handleSignIn = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields')
      return
    }

    setLoading(true)
    const { error } = await signIn(email, password)
    
    if (error) {
      if (error.message.includes('email not confirmed')) {
        Alert.alert(
          'Email not confirmed', 
          'Please check your email and click the confirmation link before signing in.',
          [
            { text: 'OK' },
            { text: 'Resend email', onPress: () => resendConfirmation() }
          ]
        )
      } else {
        Alert.alert('Error', error.message)
      }
    } else {
      // Successful login - save credentials for biometric authentication
      try {
        await SecureStore.setItemAsync('stored_email', email)
        await SecureStore.setItemAsync('stored_password', password)
      } catch (storeError) {
        console.error('Error storing credentials:', storeError)
      }
      
      router.replace('/(tabs)')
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
            Welcome to StraySafe
          </Text>
          <Text color="secondary" style={styles.subtitleText}>
            Sign in to continue
          </Text>
        </View>
        
        {/* Form Section */}
        <View style={styles.formSection}>
          <View style={styles.formContainer}>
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
            
            <Button
              onPress={handleSignIn}
              disabled={loading}
              style={styles.signInButton}
            >
              {loading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color="white" />
                  <Text style={styles.loadingText}>
                    Signing in...
                  </Text>
                </View>
              ) : (
                <View style={styles.buttonContent}>
                  <LogIn size={16} color="white" />
                  <Text style={styles.buttonText}>
                    Sign In
                  </Text>
                </View>
              )}
            </Button>
            
            <Button
              variant="secondary"
              onPress={() => router.push('/(auth)/signup')}
              style={styles.signUpButton}
            >
              <Text style={styles.signUpText}>
                Don't have an account? Sign up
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
  signInButton: {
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
  signUpButton: {
    marginTop: 8,
    backgroundColor: 'transparent',
  },
  signUpText: {
    fontSize: 14,
    color: theme.colors.primary,
  },
});

