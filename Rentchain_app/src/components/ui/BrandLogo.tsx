import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { Building2 } from 'lucide-react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';

export const BrandLogo = ({ companyName, logoUrl, href = "/" }: { companyName?: string, logoUrl?: string, href?: string }) => {
  const { colorScheme } = useColorScheme();
  
  // Exact colors from the web app's globals.css
  // Exact colors matching the earthy theme
  const primaryColor = '#10B981'; // Forest Green
  const accentColor = '#C87A53';  // Terracotta
  const textColor = colorScheme === 'dark' ? 'text-[#FAF8F5]' : 'text-[#121614]';

  return (
    <TouchableOpacity 
      onPress={() => router.push(href as any)}
      className="flex-row items-center gap-3"
      activeOpacity={0.7}
    >
      {logoUrl ? (
        <View className="h-10 rounded-lg overflow-hidden shadow-sm">
          <Image 
            source={{ uri: logoUrl }} 
            className="h-10 w-10" 
            resizeMode="contain" 
          />
        </View>
      ) : (
        <View 
          className="w-10 h-10 rounded-xl items-center justify-center border"
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.15)',
            borderColor: 'rgba(16, 185, 129, 0.3)'
          }}
        >
          <Building2 size={24} color={primaryColor} />
        </View>
      )}
      <View className="flex-col">
        <Text 
          className="text-2xl font-black tracking-tight leading-none"
          style={{ color: primaryColor }}
        >
          {companyName || "RentChain"}
        </Text>
        {!companyName && (
          <Text className="text-[10px] uppercase tracking-[0.2em] font-bold text-gray-500 opacity-60">
            Kenya
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};
