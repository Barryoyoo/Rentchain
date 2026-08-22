import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  Image, 
  Dimensions, 
  TouchableOpacity, 
  PanResponder, 
  Animated, 
  ActivityIndicator 
} from 'react-native';
import { 
  Compass, 
  RotateCw, 
  Eye, 
  Sparkles, 
  Layers, 
  Maximize2,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

interface Room360 {
  id: string;
  title: string;
  image: string;
  tag: string;
}

const PANORAMA_ROOMS: Room360[] = [
  {
    id: 'living',
    title: 'Living & Lounge Area',
    tag: 'Living 360°',
    image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1600&auto=format&fit=crop&q=80',
  },
  {
    id: 'bedroom',
    title: 'Master Bedroom Suite',
    tag: 'Bedroom 360°',
    image: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=1600&auto=format&fit=crop&q=80',
  },
  {
    id: 'kitchen',
    title: 'Modern Chef Kitchen',
    tag: 'Kitchen 360°',
    image: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=1600&auto=format&fit=crop&q=80',
  },
  {
    id: 'balcony',
    title: 'Scenic Skyline Balcony',
    tag: 'Balcony 360°',
    image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1600&auto=format&fit=crop&q=80',
  },
];

export const Property360Viewer = ({ isDark = true, propertyTitle }: { isDark?: boolean; propertyTitle?: string }) => {
  const [activeRoomIndex, setActiveRoomIndex] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [currentAngle, setCurrentAngle] = useState(180);
  const [imageLoading, setImageLoading] = useState(false);

  const panX = useRef(new Animated.Value(0)).current;
  const currentPanValue = useRef(0);
  const autoRotateInterval = useRef<any>(null);

  const PAN_RANGE = width * 2.5;

  useEffect(() => {
    panX.addListener(({ value }) => {
      currentPanValue.current = value;
      // Calculate normalized 0 to 360 degrees
      const normalized = Math.abs(Math.round((value / PAN_RANGE) * 360)) % 360;
      setCurrentAngle(normalized);
    });

    return () => {
      panX.removeAllListeners();
      if (autoRotateInterval.current) clearInterval(autoRotateInterval.current);
    };
  }, []);

  // Auto rotation ticker
  useEffect(() => {
    if (autoRotate) {
      autoRotateInterval.current = setInterval(() => {
        let nextVal = currentPanValue.current - 4;
        if (Math.abs(nextVal) >= PAN_RANGE) {
          nextVal = 0;
        }
        panX.setValue(nextVal);
      }, 40);
    } else {
      if (autoRotateInterval.current) clearInterval(autoRotateInterval.current);
    }
    return () => {
      if (autoRotateInterval.current) clearInterval(autoRotateInterval.current);
    };
  }, [autoRotate]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        setAutoRotate(false);
      },
      onPanResponderMove: (_, gestureState) => {
        let newVal = currentPanValue.current + gestureState.dx * 0.4;
        panX.setValue(newVal);
      },
      onPanResponderRelease: () => {
        // user finished gesture
      },
    })
  ).current;

  const currentRoom = PANORAMA_ROOMS[activeRoomIndex];

  return (
    <View className={`rounded-3xl border overflow-hidden shadow-2xl mb-6 ${
      isDark ? 'bg-neutral-900 border-emerald-500/30' : 'bg-white border-neutral-200'
    }`}>
      {/* 360 Header Bar */}
      <View className={`px-4 py-3 flex-row items-center justify-between border-b ${
        isDark ? 'bg-black/80 border-white/10' : 'bg-neutral-50 border-neutral-200'
      }`}>
        <View className="flex-row items-center gap-2">
          <View className="w-7 h-7 rounded-lg bg-emerald-600 items-center justify-center shadow-sm">
            <Compass size={16} color="#fff" />
          </View>
          <View>
            <Text className={`font-black text-sm ${isDark ? 'text-white' : 'text-neutral-900'}`}>
              Virtual 360° Tour
            </Text>
            <Text className={`text-[10px] ${isDark ? 'text-emerald-400' : 'text-emerald-600'} font-bold`}>
              Interactive Panoramic View
            </Text>
          </View>
        </View>

        {/* Heading & Angle Pill */}
        <View className="flex-row items-center gap-2">
          <View className={`px-2.5 py-1 rounded-full border flex-row items-center gap-1 ${
            isDark ? 'bg-white/10 border-white/15' : 'bg-white border-neutral-300 shadow-sm'
          }`}>
            <RotateCw size={12} color="#10B981" />
            <Text className={`text-xs font-mono font-bold ${isDark ? 'text-white' : 'text-neutral-900'}`}>
              {currentAngle}°
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setAutoRotate(!autoRotate)}
            className={`w-7 h-7 rounded-full items-center justify-center border ${
              autoRotate ? 'bg-emerald-600 border-emerald-400' : isDark ? 'bg-white/10 border-white/15' : 'bg-neutral-200 border-neutral-300'
            }`}
          >
            {autoRotate ? <Pause size={12} color="#fff" /> : <Play size={12} color={isDark ? "#fff" : "#121614"} />}
          </TouchableOpacity>
        </View>
      </View>

      {/* 360 Interactive Viewport */}
      <View 
        {...panResponder.panHandlers}
        className="relative h-60 w-full overflow-hidden bg-black items-center justify-center"
      >
        <Animated.View 
          style={{
            flexDirection: 'row',
            width: PAN_RANGE * 2,
            height: '100%',
            transform: [{ translateX: panX }],
          }}
        >
          <Image 
            source={{ uri: currentRoom.image }} 
            className="w-full h-full" 
            resizeMode="cover"
            onLoadStart={() => setImageLoading(true)}
            onLoadEnd={() => setImageLoading(false)}
          />
          <Image 
            source={{ uri: currentRoom.image }} 
            className="w-full h-full" 
            resizeMode="cover" 
          />
        </Animated.View>

        {imageLoading && (
          <View className="absolute inset-0 bg-black/60 items-center justify-center">
            <ActivityIndicator size="small" color="#10B981" />
          </View>
        )}

        {/* Drag Hint Overlay */}
        <View className="absolute bottom-3 left-4 bg-black/70 px-3 py-1 rounded-full border border-white/20 flex-row items-center gap-1.5">
          <Eye size={12} color="#10B981" />
          <Text className="text-white text-[10px] font-bold">
            Drag to pan 360° • {currentRoom.title}
          </Text>
        </View>

        {/* Left/Right Fast Rotate Buttons */}
        <TouchableOpacity
          onPress={() => {
            setAutoRotate(false);
            panX.setValue(currentPanValue.current + 80);
          }}
          className="absolute left-2 top-1/2 -mt-4 w-8 h-8 rounded-full bg-black/60 items-center justify-center border border-white/20"
        >
          <ChevronLeft size={16} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setAutoRotate(false);
            panX.setValue(currentPanValue.current - 80);
          }}
          className="absolute right-2 top-1/2 -mt-4 w-8 h-8 rounded-full bg-black/60 items-center justify-center border border-white/20"
        >
          <ChevronRight size={16} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Room Selection Chips */}
      <View className={`p-3 border-t ${isDark ? 'bg-neutral-900 border-white/10' : 'bg-neutral-50 border-neutral-200'}`}>
        <View className="flex-row justify-between gap-1">
          {PANORAMA_ROOMS.map((room, idx) => {
            const isSelected = activeRoomIndex === idx;
            return (
              <TouchableOpacity
                key={room.id}
                onPress={() => {
                  setActiveRoomIndex(idx);
                  panX.setValue(0);
                }}
                className={`flex-1 py-2 px-1.5 rounded-xl border items-center justify-center ${
                  isSelected 
                    ? 'bg-emerald-600 border-emerald-400 shadow-sm' 
                    : isDark ? 'bg-white/5 border-white/10' : 'bg-white border-neutral-200'
                }`}
              >
                <Text className={`text-[10px] font-bold text-center ${
                  isSelected ? 'text-white font-black' : isDark ? 'text-white/70' : 'text-neutral-700'
                }`} numberOfLines={1}>
                  {room.tag}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
};
