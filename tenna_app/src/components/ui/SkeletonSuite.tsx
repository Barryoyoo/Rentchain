import React, { useEffect, useRef } from 'react';
import { View, Animated } from 'react-native';

/**
 * Animated Shimmer Primitive for Native App
 */
export function ShimmerBox({ className = '' }: { className?: string }) {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.85,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={{ opacity }}
      className={`bg-[#18211C] rounded-2xl ${className}`}
    />
  );
}

/**
 * 1:1 Pixel-Accurate Property Card Skeleton for Mobile
 */
export function PropertyCardSkeleton() {
  return (
    <View className="mb-5 rounded-2xl overflow-hidden border border-[#222E27] bg-[#141A17] shadow-sm">
      {/* Image box */}
      <View className="h-52 w-full bg-[#18211C] relative overflow-hidden">
        <ShimmerBox className="w-full h-full rounded-none" />
        <View className="absolute top-3 left-3 flex-row gap-2">
          <View className="h-5 w-20 rounded-full bg-black/40" />
        </View>
        <View className="absolute top-3 right-3 h-7 w-7 rounded-full bg-black/40" />
        <View className="absolute bottom-3 right-3 h-10 w-28 rounded-xl bg-black/60 p-2 justify-center">
          <View className="h-2 w-12 rounded bg-white/30 mb-1" />
          <View className="h-3 w-20 rounded bg-white/60" />
        </View>
      </View>

      {/* Details */}
      <View className="p-4 space-y-2.5">
        <View className="flex-row justify-between items-center">
          <ShimmerBox className="h-4 w-40 rounded-lg" />
          <View className="h-5 w-16 rounded-full bg-[#1E3A2F]/40 border border-[#2D5A47]/40" />
        </View>

        <ShimmerBox className="h-3 w-28 rounded" />

        <View className="flex-row justify-between pt-3 border-t border-[#222E27] items-center">
          <View className="flex-row gap-2">
            <ShimmerBox className="h-3 w-12 rounded" />
            <ShimmerBox className="h-3 w-12 rounded" />
          </View>
          <ShimmerBox className="h-6 w-20 rounded-xl" />
        </View>
      </View>
    </View>
  );
}

/**
 * List of Property Cards
 */
export function PropertyListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View className="p-4">
      {Array.from({ length: count }).map((_, i) => (
        <PropertyCardSkeleton key={i} />
      ))}
    </View>
  );
}

/**
 * Mobile Dashboard Stats & Analytics Skeleton
 */
export function DashboardStatsSkeleton() {
  return (
    <View className="space-y-4 p-4">
      {/* 2x2 Metric Cards Grid */}
      <View className="flex-row flex-wrap justify-between gap-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <View key={i} className="w-[48%] border rounded-2xl p-4 bg-[#141A17] border-[#222E27] space-y-2">
            <View className="flex-row justify-between items-center">
              <ShimmerBox className="h-3 w-16 rounded" />
              <View className="h-6 w-6 rounded-full bg-[#1E3A2F]" />
            </View>
            <ShimmerBox className="h-6 w-24 rounded-lg" />
            <ShimmerBox className="h-2 w-12 rounded" />
          </View>
        ))}
      </View>

      {/* Quick Action Bar Skeleton */}
      <View className="p-4 rounded-2xl bg-[#141A17] border border-[#222E27] space-y-3">
        <ShimmerBox className="h-4 w-32 rounded-lg" />
        <View className="flex-row gap-2">
          <ShimmerBox className="h-10 flex-1 rounded-xl" />
          <ShimmerBox className="h-10 flex-1 rounded-xl" />
        </View>
      </View>
    </View>
  );
}

/**
 * Tenant Directory Item Skeleton
 */
export function TenantListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <View className="space-y-3 p-4">
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} className="p-4 rounded-2xl bg-[#141A17] border border-[#222E27] flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <View className="w-10 h-10 rounded-full bg-[#1E3A2F] justify-center items-center" />
            <View className="space-y-1.5">
              <ShimmerBox className="h-3.5 w-32 rounded" />
              <ShimmerBox className="h-2.5 w-24 rounded" />
            </View>
          </View>
          <ShimmerBox className="h-6 w-16 rounded-full" />
        </View>
      ))}
    </View>
  );
}

/**
 * Rent & Transaction Ledger Skeleton
 */
export function TransactionListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <View className="space-y-3 p-4">
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} className="p-4 rounded-2xl bg-[#141A17] border border-[#222E27] flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <View className="w-9 h-9 rounded-xl bg-[#1E3A2F]/40 border border-[#2D5A47]/40" />
            <View className="space-y-1">
              <ShimmerBox className="h-3.5 w-28 rounded" />
              <ShimmerBox className="h-2.5 w-20 rounded" />
            </View>
          </View>
          <View className="items-end space-y-1">
            <ShimmerBox className="h-4 w-20 rounded" />
            <ShimmerBox className="h-4 w-16 rounded-full" />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * AI Assistant Chat Typing Bubble Skeleton for Mobile
 */
export function ChatbotMessageSkeleton() {
  return (
    <View className="flex-row items-start gap-2 mb-3">
      <View className="w-7 h-7 rounded-xl bg-[#1E3A2F] border border-[#2D5A47] justify-center items-center" />
      <View className="bg-[#141A17] border border-[#222E27] rounded-2xl rounded-tl-none p-3.5 space-y-2 max-w-[80%]">
        <ShimmerBox className="h-3 w-40 rounded" />
        <ShimmerBox className="h-3 w-52 rounded" />
        <ShimmerBox className="h-3 w-28 rounded" />
      </View>
    </View>
  );
}

/**
 * Map Preview Wireframe Skeleton for Mobile
 */
export function MapSkeleton() {
  return (
    <View className="h-52 w-full rounded-2xl bg-[#141A17] border border-[#222E27] justify-center items-center relative overflow-hidden">
      <ShimmerBox className="w-full h-full rounded-none" />
      <View className="w-8 h-8 rounded-full bg-[#1E3A2F] border-2 border-[#A3C9B6] justify-center items-center shadow-lg">
        <View className="w-3 h-3 rounded-full bg-[#A3C9B6]" />
      </View>
    </View>
  );
}
