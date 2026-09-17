import AsyncStorage from '@react-native-async-storage/async-storage';
import axios, { AxiosRequestConfig } from 'axios';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8080';
const CACHE_PREFIX = '@rc_offline_cache:';
const QUEUE_KEY = '@rc_offline_mutation_queue';

export const OfflineClient = {
  /**
   * Fetch with automatic local offline caching and stale-while-revalidate fallback
   */
  async get<T = any>(endpoint: string, config?: AxiosRequestConfig): Promise<{ data: T; isOffline: boolean }> {
    const cacheKey = `${CACHE_PREFIX}${endpoint}`;

    try {
      // Attempt live network request
      const response = await axios.get<T>(`${BACKEND_URL}${endpoint}`, {
        timeout: 5000,
        ...config,
      });

      // Save successful snapshot to offline store
      AsyncStorage.setItem(cacheKey, JSON.stringify({
        data: response.data,
        timestamp: Date.now(),
      })).catch(() => {});

      return { data: response.data, isOffline: false };
    } catch (err) {
      // Network failed: Retrieve offline cache
      const cached = await AsyncStorage.getItem(cacheKey);
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          return { data: parsed.data, isOffline: true };
        } catch {
          // ignore
        }
      }
      throw err;
    }
  },

  /**
   * Post with automatic offline queue & exponential backoff retry
   */
  async postWithRetry<T = any>(endpoint: string, payload: any, maxRetries = 3): Promise<T> {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await axios.post<T>(`${BACKEND_URL}${endpoint}`, payload, { timeout: 8000 });
        return response.data;
      } catch (err) {
        if (attempt === maxRetries) {
          // Store in offline mutation queue for background sync
          await this.queueOfflineMutation(endpoint, payload);
          throw err;
        }
        // Exponential backoff wait (1s, 2s, 4s...)
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise((res) => setTimeout(res, delay));
      }
    }
    throw new Error('Network request failed after retries');
  },

  async queueOfflineMutation(endpoint: string, payload: any) {
    try {
      const raw = await AsyncStorage.getItem(QUEUE_KEY);
      const queue = raw ? JSON.parse(raw) : [];
      queue.push({ endpoint, payload, timestamp: Date.now() });
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    } catch {
      // ignore
    }
  },

  async flushOfflineQueue() {
    try {
      const raw = await AsyncStorage.getItem(QUEUE_KEY);
      if (!raw) return;
      const queue: Array<{ endpoint: string; payload: any }> = JSON.parse(raw);
      if (queue.length === 0) return;

      const remaining: typeof queue = [];
      for (const item of queue) {
        try {
          await axios.post(`${BACKEND_URL}${item.endpoint}`, item.payload, { timeout: 5000 });
        } catch {
          remaining.push(item);
        }
      }
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
    } catch {
      // ignore
    }
  },
};
