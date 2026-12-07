import { io, type Socket } from 'socket.io-client';
import type {
  DailySettlementRecord,
  FoodReviewRecord,
  MenuItem,
  Order,
  PosSessionSummary,
  StaffCallRecord,
  TableInfo,
  WebsiteConfig
} from '../types';
import { getAuthToken, getRawApiBaseUrl } from './api';

export type SocketConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting';

export interface PosRealtimePayload {
  eventId?: string;
  emittedAt?: number;
  posOpen?: boolean;
  status?: 'OPEN' | 'CLOSED';
  currentIstDate?: string;
  isNewBusinessDate?: boolean;
  session?: PosSessionSummary | null;
  message?: string;
}

export interface SettlementCreatedPayload {
  eventId?: string;
  emittedAt?: number;
  settlement: DailySettlementRecord;
}

export interface StaffCallPayload {
  eventId?: string;
  emittedAt?: number;
  staffCall: StaffCallRecord;
}

export interface StaffStationSyncPayload {
  eventId?: string;
  emittedAt?: number;
  archivedOrderIds?: string[];
}

export interface OrderRealtimePayload {
  eventId?: string;
  emittedAt?: number;
  order: Order;
  status?: Order['status'];
}

export interface RatingUpdatedPayload {
  eventId?: string;
  emittedAt?: number;
  foodItemId: string;
  averageRating: number;
  ratingCount: number;
}

export interface ReviewSubmittedPayload {
  eventId?: string;
  emittedAt?: number;
  updatedExisting?: boolean;
  review: FoodReviewRecord;
  summary: {
    foodItemId: string;
    averageRating: number;
    ratingCount: number;
  };
}

export interface ReviewDeletedPayload {
  eventId?: string;
  emittedAt?: number;
  deletedId: string;
  summary: {
    foodItemId: string;
    averageRating: number;
    ratingCount: number;
  };
}

export interface MenuUpdatedPayload {
  eventId?: string;
  emittedAt?: number;
  action?: string;
  item?: MenuItem;
  itemId?: string;
}

export interface TableUpdatedPayload {
  eventId?: string;
  emittedAt?: number;
  table: TableInfo;
}

export interface SettingsUpdatedPayload {
  eventId?: string;
  emittedAt?: number;
  websiteConfig: WebsiteConfig;
}

export function resolveSocketServerUrl(): string {
  const apiBase = getRawApiBaseUrl();
  if (!apiBase) {
    return typeof window !== 'undefined' ? window.location.origin : '';
  }
  return apiBase.replace(/\/api$/i, '');
}

let socketSingleton: Socket | null = null;
const subscribedOrders = new Map<string, string | undefined>();

export function getOrCreateSocket(): Socket {
  if (socketSingleton) {
    return socketSingleton;
  }

  const url = resolveSocketServerUrl();
  socketSingleton = io(url || undefined, {
    withCredentials: true,
    transports: ['polling', 'websocket'],
    upgrade: true,
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
    auth: (cb) => {
      cb({ token: getAuthToken() || undefined });
    }
  });

  return socketSingleton;
}

export function connectSocket(): Socket {
  const socket = getOrCreateSocket();
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}

/**
 * Leaves all tracked order rooms on the active socket and clears local subscription cache.
 * Called on logout/session expiry so stale private order updates cannot be received.
 */
export function clearTrackedOrderRooms(): void {
  subscribedOrders.clear();
  if (socketSingleton?.connected) {
    socketSingleton.emit('order:unsubscribe_all');
  }
}

/**
 * Re-authenticates the Socket.IO connection cleanly after login or logout.
 * @param {object} [options]
 * @param {boolean} [options.preserveSubscriptions=true] Clear tracked order subscriptions when false.
 */
export function refreshSocketAuthSession({ preserveSubscriptions = true } = {}): Socket {
  if (!preserveSubscriptions) {
    clearTrackedOrderRooms();
  }
  const socket = getOrCreateSocket();
  if (socket.connected) {
    socket.disconnect();
  }
  socket.connect();
  return socket;
}

export function disconnectSocket(): void {
  subscribedOrders.clear();
  if (socketSingleton) {
    socketSingleton.disconnect();
  }
}

export function isSocketConnected(): boolean {
  return Boolean(socketSingleton?.connected);
}

export function subscribeToOrderRoom(orderId: string, token?: string): void {
  if (!orderId) return;
  subscribedOrders.set(orderId, token);
  if (socketSingleton?.connected) {
    socketSingleton.emit('order:subscribe', { orderId, token });
  }
}

export function resubscribeTrackedOrders(): void {
  if (!socketSingleton?.connected || subscribedOrders.size === 0) return;
  for (const [orderId, token] of subscribedOrders.entries()) {
    socketSingleton.emit('order:subscribe', { orderId, token });
  }
}
