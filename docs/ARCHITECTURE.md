# EcoPole Architecture Documentation

## Overview

EcoPole is a real-time audience interaction platform built with Next.js (frontend) and a separate Node.js Socket.IO server (backend). The v0 version focuses on live chat functionality with anonymous/named join and message upvoting.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      CLIENT (Next.js)                        │
│                                                              │
│  ┌──────────────┐      ┌──────────────┐                    │
│  │   React UI   │◄────►│ Zustand Store│                    │
│  └──────────────┘      └───────┬──────┘                    │
│                                 │                            │
│                        ┌────────▼────────┐                  │
│                        │  Socket Client  │                  │
│                        └────────┬────────┘                  │
└─────────────────────────────────┼───────────────────────────┘
                                  │
                        Socket.IO WebSocket
                                  │
┌─────────────────────────────────▼───────────────────────────┐
│                  SERVER (Node.js + Socket.IO)                │
│                                                              │
│  ┌──────────────┐      ┌──────────────┐                    │
│  │SocketManager │◄────►│ RoomService  │                    │
│  └──────────────┘      └───────┬──────┘                    │
│                                 │                            │
│                        ┌────────▼────────┐                  │
│                        │  RoomStore (RAM)│                  │
│                        └─────────────────┘                  │
└─────────────────────────────────────────────────────────────┘
```

## Design Principles

### 1. Server-Authoritative State
- **Server is the single source of truth** for all room state
- Client emits **intent events** (join, send, upvote)
- Server validates, updates state, then broadcasts **room:state**
- Client Zustand store mirrors server state only

### 2. Event-Driven Communication
- Client → Server: Intent events (`room:join`, `message:send`, `message:upvote`)
- Server → Client: State events (`room:state`, `room:error`)
- Full room state broadcast (v0 simplicity over optimization)

### 3. Thin UI, Fat Store
- UI components are presentational
- Zustand store handles all business logic and socket communication
- React hooks bind UI to store reactively

## Component Breakdown

### Frontend (Next.js)

#### 1. Types Layer (`lib/chat/types.ts`)
Shared TypeScript interfaces:
- `User`: User identity and display info
- `Message`: Message content, metadata, upvotes
- `Room`: Room state container
- `ChatState`: Client store shape
- `ClientEvents` & `ServerEvents`: Socket event contracts

#### 2. Socket Client (`lib/chat/socketClient.ts`)
Manages Socket.IO connection and provides methods:
- `connect()` / `disconnect()`
- `joinRoom(roomId, displayName?)`
- `sendMessage(roomId, text)`
- `upvoteMessage(roomId, messageId)`
- Event listeners: `onRoomState()`, `onError()`, `onConnectionChange()`

**Key Features:**
- Singleton pattern
- Auto-reconnection
- Environment-based server URL
- Debug logging

#### 3. Zustand Store (`lib/chat/store.ts`)
Central state management:

**State:**
- `connected`: Socket connection status
- `roomId`: Current room (null if not joined)
- `currentUser`: User's identity
- `users`: All users in room
- `messages`: All messages in room
- `error`: Error message

**Actions:**
- `initialize()`: Setup socket listeners
- `joinRoom(roomId, displayName?)`: Join room
- `sendMessage(text)`: Send message
- `upvoteMessage(messageId)`: Upvote message
- `leaveRoom()`: Leave and reset
- `clearError()`: Clear error state
- `cleanup()`: Cleanup on unmount

**Data Flow:**
```
User Action (UI) 
  → Store Action 
    → Socket Emit (intent) 
      → Server Processing 
        → Socket Broadcast (room:state) 
          → Store Update 
            → UI Re-render
```

#### 4. UI Components

**`app/chat/page.tsx`**
- Root chat page
- Handles initialization and cleanup
- Conditionally renders JoinRoomForm or ChatInterface

**`components/JoinRoomForm.tsx`**
- Room ID input
- Optional display name
- Anonymous checkbox
- Connection status indicator

**`components/ChatInterface.tsx`**
- Layout container
- Header with room info and leave button
- Splits MessageList and UserList

**`components/MessageList.tsx`**
- Renders message history
- Auto-scroll to latest
- Upvote buttons per message
- Visual distinction for own messages

**`components/MessageInput.tsx`**
- Text input with character limit
- Send button
- Enter to send, Shift+Enter for new line

**`components/UserList.tsx`**
- Sidebar showing online users
- Avatar + display name
- "You" indicator for current user
- Anonymous badge

### Backend (Node.js)

Your current `SocketManager` is the foundation. Recommended enhancements:

#### Proposed Structure

**`SocketManager.js`** (Event Wiring)
- Registers socket events
- Validates payloads
- Calls RoomService methods
- Emits responses

**`RoomService.js`** (Business Logic)
- `joinRoom(roomId, socketId, displayName?)`
- `sendMessage(roomId, userId, text)`
- `upvoteMessage(roomId, messageId, userId)`
- `leaveRoom(roomId, socketId)`
- Returns updated room state

**`RoomStore.js`** (In-Memory State)
- `Map<string, RoomState>`
- CRUD operations on rooms
- Thread-safe (single-threaded Node.js)

## Data Flow Examples

### Join Room Flow
1. User fills JoinRoomForm → clicks "Join"
2. `useChatStore.joinRoom(roomId, displayName)` called
3. `chatSocket.joinRoom(roomId, displayName)` emits `room:join`
4. Server receives, validates, adds user to room
5. Server emits `room:state` to all clients in room
6. Client receives, updates Zustand store
7. UI re-renders with ChatInterface

### Send Message Flow
1. User types message → presses Enter
2. `useChatStore.sendMessage(text)` called
3. `chatSocket.sendMessage(roomId, text)` emits `message:send`
4. Server receives, creates message with ID, timestamp, upvotes=0
5. Server emits updated `room:state` to all clients
6. All clients update their stores
7. All UIs re-render with new message

### Upvote Flow
1. User clicks upvote button
2. `useChatStore.upvoteMessage(messageId)` called
3. Client checks if already upvoted (optimistic)
4. `chatSocket.upvoteMessage(roomId, messageId)` emits `message:upvote`
5. Server validates user hasn't upvoted yet
6. Server increments upvote count, adds userId to upvotedBy
7. Server emits updated `room:state`
8. All clients update stores
9. All UIs re-render with new upvote count

## State Persistence (v0)

**In-Memory Only:**
- All room state lives in RAM on the server
- State is lost on server restart or deploy
- No database in v0 for simplicity

**Future (v1+):**
- Add database (PostgreSQL, MongoDB, etc.)
- Persist messages and rooms
- Add message history pagination

## Security Considerations (v0 → v1)

**Current (v0):**
- No authentication
- CORS open (`*`)
- No rate limiting
- Trust client user IDs

**Recommended for Production:**
- Add JWT authentication
- Restrict CORS to specific origins
- Implement rate limiting (messages/min)
- Validate all inputs server-side
- Add profanity filter
- Add room access control

## Scalability Considerations (Future)

**Current Limitations:**
- Single server instance
- In-memory state (lost on restart)
- No horizontal scaling

**Future Improvements:**
- Redis adapter for Socket.IO (multi-server)
- Database for persistence
- Message queue for async processing
- CDN for static assets
- Load balancer for multiple instances

## Technology Stack

**Frontend:**
- Next.js 16 (App Router)
- React 19
- TypeScript 5
- Zustand (state management)
- Socket.IO Client
- Tailwind CSS 4

**Backend:**
- Node.js
- Socket.IO
- (Your existing implementation)

## Environment Variables

**Frontend (.env.local):**
```bash
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
```

**Backend:**
```bash
PORT=4000
NODE_ENV=development
```

## Development Workflow

1. Start backend server (your Node.js + Socket.IO)
2. Start Next.js dev server: `npm run dev`
3. Open `http://localhost:3000/chat`
4. Open multiple browser windows to test multi-user

## Testing Strategy

**Manual Testing:**
- Multi-window testing (2+ browsers)
- Join same room with different names
- Send messages back and forth
- Upvote messages
- Test anonymous join
- Test reconnection (kill server, restart)

**Future Automated Testing:**
- Unit tests for store actions
- Integration tests for socket events
- E2E tests with Playwright
- Load testing with Artillery

## Performance Optimization (Future)

1. **Incremental Updates**: Instead of full room:state, emit incremental events
2. **Message Pagination**: Only load recent messages, lazy load history
3. **User Presence Debouncing**: Batch user join/leave events
4. **Compression**: Enable Socket.IO compression
5. **CDN**: Serve static assets from CDN

## Monitoring & Observability (Future)

- Socket connection metrics
- Message delivery latency
- Active users per room
- Error rates
- Server resource usage
