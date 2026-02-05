import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from './useColorScheme';

export function useThemeToggle() {
  const systemScheme = useColorScheme();
  const [userPreference, setUserPreference] = useState<'light' | 'dark' | 'system'>('system');
  
  // Compute the actual theme
  const actualTheme = userPreference === 'system' ? systemScheme : userPreference;
  const isDark = actualTheme === 'dark';

  useEffect(() => {
    loadThemePreference();
  }, []);

  const loadThemePreference = async () => {
    try {
      const saved = await AsyncStorage.getItem('theme_preference');
      if (saved && ['light', 'dark', 'system'].includes(saved)) {
        setUserPreference(saved as 'light' | 'dark' | 'system');
      }
    } catch (error) {
      console.error('Error loading theme:', error);
    }
  };

  const toggleTheme = async () => {
    const newTheme = isDark ? 'light' : 'dark';
    try {
      await AsyncStorage.setItem('theme_preference', newTheme);
      setUserPreference(newTheme);
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  const setTheme = async (theme: 'light' | 'dark' | 'system') => {
    try {
      await AsyncStorage.setItem('theme_preference', theme);
      setUserPreference(theme);
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  return {
    userPreference,
    actualTheme,
    isDark,
    toggleTheme,
    setTheme
  };
}