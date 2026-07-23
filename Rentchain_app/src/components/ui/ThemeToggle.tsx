import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { Sun, Moon } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';

export const ThemeToggle = () => {
  const { colorScheme, toggleColorScheme } = useColorScheme();

  return (
    <TouchableOpacity 
      onPress={toggleColorScheme}
      className="w-10 h-10 rounded-full bg-black/20 dark:bg-white/10 items-center justify-center border border-black/10 dark:border-white/10"
      activeOpacity={0.7}
    >
      {colorScheme === 'dark' ? (
        <Sun size={20} color="#fff" />
      ) : (
        <Moon size={20} color="#000" />
      )}
    </TouchableOpacity>
  );
};
