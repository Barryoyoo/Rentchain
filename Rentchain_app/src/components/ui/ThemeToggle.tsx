import React from 'react';
import { TouchableOpacity } from 'react-native';
import { Sun, Moon } from 'lucide-react-native';
import { useAppTheme } from '../../contexts/ThemeContext';

export const ThemeToggle = () => {
  const { isDark, toggleTheme } = useAppTheme();

  return (
    <TouchableOpacity 
      onPress={toggleTheme}
      className={`w-9 h-9 rounded-xl items-center justify-center border active:scale-95 ${
        isDark 
          ? 'bg-[#181F1C] border-[#2A3530]' 
          : 'bg-[#ECEFECE0] border-[#D6DDD8]'
      }`}
      activeOpacity={0.7}
    >
      {isDark ? (
        <Sun size={16} color="#A3C9B6" />
      ) : (
        <Moon size={16} color="#1E3A2F" />
      )}
    </TouchableOpacity>
  );
};
