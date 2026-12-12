import React, { useState, useRef } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  Dimensions, 
  ActivityIndicator 
} from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { 
  Compass, 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Maximize2, 
  RotateCcw,
  Sparkles,
  Home,
  Eye,
  ShieldCheck
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

const DEFAULT_WHOLE_HOUSE_TOUR_VIDEO = 'https://assets.mixkit.co/videos/preview/mixkit-modern-luxury-house-exterior-and-interior-41525-large.mp4';

interface Property360ViewerProps {
  isDark?: boolean;
  propertyTitle?: string;
  videoUrl?: string;
  thumbnail?: string;
}

export const Property360Viewer = ({ 
  isDark = true, 
  propertyTitle = 'Whole House Walkthrough',
  videoUrl,
  thumbnail
}: Property360ViewerProps) => {
  const source = videoUrl || DEFAULT_WHOLE_HOUSE_TOUR_VIDEO;
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const videoViewRef = useRef<VideoView>(null);

  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  const togglePlay = () => {
    if (!player) return;
    if (player.playing) {
      player.pause();
      setIsPlaying(false);
    } else {
      player.play();
      setIsPlaying(true);
    }
  };

  const toggleMute = () => {
    if (!player) return;
    const newMuteState = !player.muted;
    player.muted = newMuteState;
    setIsMuted(newMuteState);
  };

  const restartVideo = () => {
    if (!player) return;
    player.replay();
    player.play();
    setIsPlaying(true);
  };

  const handleFullscreen = async () => {
    if (videoViewRef.current) {
      try {
        await videoViewRef.current.enterFullscreen();
      } catch (err) {
        console.log('Fullscreen error:', err);
      }
    }
  };

  return (
    <View className={`rounded-2xl border overflow-hidden shadow-sm mb-5 ${
      isDark ? 'bg-[#141A17] border-[#25322B]' : 'bg-white border-[#E2E8E4]'
    }`}>
      {/* 360 Video Header Bar */}
      <View className={`px-4 py-3 flex-row items-center justify-between border-b ${
        isDark ? 'bg-[#101513] border-[#222E27]' : 'bg-[#F7F9F7] border-[#E8EDE9]'
      }`}>
        <View className="flex-row items-center gap-2.5">
          <View className="w-8 h-8 rounded-lg bg-[#1E3A2F] items-center justify-center">
            <Home size={15} color="#F0F5F2" />
          </View>
          <View>
            <View className="flex-row items-center gap-1.5">
              <Text className={`font-bold text-sm ${isDark ? 'text-[#F0F5F2]' : 'text-[#121614]'}`}>
                360° Property Walkthrough
              </Text>
              <View className={`px-1.5 py-0.5 rounded border ${
                isDark ? 'bg-[#1E3A2F]/50 border-[#2D5A47]' : 'bg-[#1E3A2F]/10 border-[#1E3A2F]/20'
              }`}>
                <Text className={`text-[9px] font-semibold uppercase tracking-wider ${
                  isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'
                }`}>HD Video</Text>
              </View>
            </View>
            <Text className={`text-[10px] ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
              Full Interior & Exterior Tour
            </Text>
          </View>
        </View>

        {/* Header Controls */}
        <View className="flex-row items-center gap-1.5">
          <TouchableOpacity
            onPress={restartVideo}
            className={`w-7 h-7 rounded-lg items-center justify-center border ${
              isDark ? 'bg-[#1E2522] border-[#2A3530]' : 'bg-white border-[#D6DDD8]'
            }`}
          >
            <RotateCcw size={12} color={isDark ? "#D0DDD5" : "#1E3A2F"} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={toggleMute}
            className={`w-7 h-7 rounded-lg items-center justify-center border ${
              isDark ? 'bg-[#1E2522] border-[#2A3530]' : 'bg-white border-[#D6DDD8]'
            }`}
          >
            {isMuted ? (
              <VolumeX size={12} color={isDark ? "#8C9B93" : "#637069"} />
            ) : (
              <Volume2 size={12} color={isDark ? "#A3C9B6" : "#1E3A2F"} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Video Viewport */}
      <TouchableOpacity 
        activeOpacity={0.95} 
        onPress={() => setShowControls(prev => !prev)}
        className="relative h-64 w-full overflow-hidden bg-black items-center justify-center"
      >
        <VideoView
          ref={videoViewRef}
          player={player}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          nativeControls={false}
          fullscreenOptions={{ enable: true }}
          allowsPictureInPicture
          playsInline
        />

        {/* Top Badges Overlay */}
        <View className="absolute top-3 left-3 right-3 flex-row items-center justify-between pointer-events-none">
          <View className="bg-black/80 px-2.5 py-1 rounded-md border border-white/10 flex-row items-center gap-1.5">
            <Compass size={11} color="#A3C9B6" />
            <Text className="text-white text-[10px] font-medium tracking-wide">
              Whole House Tour
            </Text>
          </View>

          <View className="bg-[#1E3A2F]/90 px-2.5 py-1 rounded-md border border-[#2D5A47] flex-row items-center gap-1">
            <ShieldCheck size={11} color="#A3C9B6" />
            <Text className="text-white text-[10px] font-medium">Verified Space</Text>
          </View>
        </View>

        {/* Center Play/Pause button */}
        {showControls && (
          <TouchableOpacity
            onPress={togglePlay}
            activeOpacity={0.8}
            className="w-13 h-13 rounded-full bg-[#1E3A2F]/90 items-center justify-center border border-[#3E6554] shadow-md"
          >
            {isPlaying ? (
              <Pause size={20} color="#F0F5F2" />
            ) : (
              <Play size={20} color="#F0F5F2" style={{ marginLeft: 2 }} />
            )}
          </TouchableOpacity>
        )}

        {/* Bottom Control Bar */}
        <View className="absolute bottom-3 left-3 right-3 flex-row items-center justify-between pointer-events-none">
          <View className="bg-black/80 px-2.5 py-1 rounded-md border border-white/10 max-w-[200px]">
            <Text className="text-white/90 text-[10px] font-medium" numberOfLines={1}>
              {propertyTitle}
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleFullscreen}
            className="pointer-events-auto bg-black/80 px-2.5 py-1 rounded-md border border-white/10 flex-row items-center gap-1"
          >
            <Maximize2 size={11} color="#F0F5F2" />
            <Text className="text-white text-[10px] font-medium">Fullscreen</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      {/* Info Footnote */}
      <View className={`px-4 py-2.5 border-t flex-row items-center justify-between ${
        isDark ? 'bg-[#101513] border-[#222E27]' : 'bg-[#F7F9F7] border-[#E8EDE9]'
      }`}>
        <View className="flex-row items-center gap-2">
          <View className="w-1.5 h-1.5 rounded-full bg-[#2D5A47]" />
          <Text className={`text-xs ${isDark ? 'text-[#8C9B93]' : 'text-[#637069]'}`}>
            Continuous Video Walkthrough
          </Text>
        </View>
        <Text className={`text-[11px] font-medium ${isDark ? 'text-[#A3C9B6]' : 'text-[#1E3A2F]'}`}>
          Full Space Coverage
        </Text>
      </View>
    </View>
  );
};
