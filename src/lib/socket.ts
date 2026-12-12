// campus-web/src/lib/socket.ts
import { io, Socket } from 'socket.io-client';

function getSocketUrl(): string {
  // 1. Prioritize the dedicated WebSocket Render URL from Vercel env
  const wsUrl = process.env.NEXT_PUBLIC_WS_URL;
  if (wsUrl && wsUrl.startsWith('http')) {
    return wsUrl.replace(/\/+$/, '');
  }

  // 2. Production always defaults to the current backend, independent of the HTTP API override.
  if (process.env.NODE_ENV === 'production') {
    return 'https://workspace-campus-api-s0d3.onrender.com';
  }

  // 3. In development, infer the socket origin from a configured absolute API URL.
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (apiUrl && apiUrl.startsWith('http')) {
    try {
      return new URL(apiUrl).origin;
    } catch {
      // Fallback below
    }
  }

  return 'http://localhost:4000';
}

const SOCKET_URL = getSocketUrl();

let socket: Socket | null = null;
let authRefreshPromise: Promise<string | null> | null = null;
let lastAuthRefreshAt = 0;
let wsTokenCooldownUntil = 0;

async function fetchSocketToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  if (Date.now() < wsTokenCooldownUntil) return null;
  if (authRefreshPromise) return authRefreshPromise;
  authRefreshPromise = fetch('/api/auth/ws-token', {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
  })
    .then(async (res) => {
      if (res.status === 429 || res.status === 502 || res.status === 503) {
        wsTokenCooldownUntil = Date.now() + 45_000;
        return null;
      }
      if (!res.ok) return null;
      const body = (await res.json()) as { token?: string };
      return typeof body?.token === 'string' && body.token.trim()
        ? body.token
        : null;
    })
    .catch(() => null)
    .finally(() => {
      lastAuthRefreshAt = Date.now();
      authRefreshPromise = null;
    });
  return authRefreshPromise;
}

export const getSocket = (): Socket => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      autoConnect: false,
      reconnectionAttempts: 12,
      reconnectionDelay: 3000,
      reconnectionDelayMax: 15000,
    });

    socket.on('connect_error', () => {
      if (Date.now() - lastAuthRefreshAt < 30_000 || Date.now() < wsTokenCooldownUntil) {
        return;
      }
      void fetchSocketToken().then((token) => {
        if (token && socket) {
          socket.auth = { token };
          if (!socket.connected) {
            socket.connect();
          }
        }
      });
    });
  }
  return socket;
};

export const connectAuthenticatedSocket = async (): Promise<Socket> => {
  const instance = getSocket();
  const token = await fetchSocketToken();
  if (token) {
    instance.auth = { token };
  }
  if (!instance.connected) {
    instance.connect();
  }
  return instance;
};