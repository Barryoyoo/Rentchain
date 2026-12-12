import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { useAppTheme } from '../../contexts/ThemeContext';

export const BrandLogo = ({ 
  companyName, 
  logoUrl, 
  href = "/", 
  size = "default" 
}: { 
  companyName?: string; 
  logoUrl?: string; 
  href?: string; 
  size?: "default" | "large" | "small" | "icon";
}) => {
  const { isDark } = useAppTheme();
  const isLarge = size === "large";
  const isSmall = size === "small";
  const isIcon = size === "icon";
  const isDefaultBrand = !companyName || companyName === "RentChain" || companyName === "Tenna";

  return (
    <TouchableOpacity 
      onPress={() => router.push(href as any)}
      className="flex-row items-center gap-2"
      activeOpacity={0.7}
    >
      {isDefaultBrand && !logoUrl ? (
        isIcon ? (
          <Image 
            source={require('../../../assets/images/logo.png')} 
            style={{ width: 36, height: 36 }} 
            resizeMode="contain" 
          />
        ) : (
          <Image 
            source={require('../../../assets/images/logo-banner.png')} 
            style={{ 
              width: isLarge ? 175 : isSmall ? 105 : 135, 
              height: isLarge ? 46 : isSmall ? 30 : 36 
            }} 
            resizeMode="contain" 
          />
        )
      ) : (
        <View className="flex-row items-center gap-2">
          <Image 
            source={logoUrl ? { uri: logoUrl } : require('../../../assets/images/logo.png')} 
            style={{ 
              width: isLarge ? 44 : 34, 
              height: isLarge ? 44 : 34 
            }} 
            resizeMode="contain" 
          />
          {companyName ? (
            <Text 
              className={`${isLarge ? 'text-2xl' : 'text-lg'} font-extrabold tracking-tight ${
                isDark ? 'text-[#F0F5F2]' : 'text-[#1E3A2F]'
              }`}
            >
              {companyName}
            </Text>
          ) : null}
        </View>
      )}
    </TouchableOpacity>
  );
};

export default BrandLogo;
