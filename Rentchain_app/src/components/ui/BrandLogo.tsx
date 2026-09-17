import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { useAppTheme } from '../../contexts/ThemeContext';

export const BrandLogo = ({ companyName, logoUrl, href = "/", size = "default" }: { companyName?: string, logoUrl?: string, href?: string, size?: "default" | "large" }) => {
  const { isDark } = useAppTheme();
  const isLarge = size === "large";
  const isDefaultBrand = !companyName || companyName === "RentChain";

  return (
    <TouchableOpacity 
      onPress={() => router.push(href as any)}
      className="flex-row items-center gap-2.5"
      activeOpacity={0.7}
    >
      {isDefaultBrand && !logoUrl ? (
        <View className={`${isLarge ? 'h-12 w-44' : 'h-10 w-36'} items-start justify-center`}>
          <Image 
            source={require('@/assets/images/logo-banner.png')} 
            className="h-full w-full" 
            resizeMode="contain" 
          />
        </View>
      ) : (
        <>
          <View className={`${isLarge ? 'h-12 w-12' : 'h-10 w-10'} items-center justify-center`}>
            <Image 
              source={logoUrl ? { uri: logoUrl } : require('@/assets/images/logo.png')} 
              className="h-full w-full" 
              resizeMode="contain" 
            />
          </View>
          <View className="flex-col justify-center">
            <Text 
              className={`${isLarge ? 'text-2xl' : 'text-xl'} font-extrabold tracking-tight leading-tight ${
                isDark ? 'text-[#F0F5F2]' : 'text-[#1E3A2F]'
              }`}
            >
              {companyName}
            </Text>
          </View>
        </>
      )}
    </TouchableOpacity>
  );
};
