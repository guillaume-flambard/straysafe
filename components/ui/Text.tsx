import React from 'react';
import { Text as RNText, TextProps as RNTextProps } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

interface TextProps extends RNTextProps {
  variant?: 'body' | 'heading' | 'subheading' | 'caption';
  color?: 'primary' | 'secondary' | 'text';
}

export const Text: React.FC<TextProps> = ({ 
  variant = 'body', 
  color = 'text',
  style,
  ...props 
}) => {
  const { theme } = useTheme();

  const getTextStyle = () => {
    const baseStyle: any = {};

    // Variant styles
    switch (variant) {
      case 'heading':
        baseStyle.fontSize = 24;
        baseStyle.fontWeight = 'bold';
        break;
      case 'subheading':
        baseStyle.fontSize = 18;
        baseStyle.fontWeight = '600';
        break;
      case 'caption':
        baseStyle.fontSize = 12;
        break;
      default:
        baseStyle.fontSize = 16;
    }

    // Color styles
    switch (color) {
      case 'primary':
        baseStyle.color = theme.colors.primary;
        break;
      case 'secondary':
        baseStyle.color = theme.colors.textSecondary;
        break;
      default:
        baseStyle.color = theme.colors.text;
    }

    return baseStyle;
  };

  return (
    <RNText style={[getTextStyle(), style]} {...props} />
  );
};