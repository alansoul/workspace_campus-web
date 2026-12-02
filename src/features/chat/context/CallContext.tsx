'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { Phone, Maximize2, Pause, Play, X } from 'lucide-react';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { getSocket } from '@/lib/socket';
import { circleApi, getOrCreateWebDeviceKey } from '../services/circle.api';
import { IncomingCallModal } from '../ui/call/IncomingCallModal';
import { LiveKitVideoCall } from '../ui/call/LiveKitVideoCall';
import type {
  ActiveCallSession,
  ActiveWebCallEntry,
  CallNetworkProfile,
} from '../types/chat.types';

interface IncomingCallPayload {
  fromSocketId?: string;
  channelId: string;
  sessionId?: string;
  callerName: string;
  callerId: string;
  roomName: string;
  isVideo: boolean;
  mode?: 'DIRECT_ONE_TO_ONE' | 'GROUP_CALL' | 'STAGE' | 'HUDDLE';
}

export interface CallContextType {
  activeLiveKitRoom: string | null;
  activeCalls: ActiveWebCallEntry[];
  focusedCall: ActiveWebCallEntry | null;
  availableRemoteCalls: ActiveCallSession[];
  defaultNetworkProfile: CallNetworkProfile;
  setDefaultNetworkProfile: (profile: CallNetworkProfile) => void;
  startCall: (
    channelId: string,
    isVideo: boolean,
    targetUserId?: string,
    options?: {
      title?: string;
      isDirect?: boolean;
      networkProfile?: CallNetworkProfile;
    },
  ) => void;
  joinRemoteSession: (session: ActiveCallSession) => Promise<void>;
  transferCallHere: (session: ActiveCallSession) => Promise<void>;
  switchFocusedCall: (sessionId: string) => void;
  toggleHoldCall: (sessionId: string) => void;
  setCallNetworkProfile: (sessionId: string, profile: CallNetworkProfile) => void;
  endCall: (sessionId?: string, endForAll?: boolean) => void;
  refreshRemoteCalls: () => Promise<void>;
}

const CallContext = createContext<CallContextType | null>(null);

export function CallProvider({ children }: { children: React.ReactNode }) {
  const auth = useAuthSession() as {
    user?: { fullName?: string; email?: string; id?: string };
    session?: { user?: { fullName?: string; email?: string; id?: string } };
  };
  const activeUser = auth?.user || auth?.session?.user;
  const deviceKey = useMemo(() => getOrCreateWebDeviceKey(), []);

  const [activeCalls, setActiveCalls] = useState<ActiveWebCallEntry[]>([]);
  const [focusedSessionId, setFocusedSessionId] = useState<string | null>(null);
  const [isMinimized, setIsMinimized] = useState(false);
  const [incomingCall, setIncomingCall] = useState<IncomingCallPayload | null>(null);
  const [availableRemoteCalls, setAvailableRemoteCalls] = useState<ActiveCallSession[]>([]);
  const [defaultNetworkProfile, setDefaultNetworkProfile] =
    useState<CallNetworkProfile>('AUTO');

  const userName =
    activeUser?.fullName ||
    activeUser?.email?.split('@')[0] ||
    'Campus User';

  const refreshRemoteCalls = useCallback(async () => {
    if (!activeUser?.id) return;
    try {
      const list = await circleApi.listActiveCalls();
      setAvailableRemoteCalls(list);
    } catch {
      // Ignore transient offline errors
    }
  }, [activeUser?.id]);

  // 1. Maintain global socket registration & fetch active cross-device sessions
  useEffect(() => {
    if (!activeUser?.id) return;
    const socket = getSocket();

    const register = () => {
      socket.emit('user:register', {
        userId: activeUser.id,
        email: activeUser.email,
        fullName: activeUser.fullName,
      });
    };

    if (socket.connected) register();
    socket.on('connect', register);

    const timer = window.setTimeout(() => {
      void refreshRemoteCalls();
    }, 0);

    return () => {
      window.clearTimeout(timer);
      socket.off('connect', register);
    };
  }, [activeUser?.id, activeUser?.email, activeUser?.fullName, refreshRemoteCalls]);

  // 2. Global call & cross-device state listeners
  useEffect(() => {
    const socket = getSocket();

    const handleIncomingCall = (data: IncomingCallPayload) => {
      if (data.callerId === activeUser?.id) return;
      setIncomingCall(data);
      void refreshRemoteCalls();
    };

    const handleCallEnded = (data?: { sessionId?: string; channelId?: string }) => {
      setIncomingCall(null);
      if (data?.sessionId || data?.channelId) {
        setActiveCalls((prev) =>
          prev.filter(
            (c) =>
              c.sessionId !== data?.sessionId && c.channelId !== data?.channelId,
          ),
        );
      } else {
        setActiveCalls([]);
      }
      void refreshRemoteCalls();
    };

    const handleCallRejected = () => {
      setIncomingCall(null);
    };

    const handleCallTransferred = (data?: {
      sessionId?: string;
      fromDeviceKey?: string | null;
      targetDeviceKey?: string;
    }) => {
      // If moved away from this browser tab to another device, cleanly detach locally
      if (
        data?.sessionId &&
        data.fromDeviceKey === deviceKey &&
        data.targetDeviceKey !== deviceKey
      ) {
        setActiveCalls((prev) => prev.filter((c) => c.sessionId !== data.sessionId));
      }
      void refreshRemoteCalls();
    };

    const handleCallState = () => {
      void refreshRemoteCalls();
    };

    socket.on('call:incoming', handleIncomingCall);
    socket.on('call:ended', handleCallEnded);
    socket.on('call:rejected', handleCallRejected);
    socket.on('circle:call:transferred', handleCallTransferred);
    socket.on('circle:call:state', handleCallState);

    return () => {
      socket.off('call:incoming', handleIncomingCall);
      socket.off('call:ended', handleCallEnded);
      socket.off('call:rejected', handleCallRejected);
      socket.off('circle:call:transferred', handleCallTransferred);
      socket.off('circle:call:state', handleCallState);
    };
  }, [activeUser?.id, deviceKey, refreshRemoteCalls]);

  const focusedCall = useMemo(() => {
    if (activeCalls.length === 0) return null;
    return (
      activeCalls.find((c) => c.sessionId === focusedSessionId) || activeCalls[0]
    );
  }, [activeCalls, focusedSessionId]);

  const activeLiveKitRoom = focusedCall?.roomName || null;

  // 3. Initiate or add concurrent call
  const startCall = useCallback(
    (
      channelId: string,
      isVideo: boolean,
      targetUserId?: string,
      options?: {
        title?: string;
        isDirect?: boolean;
        networkProfile?: CallNetworkProfile;
      },
    ) => {
      const profile = options?.networkProfile || defaultNetworkProfile;
      const tempSessionId = `campus-${channelId}`;
      const isDirect = Boolean(options?.isDirect ?? targetUserId);

      // Put any existing active call on hold cleanly when starting a parallel call
      setActiveCalls((prev) => {
        const held = prev.map((c) => ({ ...c, isOnHold: true }));
        const exists = held.find((c) => c.channelId === channelId);
        if (exists) {
          return held.map((c) =>
            c.channelId === channelId
              ? { ...c, isOnHold: false, isVideo, networkProfile: profile }
              : c,
          );
        }
        return [
          ...held,
          {
            sessionId: tempSessionId,
            channelId,
            roomName: `campus-${channelId}`,
            title: options?.title || (isDirect ? 'Direct Call' : 'Channel Call'),
            mode: isDirect ? 'DIRECT_ONE_TO_ONE' : 'GROUP_CALL',
            isVideo,
            networkProfile: profile,
            isOnHold: false,
            isDirect,
            targetUserId,
          },
        ];
      });
      setFocusedSessionId(tempSessionId);
      setIsMinimized(false);

      // Persist session in CircleCallsService + reconcile real session ID
      void circleApi
        .startOrJoinCall({
          channelId,
          targetUserId,
          mode: isDirect ? 'DIRECT_ONE_TO_ONE' : 'GROUP_CALL',
          isVideo,
          qualityMode: profile,
          deviceKey,
          platform: 'WEB',
        })
        .then(({ session }) => {
          setActiveCalls((prev) =>
            prev.map((c) =>
              c.channelId === channelId
                ? {
                    ...c,
                    sessionId: session.id,
                    roomName: session.roomName,
                    mode: session.mode,
                  }
                : c,
            ),
          );
          setFocusedSessionId(session.id);
          void refreshRemoteCalls();
        })
        .catch(() => {
          const socket = getSocket();
          socket.emit('call:offer', {
            channelId,
            targetUserId,
            callerName: userName,
            callerId: activeUser?.id || 'anonymous',
            roomName: `campus-${channelId}`,
            isVideo,
          });
        });
    },
    [activeUser?.id, defaultNetworkProfile, deviceKey, refreshRemoteCalls, userName],
  );

  const joinRemoteSession = useCallback(
    async (session: ActiveCallSession) => {
      setActiveCalls((prev) => {
        const held = prev.map((c) => ({ ...c, isOnHold: true }));
        if (held.some((c) => c.sessionId === session.id || c.channelId === session.channelId)) {
          return held.map((c) =>
            c.sessionId === session.id || c.channelId === session.channelId
              ? { ...c, sessionId: session.id, isOnHold: false }
              : c,
          );
        }
        return [
          ...held,
          {
            sessionId: session.id,
            channelId: session.channelId,
            roomName: session.roomName,
            title: session.isDirect
              ? 'Direct Call'
              : `#${session.channelName || 'room'}`,
            mode: session.mode,
            isVideo: session.isVideo,
            networkProfile: defaultNetworkProfile,
            isOnHold: false,
            isDirect: Boolean(session.isDirect),
          },
        ];
      });
      setFocusedSessionId(session.id);
      setIsMinimized(false);
    },
    [defaultNetworkProfile],
  );

  const transferCallHere = useCallback(
    async (session: ActiveCallSession) => {
      const otherDevice = session.joinedDevices?.find((d) => d.deviceKey !== deviceKey);
      await circleApi.transferCall(session.id, {
        fromDeviceKey: otherDevice?.deviceKey,
        targetDeviceKey: deviceKey,
        platform: 'WEB',
      });
      await joinRemoteSession(session);
      await refreshRemoteCalls();
    },
    [deviceKey, joinRemoteSession, refreshRemoteCalls],
  );

  const switchFocusedCall = useCallback(
    (sessionId: string) => {
      setActiveCalls((prev) =>
        prev.map((c) => {
          const nextHold = c.sessionId !== sessionId;
          if (c.isOnHold !== nextHold) {
            void circleApi
              .updateCallParticipant(c.sessionId, {
                deviceKey,
                isOnHold: nextHold,
              })
              .catch(() => null);
          }
          return { ...c, isOnHold: nextHold };
        }),
      );
      setFocusedSessionId(sessionId);
      setIsMinimized(false);
    },
    [deviceKey],
  );

  const toggleHoldCall = useCallback(
    (sessionId: string) => {
      setActiveCalls((prev) =>
        prev.map((c) => {
          if (c.sessionId !== sessionId) return c;
          const nextHold = !c.isOnHold;
          void circleApi
            .updateCallParticipant(c.sessionId, {
              deviceKey,
              isOnHold: nextHold,
            })
            .catch(() => null);
          return { ...c, isOnHold: nextHold };
        }),
      );
    },
    [deviceKey],
  );

  const setCallNetworkProfile = useCallback(
    (sessionId: string, profile: CallNetworkProfile) => {
      setActiveCalls((prev) =>
        prev.map((c) => (c.sessionId === sessionId ? { ...c, networkProfile: profile } : c)),
      );
      void circleApi
        .updateCallParticipant(sessionId, { deviceKey, networkProfile: profile })
        .catch(() => null);
    },
    [deviceKey],
  );

  const handleAcceptCall = () => {
    if (!incomingCall) return;
    startCall(incomingCall.channelId, incomingCall.isVideo, undefined, {
      title: incomingCall.callerName,
      isDirect: incomingCall.mode === 'DIRECT_ONE_TO_ONE',
    });
    setIncomingCall(null);
  };

  const handleRejectCall = () => {
    if (incomingCall) {
      getSocket().emit('call:reject', { channelId: incomingCall.channelId });
    }
    setIncomingCall(null);
  };

  const endCall = useCallback(
    (sessionId?: string, endForAll = false) => {
      const target =
        (sessionId ? activeCalls.find((c) => c.sessionId === sessionId) : focusedCall) ||
        null;

      if (target) {
        if (target.sessionId && !target.sessionId.startsWith('campus-')) {
          void circleApi
            .leaveCall(target.sessionId, { deviceKey, endForAll })
            .then(() => refreshRemoteCalls())
            .catch(() => null);
        }
        if (endForAll || !target.sessionId) {
          getSocket().emit('call:end', { channelId: target.channelId });
        }
        setActiveCalls((prev) => {
          const remaining = prev.filter((c) => c.sessionId !== target.sessionId);
          setFocusedSessionId(remaining[0]?.sessionId ?? null);
          return remaining;
        });
      } else {
        setActiveCalls([]);
        setFocusedSessionId(null);
      }
    },
    [activeCalls, deviceKey, focusedCall, refreshRemoteCalls],
  );

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <CallContext.Provider
      value={{
        activeLiveKitRoom,
        activeCalls,
        focusedCall,
        availableRemoteCalls,
        defaultNetworkProfile,
        setDefaultNetworkProfile,
        startCall,
        joinRemoteSession,
        transferCallHere,
        switchFocusedCall,
        toggleHoldCall,
        setCallNetworkProfile,
        endCall,
        refreshRemoteCalls,
      }}
    >
      {children}

      {/* Global Ringing Modal */}
      {incomingCall && (
        <IncomingCallModal
          incomingCall={{
            fromSocketId: incomingCall.fromSocketId || '',
            channelId: incomingCall.channelId,
            offer: {} as RTCSessionDescriptionInit,
            callerName: incomingCall.callerName,
            callerId: incomingCall.callerId,
            isVideo: incomingCall.isVideo,
          }}
          onAccept={handleAcceptCall}
          onReject={handleRejectCall}
          getInitials={getInitials}
        />
      )}

      {/* Full LiveKit Video Conference Modal OR Minimized Floating Dock */}
      {focusedCall && !isMinimized && (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md sm:p-6">
          <div className="relative h-full w-full max-w-6xl overflow-hidden rounded-3xl border border-white/20 shadow-2xl">
            <LiveKitVideoCall
              key={`${focusedCall.sessionId}:${focusedCall.networkProfile}`}
              roomName={focusedCall.roomName}
              channelId={focusedCall.channelId}
              sessionId={focusedCall.sessionId}
              callTitle={focusedCall.title}
              mode={focusedCall.mode}
              isVideo={focusedCall.isVideo}
              initialNetworkProfile={focusedCall.networkProfile}
              isOnHold={focusedCall.isOnHold}
              activeCalls={activeCalls}
              currentUser={activeUser}
              onSwitchCall={switchFocusedCall}
              onToggleHold={() => toggleHoldCall(focusedCall.sessionId)}
              onChangeNetworkProfile={(p) =>
                setCallNetworkProfile(focusedCall.sessionId, p)
              }
              onMinimize={() => setIsMinimized(true)}
              onLeaveDevice={() => endCall(focusedCall.sessionId, false)}
              onEndForAll={() => endCall(focusedCall.sessionId, true)}
              onDisconnect={() => endCall(focusedCall.sessionId, false)}
            />
          </div>
        </div>
      )}

      {focusedCall && isMinimized && (
        <div className="fixed bottom-4 right-4 z-100 flex flex-col gap-2 rounded-2xl border border-white/20 bg-slate-900 p-3 text-white shadow-2xl">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
              <div className="text-xs font-semibold">{focusedCall.title}</div>
              {activeCalls.length > 1 && (
                <span className="rounded-md bg-indigo-500/30 px-1.5 py-0.5 text-[10px]">
                  +{activeCalls.length - 1} call
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => toggleHoldCall(focusedCall.sessionId)}
                aria-label={focusedCall.isOnHold ? 'Resume call' : 'Hold call'}
                className="rounded-lg p-1.5 hover:bg-white/10"
              >
                {focusedCall.isOnHold ? (
                  <Play className="h-3.5 w-3.5 text-amber-300" />
                ) : (
                  <Pause className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsMinimized(false)}
                aria-label="Expand call"
                className="rounded-lg p-1.5 hover:bg-white/10"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => endCall(focusedCall.sessionId, false)}
                aria-label="Leave call"
                className="rounded-lg bg-rose-600 p-1.5 hover:bg-rose-500"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          {activeCalls.length > 1 && (
            <div className="flex flex-wrap gap-1 border-t border-white/10 pt-2">
              {activeCalls.map((call) => (
                <button
                  key={call.sessionId}
                  type="button"
                  onClick={() => switchFocusedCall(call.sessionId)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium ${
                    call.sessionId === focusedCall.sessionId
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white/10 text-slate-300 hover:bg-white/20'
                  }`}
                >
                  <Phone className="h-3 w-3" />
                  <span>{call.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </CallContext.Provider>
  );
}

export function useCall() {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error('useCall must be used within a CallProvider');
  }
  return context;
}
