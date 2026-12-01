# Real-Time Chat Sync & LiveKit WebRTC (`campus-web`)

Architecture for bidirectional Socket.IO messaging, workspace presence synchronization, and LiveKit SFU voice/video calls inside `src/features/chat/`.

---

## 1. Socket.IO Messaging & Presence (`src/lib/socket.ts` & `useChat.ts`)

- Connects to `NEXT_PUBLIC_WS_URL` (defaulting cleanly in production to the Render backend host without `/api`).
- Emits `user:register` on connect so the server subscribes the client socket to `user:{userId}` for targeted call notifications and broadcasts workspace online status (`presence:sync`).
- Switching channels invokes `joinChannel` / `leaveChannel`, hydrating historical messages via `GET /api/chat/channels/:channelId/messages` (`circle.api.ts`).
- Supports live message creation (`sendMessage` -> `newMessage`), edits (`edit_message` -> `message_edited`), and soft/hard deletions (`delete_message` -> `message_deleted`).

---

## 2. LiveKit Audio / Video Calls (`CallContext.tsx` & `LiveKitVideoCall.tsx`)

```mermaid
sequenceDiagram
  actor Caller
  participant Web as campus-web (useChat + CallContext)
  participant GW as campus-api ChatGateway (Socket.IO)
  participant API as GET /api/chat/livekit/token
  participant LK as LiveKit Cloud SFU

  Caller->>Web: Start voice or video call
  Web->>GW: emit call:offer (channelId, roomName, isVideo)
  GW-->>Web: call:incoming delivered to peer user room
  Web->>GW: emit call:answer (accepted)
  Web->>API: Fetch signed 4-hour LiveKit JWT for room
  API-->>Web: Signed room token
  Web->>LK: Connect LiveKitVideoCall UI (@livekit/components-react)
```

- **Permissions:** Requires `camera=(self), microphone=(self)` permitted in `next.config.ts` `Permissions-Policy`.
- **Overlay Components:** `IncomingCallModal.tsx` handles call accept/reject flows; `ActiveCallOverlay.tsx` and `LiveKitVideoCall.tsx` render active room streams via `@livekit/components-react`.
