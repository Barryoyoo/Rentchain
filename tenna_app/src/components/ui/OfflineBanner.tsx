import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { WifiOff, RefreshCw } from 'lucide-react-native';
import { useAppTheme } from '../../contexts/ThemeContext';

interface OfflineBannerProps {
  visible: boolean;
  onRetry?: () => void;
  message?: string;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  visible,
  onRetry,
  message = 'Operating offline. Showing saved local records.',
}) => {
  const { isDark } = useAppTheme();

  if (!visible) return null;

  return (
    <View className={`mx-4 my-2 px-3.5 py-2.5 rounded-xl border flex-row items-center justify-between shadow-sm ${
      isDark 
        ? 'bg-[#181F1C] border-[#EAB308]/40' 
        : 'bg-[#FEFCE8] border-[#EAB308]/50'
    }`}>
      <View className="flex-row items-center gap-2 flex-1 mr-2">
        <WifiOff size={15} color="#EAB308" />
        <Text className={`text-xs font-medium flex-1 ${
          isDark ? 'text-[#FEF08A]' : 'text-[#854D0E]'
        }`}>
          {message}
        </Text>
      </View>
      {onRetry && (
        <TouchableOpacity 
          onPress={onRetry}
          className="flex-row items-center gap-1 bg-[#EAB308]/20 px-2.5 py-1 rounded-lg border border-[#EAB308]/30"
        >
          <RefreshCw size={11} color="#EAB308" />
          <Text className="text-[11px] font-bold text-[#EAB308]">Retry</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default OfflineBanner;
