# Socket.IO Event API Documentation

## Overview

This document describes the Socket.IO event contracts between the frontend (Next.js) and backend (Node.js) for the EcoPole chat application.

## Event Naming Convention

- **Client → Server**: Intent events prefixed with resource name (e.g., `room:join`)
- **Server → Client**: State/data events prefixed with resource name (e.g., `room:state`)
- **Error events**: Always `resource:error`

## Connection Events

### connect
**Direction:** Server → Client (automatic)  
**Payload:** None  
**Description:** Emitted when socket successfully connects to server

**Example:**
```javascript
socket.on("connect", () => {
  console.log("Connected:", socket.id);
});
```

### disconnect
**Direction:** Server → Client (automatic)  
**Payload:** `reason: string`  
**Description:** Emitted when socket disconnects

**Example:**
```javascript
socket.on("disconnect", (reason) => {
  console.log("Disconnected:", reason);
});
```

### connect_error
**Direction:** Server → Client (automatic)  
**Payload:** `error: Error`  
**Description:** Emitted on connection error

---

## Room Events

### room:join
**Direction:** Client → Server  
**Description:** Request to join a chat room

**Payload:**
```typescript
{
  roomId: string;      // Required: Room identifier
  displayName?: string; // Optional: User's display name
}
```

**Example:**
```javascript
socket.emit("room:join", {
  roomId: "room-123",
  displayName: "Alice"
});

// Anonymous join
socket.emit("room:join", {
  roomId: "room-123"
});
```

**Server Response:**
- Success: Emits `room:state` to all users in the room
- Error: Emits `room:error` to the requesting client

**Business Rules:**
- `roomId` is required
- `displayName` is optional; defaults to `Anonymous-{socketId}`
- Room is created if it doesn't exist
- User is added to room's user list
- Duplicate joins are handled gracefully (no duplicate users)

---

### room:state
**Direction:** Server → Client  
**Description:** Full room state broadcast (single source of truth)

**Payload:**
```typescript
{
  id: string;           // Room identifier
  users: User[];        // Array of users in room
  messages: Message[];  // Array of messages in room
}

interface User {
  id: string;           // Socket ID
  displayName: string;  // Display name or "Anonymous-{id}"
  isAnonymous: boolean; // Whether user joined anonymously
}

interface Message {
  id: string;           // Unique message ID (UUID)
  text: string;         // Message content
  createdAt: string;    // ISO timestamp
  userId: string;       // ID of sender
  upvotes: number;      // Number of upvotes
  upvotedBy: string[];  // Array of user IDs who upvoted
}
```

**Example:**
```javascript
socket.on("room:state", (room) => {
  console.log("Room:", room.id);
  console.log("Users:", room.users.length);
  console.log("Messages:", room.messages.length);
  
  // Update your UI/store with this state
  updateRoomState(room);
});
```

**When Emitted:**
- After a user joins the room (`room:join`)
- After a message is sent (`message:send`)
- After a message is upvoted (`message:upvote`)
- After a user leaves the room (`disconnect`)

**Broadcast Scope:**
- Sent to **all** users currently in the room (including sender)

---

### room:error
**Direction:** Server → Client  
**Description:** Error occurred during room operation

**Payload:**
```typescript
{
  message: string; // Human-readable error message
}
```

**Example:**
```javascript
socket.on("room:error", (error) => {
  console.error("Room error:", error.message);
  showErrorToUser(error.message);
});
```

**Common Error Messages:**
- `"Room ID is required"`
- `"Room not found"`
- `"Invalid message"`
- `"Already upvoted"`

---

## Message Events

### message:send
**Direction:** Client → Server  
**Description:** Send a message to the current room

**Payload:**
```typescript
{
  roomId: string; // Required: Target room ID
  text: string;   // Required: Message content
}
```

**Example:**
```javascript
socket.emit("message:send", {
  roomId: "room-123",
  text: "Hello everyone!"
});
```

**Server Response:**
- Success: Emits `room:state` to all users in the room
- Error: Emits `room:error` to the requesting client

**Business Rules:**
- `roomId` is required
- `text` is required and must not be empty
- User must be in the room
- Server assigns message ID (UUID)
- Server assigns timestamp
- Server sets initial `upvotes: 0` and `upvotedBy: []`

**Validation:**
- Text length: 1-500 characters (client-side)
- Sanitization: Server should sanitize HTML/scripts (future)

---

### message:upvote
**Direction:** Client → Server  
**Description:** Upvote a message in the room

**Payload:**
```typescript
{
  roomId: string;    // Required: Target room ID
  messageId: string; // Required: Target message ID
}
```

**Example:**
```javascript
socket.emit("message:upvote", {
  roomId: "room-123",
  messageId: "550e8400-e29b-41d4-a716-446655440000"
});
```

**Server Response:**
- Success: Emits `room:state` to all users in the room
- Error: Emits `room:error` to the requesting client

**Business Rules:**
- `roomId` and `messageId` are required
- User must be in the room
- User can only upvote once per message
- Server increments `upvotes` count
- Server adds user ID to `upvotedBy` array

**Error Cases:**
- Room not found
- Message not found
- User already upvoted this message

---

## Client Implementation Example

### Setup

```typescript
import { io } from "socket.io-client";

const socket = io("http://localhost:4000", {
  transports: ["websocket", "polling"],
  reconnection: true,
});

// Connection listeners
socket.on("connect", () => {
  console.log("Connected:", socket.id);
});

socket.on("disconnect", (reason) => {
  console.log("Disconnected:", reason);
});

socket.on("connect_error", (error) => {
  console.error("Connection error:", error);
});

// Room state listener
socket.on("room:state", (room) => {
  // Update your UI/store
  updateRoomState(room);
});

// Error listener
socket.on("room:error", (error) => {
  showError(error.message);
});
```

### Join Room

```typescript
function joinRoom(roomId: string, displayName?: string) {
  socket.emit("room:join", { roomId, displayName });
}

// Named join
joinRoom("room-123", "Alice");

// Anonymous join
joinRoom("room-123");
```

### Send Message

```typescript
function sendMessage(roomId: string, text: string) {
  if (!text.trim()) return;
  
  socket.emit("message:send", {
    roomId,
    text: text.trim()
  });
}

sendMessage("room-123", "Hello world!");
```

### Upvote Message

```typescript
function upvoteMessage(roomId: string, messageId: string) {
  socket.emit("message:upvote", { roomId, messageId });
}

upvoteMessage("room-123", "550e8400-e29b-41d4-a716-446655440000");
```

---

## Server Implementation Example

### Setup

```javascript
import { Server } from "socket.io";

const io = new Server(httpServer, {
  cors: { origin: "*" }
});

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);
  
  handleRoomJoin(socket);
  handleMessageSend(socket);
  handleMessageUpvote(socket);
  handleDisconnect(socket);
});
```

### Handle Join

```javascript
function handleRoomJoin(socket) {
  socket.on("room:join", ({ roomId, displayName }) => {
    if (!roomId) {
      socket.emit("room:error", { message: "Room ID is required" });
      return;
    }

    socket.join(roomId);
    const room = roomService.joinRoom(roomId, socket.id, displayName);
    
    // Broadcast to all in room
    io.to(roomId).emit("room:state", room);
  });
}
```

### Handle Send

```javascript
function handleMessageSend(socket) {
  socket.on("message:send", ({ roomId, text }) => {
    if (!roomId || !text) {
      socket.emit("room:error", { message: "Invalid message" });
      return;
    }

    try {
      const room = roomService.sendMessage(roomId, socket.id, text);
      io.to(roomId).emit("room:state", room);
    } catch (error) {
      socket.emit("room:error", { message: error.message });
    }
  });
}
```

### Handle Upvote

```javascript
function handleMessageUpvote(socket) {
  socket.on("message:upvote", ({ roomId, messageId }) => {
    if (!roomId || !messageId) {
      socket.emit("room:error", { message: "Invalid upvote request" });
      return;
    }

    try {
      const room = roomService.upvoteMessage(roomId, messageId, socket.id);
      io.to(roomId).emit("room:state", room);
    } catch (error) {
      socket.emit("room:error", { message: error.message });
    }
  });
}
```

### Handle Disconnect

```javascript
function handleDisconnect(socket) {
  socket.on("disconnect", () => {
    const rooms = Array.from(socket.rooms);
    rooms.forEach((roomId) => {
      if (roomId !== socket.id) {
        const room = roomService.leaveRoom(roomId, socket.id);
        if (room) {
          io.to(roomId).emit("room:state", room);
        }
      }
    });
  });
}
```

---

## Testing with Socket.IO Client

### Install CLI Tool

```bash
npm install -g socket.io-client-cli
```

### Connect and Test

```bash
# Connect to server
sioc http://localhost:4000

# Join room
emit room:join {"roomId":"test","displayName":"TestUser"}

# Send message
emit message:send {"roomId":"test","text":"Hello"}

# Upvote message (use message ID from room:state)
emit message:upvote {"roomId":"test","messageId":"<uuid>"}
```

---

## Future Event Extensions (v1+)

### Typing Indicators

```typescript
// Client → Server
socket.emit("user:typing", { roomId: "room-123" });
socket.emit("user:stop-typing", { roomId: "room-123" });

// Server → Client
socket.on("user:typing", (userId) => {
  // Show "User is typing..."
});
```

### Message Editing

```typescript
socket.emit("message:edit", {
  roomId: "room-123",
  messageId: "uuid",
  newText: "Updated message"
});
```

### Message Deletion

```typescript
socket.emit("message:delete", {
  roomId: "room-123",
  messageId: "uuid"
});
```

### Private Messages

```typescript
socket.emit("message:private", {
  recipientId: "socket-id",
  text: "Private message"
});
```

### Reactions

```typescript
socket.emit("message:react", {
  roomId: "room-123",
  messageId: "uuid",
  emoji: "👍"
});
```

---

## Error Handling Best Practices

### Client-Side

1. **Always listen for errors:**
   ```typescript
   socket.on("room:error", handleError);
   ```

2. **Validate before emit:**
   ```typescript
   if (!roomId || !text.trim()) {
     showLocalError("Invalid input");
     return;
   }
   socket.emit("message:send", { roomId, text });
   ```

3. **Handle connection states:**
   ```typescript
   if (!socket.connected) {
     showError("Not connected to server");
     return;
   }
   ```

### Server-Side

1. **Validate all inputs:**
   ```javascript
   if (!roomId || typeof roomId !== "string") {
     socket.emit("room:error", { message: "Invalid room ID" });
     return;
   }
   ```

2. **Use try-catch:**
   ```javascript
   try {
     const room = roomService.upvoteMessage(...);
     io.to(roomId).emit("room:state", room);
   } catch (error) {
     socket.emit("room:error", { message: error.message });
   }
   ```

3. **Sanitize inputs:**
   ```javascript
   const sanitizedText = sanitize(text);
   ```

---

## Performance Considerations

### Current Implementation (v0)
- Full `room:state` broadcast on every change
- Simple but not optimized for large rooms

### Future Optimizations (v1+)

**Incremental Updates:**
```typescript
// Instead of full room:state
socket.emit("message:new", message);
socket.emit("message:updated", { id, upvotes });
socket.emit("user:joined", user);
socket.emit("user:left", userId);
```

**Pagination:**
```typescript
socket.emit("messages:load", {
  roomId: "room-123",
  limit: 50,
  offset: 0
});
```

**Compression:**
```javascript
const io = new Server(httpServer, {
  perMessageDeflate: true
});
```

---

## Rate Limiting (Future)

Prevent abuse:

```javascript
const rateLimiter = new Map();

socket.on("message:send", (payload) => {
  const count = rateLimiter.get(socket.id) || 0;
  
  if (count > 10) {
    socket.emit("room:error", {
      message: "Rate limit exceeded. Please slow down."
    });
    return;
  }
  
  rateLimiter.set(socket.id, count + 1);
  setTimeout(() => rateLimiter.delete(socket.id), 60000);
  
  // Process message...
});
```

---

## Versioning

API Version: **v0**

Breaking changes will increment the version. Consider adding version to connection:

```typescript
const socket = io("http://localhost:4000", {
  query: { apiVersion: "v0" }
});
```
