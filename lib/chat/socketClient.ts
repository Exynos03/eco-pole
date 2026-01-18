/**
 * Socket.IO client for chat functionality
 * Simplified to match backend implementation
 */

import { io, Socket } from "socket.io-client";
import type { Message, User } from "./types";

// Socket URL from environment or default
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000";

let socket: Socket | null = null;

/**
 * Initialize and connect to socket server
 */
export function connectSocket(): Socket {
  if (socket?.connected) {
    return socket;
  }

  socket = io(SOCKET_URL, {
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5,
  });

  // Log connection events
  socket.on("connect", () => {
    console.log("✅ Socket connected:", socket?.id);
  });

  socket.on("disconnect", (reason) => {
    console.log("❌ Socket disconnected:", reason);
  });

  socket.on("connect_error", (error) => {
    console.error("🚨 Socket connection error:", error);
  });

  return socket;
}

/**
 * Disconnect socket
 */
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

/**
 * Get socket instance
 */
export function getSocket(): Socket | null {
  return socket;
}

/**
 * Check if socket is connected
 */
export function isSocketConnected(): boolean {
  return socket?.connected ?? false;
}

/**
 * Join a chat room
 * Backend expects: { roomId }
 */
export function joinRoom(roomId: string) {
  if (!socket) {
    console.error("Socket not initialized");
    return;
  }
  socket.emit("join-room", { roomId });
  console.log("📤 Emitted join-room:", roomId);
}

/**
 * Send a message to the room
 * Backend expects: { roomId, message }
 */
export function sendMessage(roomId: string, message: string) {
  if (!socket) {
    console.error("Socket not initialized");
    return;
  }
  socket.emit("send-message", { roomId, message });
  console.log("📤 Emitted send-message:", { roomId, message });
}

/**
 * Listen for new user joined
 * Backend emits: { userId }
 */
export function onUserJoined(callback: (data: User) => void) {
  if (!socket) return () => {};
  socket.on("user-joined", callback);
  return () => socket?.off("user-joined", callback);
}

/**
 * Listen for incoming messages
 * Backend emits: { id, roomId, message, senderId, createdAt }
 */
export function onReceiveMessage(callback: (data: Message) => void) {
  if (!socket) return () => {};
  socket.on("receive-message", callback);
  return () => socket?.off("receive-message", callback);
}

/**
 * Listen for connection status changes
 */
export function onConnectionChange(callback: (connected: boolean) => void) {
  if (!socket) return () => {};

  const handleConnect = () => callback(true);
  const handleDisconnect = () => callback(false);

  socket.on("connect", handleConnect);
  socket.on("disconnect", handleDisconnect);

  return () => {
    socket?.off("connect", handleConnect);
    socket?.off("disconnect", handleDisconnect);
  };
}
