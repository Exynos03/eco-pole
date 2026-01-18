# EcoPole Setup Guide

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- Your separate Node.js Socket.IO backend server

## Backend Server Setup

### 1. Update Your Socket Manager

Your current SocketManager needs to emit `room:state` events. Here's the recommended enhancement:

**Create RoomService.js:**

```javascript
// services/RoomService.js
export default class RoomService {
  constructor() {
    // In-memory store: Map<roomId, RoomState>
    this.rooms = new Map();
  }

  joinRoom(roomId, socketId, displayName) {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, {
        id: roomId,
        users: [],
        messages: [],
      });
    }

    const room = this.rooms.get(roomId);
    
    // Check if user already in room
    const existingUser = room.users.find((u) => u.id === socketId);
    if (!existingUser) {
      const user = {
        id: socketId,
        displayName: displayName || `Anonymous-${socketId.slice(0, 4)}`,
        isAnonymous: !displayName,
      };
      room.users.push(user);
    }

    return room;
  }

  sendMessage(roomId, userId, text) {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error("Room not found");
    }

    const message = {
      id: crypto.randomUUID(),
      text,
      createdAt: new Date().toISOString(),
      userId,
      upvotes: 0,
      upvotedBy: [],
    };

    room.messages.push(message);
    return room;
  }

  upvoteMessage(roomId, messageId, userId) {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error("Room not found");
    }

    const message = room.messages.find((m) => m.id === messageId);
    if (!message) {
      throw new Error("Message not found");
    }

    // Check if user already upvoted
    if (message.upvotedBy.includes(userId)) {
      throw new Error("Already upvoted");
    }

    message.upvotes += 1;
    message.upvotedBy.push(userId);

    return room;
  }

  leaveRoom(roomId, socketId) {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    room.users = room.users.filter((u) => u.id !== socketId);

    // Delete room if empty
    if (room.users.length === 0) {
      this.rooms.delete(roomId);
      return null;
    }

    return room;
  }
}
```

**Update SocketManager.js:**

```javascript
import { Server } from "socket.io";
import RoomService from "./services/RoomService.js";

export default class SocketManager {
  constructor(httpServer) {
    this.io = new Server(httpServer, {
      cors: {
        origin: process.env.CORS_ORIGIN || "*",
      },
    });

    this.roomService = new RoomService();
    this.registerEvents();
  }

  registerEvents() {
    this.io.on("connection", (socket) => {
      console.log("🔌 Socket connected:", socket.id);

      this.handleJoinRoom(socket);
      this.handleSendMessage(socket);
      this.handleUpvoteMessage(socket);
      this.handleDisconnect(socket);
    });
  }

  handleJoinRoom(socket) {
    socket.on("room:join", ({ roomId, displayName }) => {
      if (!roomId) {
        socket.emit("room:error", { message: "Room ID is required" });
        return;
      }

      try {
        socket.join(roomId);
        const room = this.roomService.joinRoom(roomId, socket.id, displayName);
        
        // Broadcast updated room state to ALL users in room
        this.io.to(roomId).emit("room:state", room);
        
        console.log(`✅ User ${socket.id} joined room ${roomId}`);
      } catch (error) {
        socket.emit("room:error", { message: error.message });
      }
    });
  }

  handleSendMessage(socket) {
    socket.on("message:send", ({ roomId, text }) => {
      if (!roomId || !text) {
        socket.emit("room:error", { message: "Invalid message" });
        return;
      }

      try {
        const room = this.roomService.sendMessage(roomId, socket.id, text);
        
        // Broadcast updated room state to ALL users
        this.io.to(roomId).emit("room:state", room);
        
        console.log(`📤 Message sent in room ${roomId}`);
      } catch (error) {
        socket.emit("room:error", { message: error.message });
      }
    });
  }

  handleUpvoteMessage(socket) {
    socket.on("message:upvote", ({ roomId, messageId }) => {
      if (!roomId || !messageId) {
        socket.emit("room:error", { message: "Invalid upvote request" });
        return;
      }

      try {
        const room = this.roomService.upvoteMessage(roomId, messageId, socket.id);
        
        // Broadcast updated room state
        this.io.to(roomId).emit("room:state", room);
        
        console.log(`👍 Message ${messageId} upvoted in room ${roomId}`);
      } catch (error) {
        socket.emit("room:error", { message: error.message });
      }
    });
  }

  handleDisconnect(socket) {
    socket.on("disconnect", () => {
      console.log("❌ Socket disconnected:", socket.id);
      
      // Find and leave all rooms
      const rooms = Array.from(socket.rooms);
      rooms.forEach((roomId) => {
        if (roomId !== socket.id) {
          const room = this.roomService.leaveRoom(roomId, socket.id);
          if (room) {
            this.io.to(roomId).emit("room:state", room);
          }
        }
      });
    });
  }
}
```

### 2. Start Your Backend Server

```bash
cd your-backend-folder
npm install
node server.js  # or however you start it
```

Server should run on port 4000 (or configure via environment variable).

## Frontend Setup

### 1. Clone and Install Dependencies

```bash
cd eco-pole
npm install
```

This will install:
- Next.js
- React
- TypeScript
- Zustand
- Socket.IO Client
- Tailwind CSS

### 2. Configure Environment Variables

Copy the example file:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```bash
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
```

Update the URL to match your backend server's address.

**Important Notes:**
- Use `NEXT_PUBLIC_` prefix for client-side variables
- In production, use your deployed backend URL (e.g., `https://api.example.com`)
- Restart dev server after changing environment variables

### 3. Start Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:3000`

### 4. Navigate to Chat

Open your browser and go to:

```
http://localhost:3000/chat
```

## Testing the Setup

### Single User Test

1. Open `http://localhost:3000/chat`
2. Check connection status (should show "Connected")
3. Enter Room ID: `test-room-1`
4. Enter Display Name: `Alice` (or check "Join as Anonymous")
5. Click "Join Room"
6. You should see the chat interface
7. Type a message and send it
8. You should see your message appear

### Multi-User Test

1. Open the chat in two different browser windows (or use incognito mode)
2. Join the same room ID in both windows (e.g., `test-room-1`)
3. Use different display names (e.g., `Alice` and `Bob`)
4. Send messages from both windows
5. Messages should appear in both windows in real-time
6. Click upvote on a message from one window
7. Upvote count should update in both windows
8. Check the user list sidebar - both users should be visible

### Connection Test

1. Stop your backend server
2. Observe the connection status change to "Disconnected"
3. Try sending a message (should show error)
4. Restart backend server
5. Connection should auto-reconnect
6. Try sending a message again (should work)

## Troubleshooting

### Frontend can't connect to backend

**Symptoms:**
- Connection status shows "Disconnected"
- Console errors about Socket.IO connection

**Solutions:**
1. Check backend server is running: `curl http://localhost:4000`
2. Verify `NEXT_PUBLIC_SOCKET_URL` in `.env.local`
3. Check browser console for CORS errors
4. Ensure backend CORS allows your frontend origin
5. Try disabling browser extensions that block WebSocket

### Messages not appearing

**Symptoms:**
- Send button works but messages don't show up
- No errors in console

**Solutions:**
1. Check browser console for `room:state` events
2. Verify backend is emitting `room:state` (not just `receive-message`)
3. Check Network tab → WS → Messages to see Socket.IO traffic
4. Ensure both users are in the same room ID (case-sensitive!)

### Upvotes not working

**Symptoms:**
- Clicking upvote does nothing or shows error

**Solutions:**
1. Check if you already upvoted (can only upvote once)
2. Verify backend `message:upvote` handler exists
3. Check backend logs for errors
4. Ensure messageId is being passed correctly

### TypeScript errors

**Symptoms:**
- Red squiggly lines in VS Code
- Build fails with type errors

**Solutions:**
1. Run `npm install` to ensure all types are installed
2. Restart TypeScript server in VS Code (Cmd+Shift+P → "Restart TS Server")
3. Check `tsconfig.json` includes all necessary paths
4. Verify all imports use correct paths (e.g., `@/lib/chat/types`)

### Styling issues

**Symptoms:**
- UI looks unstyled or broken
- Tailwind classes not working

**Solutions:**
1. Ensure Tailwind is configured: check `postcss.config.mjs`
2. Restart dev server after Tailwind config changes
3. Check `globals.css` has Tailwind directives
4. Clear browser cache

## Development Tips

### Hot Reload

Next.js dev server supports hot reload. Changes to:
- React components → instant update
- Zustand store → instant update
- TypeScript types → instant update
- Tailwind classes → instant update
- Environment variables → **requires restart**

### DevTools

**React DevTools:**
- Install browser extension
- View component tree
- Check component props and state

**Redux DevTools (Zustand):**
- Install browser extension
- Zustand supports Redux DevTools
- View store state and actions

**Browser Console:**
- Socket connection logs
- Socket.IO event logs
- Client/server communication

### Debugging Socket Events

Add this to your chat page for debugging:

```typescript
useEffect(() => {
  const socket = chatSocket.getSocket();
  
  socket.onAny((event, ...args) => {
    console.log(`📡 [${event}]`, args);
  });
  
  socket.onAnyOutgoing((event, ...args) => {
    console.log(`📤 [${event}]`, args);
  });
}, []);
```

## Production Deployment

### Backend

1. Deploy to a Node.js hosting service (Railway, Render, Fly.io, etc.)
2. Set environment variables:
   - `PORT`: Server port
   - `CORS_ORIGIN`: Your frontend domain
   - `NODE_ENV=production`
3. Note the deployed URL

### Frontend (Vercel)

1. Push to GitHub
2. Connect to Vercel
3. Add environment variable:
   - `NEXT_PUBLIC_SOCKET_URL`: Your backend URL
4. Deploy

### Frontend (Self-hosted)

```bash
npm run build
npm run start
```

Set `NEXT_PUBLIC_SOCKET_URL` in production environment.

## Next Steps

After successful setup:

1. Read [ARCHITECTURE.md](./ARCHITECTURE.md) for system design
2. Read [API.md](./API.md) for event contracts
3. Customize UI styling in component files
4. Add new features (typing indicators, read receipts, etc.)
5. Add database persistence (v1)

## Support

If you encounter issues:
1. Check browser console for errors
2. Check backend server logs
3. Review Socket.IO event traffic in Network tab
4. Verify all environment variables are set correctly
5. Try the troubleshooting steps above
