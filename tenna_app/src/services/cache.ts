import AsyncStorage from '@react-native-async-storage/async-storage';

interface CacheItem<T> {
  timestamp: number;
  data: T;
}

const CACHE_PREFIX = '@rentchain_cache:';

export const CacheService = {
  async set<T>(key: string, data: T): Promise<void> {
    try {
      const payload: CacheItem<T> = {
        timestamp: Date.now(),
        data,
      };
      await AsyncStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(payload));
    } catch (err) {
      console.warn('Failed to write to cache:', key, err);
    }
  },

  async get<T>(key: string, maxAgeMinutes?: number): Promise<T | null> {
    try {
      const raw = await AsyncStorage.getItem(`${CACHE_PREFIX}${key}`);
      if (!raw) return null;
      const parsed: CacheItem<T> = JSON.parse(raw);
      if (maxAgeMinutes) {
        const ageMs = Date.now() - parsed.timestamp;
        const maxMs = maxAgeMinutes * 60 * 1000;
        if (ageMs > maxMs) {
          return null; // Stale
        }
      }
      return parsed.data;
    } catch (err) {
      console.warn('Failed to read from cache:', key, err);
      return null;
    }
  },

  async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`${CACHE_PREFIX}${key}`);
    } catch (err) {
      console.warn('Failed to remove cache key:', key, err);
    }
  },

  async clear(): Promise<void> {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const cacheKeys = allKeys.filter((k) => k.startsWith(CACHE_PREFIX));
      if (cacheKeys.length > 0) {
        await AsyncStorage.multiRemove(cacheKeys);
      }
    } catch (err) {
      console.warn('Failed to clear cache:', err);
    }
  },

  // Specialized convenience helpers
  dashboard: {
    set: (data: any) => CacheService.set('dashboard_summary', data),
    get: (maxAgeMinutes = 120) => CacheService.get<any>('dashboard_summary', maxAgeMinutes),
  },

  properties: {
    set: (data: any[]) => CacheService.set('properties_list', data),
    get: (maxAgeMinutes = 120) => CacheService.get<any[]>('properties_list', maxAgeMinutes),
  },

  transactions: {
    set: (data: any[]) => CacheService.set('transactions_list', data),
    get: (maxAgeMinutes = 120) => CacheService.get<any[]>('transactions_list', maxAgeMinutes),
  },

  lease: {
    set: (tenantId: string, data: any) => CacheService.set(`lease_${tenantId}`, data),
    get: (tenantId: string, maxAgeMinutes = 1440) => CacheService.get<any>(`lease_${tenantId}`, maxAgeMinutes),
  },
};

export default CacheService;
