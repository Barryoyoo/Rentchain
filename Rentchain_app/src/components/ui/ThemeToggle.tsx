import React from 'react';
import { TouchableOpacity } from 'react-native';
import { Sun, Moon } from 'lucide-react-native';
import { useAppTheme } from '../../contexts/ThemeContext';

export const ThemeToggle = () => {
  const { isDark, toggleTheme } = useAppTheme();

  return (
    <TouchableOpacity 
      onPress={toggleTheme}
      className={`w-10 h-10 rounded-full items-center justify-center border active:scale-95 ${
        isDark 
          ? 'bg-neutral-800/80 border-white/20' 
          : 'bg-neutral-200 border-neutral-300'
      }`}
      activeOpacity={0.7}
    >
      {isDark ? (
        <Sun size={18} color="#10B981" />
      ) : (
        <Moon size={18} color="#1E293B" />
      )}
    </TouchableOpacity>
  );
};
