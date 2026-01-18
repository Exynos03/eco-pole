/**
 * Zustand store for chat state management
 * Simplified to match backend functionality
 */

import { create } from "zustand";
import {
  connectSocket,
  disconnectSocket,
  getSocket,
  isSocketConnected,
  joinRoom as socketJoinRoom,
  sendMessage as socketSendMessage,
  onUserJoined,
  onReceiveMessage,
  onConnectionChange,
} from "./socketClient";
import type { ChatState, Message, User } from "./types";

/**
 * Actions available on the chat store
 */
interface ChatActions {
  /** Initialize socket connection and listeners */
  initialize: () => void;
  /** Join a room */
  joinRoom: (roomId: string) => void;
  /** Send a message to the current room */
  sendMessage: (message: string) => void;
  /** Leave the current room */
  leaveRoom: () => void;
  /** Clear error message */
  clearError: () => void;
  /** Cleanup and disconnect */
  cleanup: () => void;
}

/**
 * Combined store type
 */
type ChatStore = ChatState & ChatActions;

/**
 * Initial state
 */
const initialState: ChatState = {
  connected: false,
  roomId: null,
  currentUserId: null,
  userIds: [],
  messages: [],
  error: null,
};

/**
 * Chat store with Zustand
 */
export const useChatStore = create<ChatStore>((set, get) => ({
  ...initialState,

  initialize: () => {
    // Connect socket
    const socket = connectSocket();

    // Listen for connection changes
    onConnectionChange((connected) => {
      set({ connected });
      if (connected) {
        const socketId = getSocket()?.id;
        if (socketId) {
          set({ currentUserId: socketId });
        }
      }
    });

    // Listen for user joined events
    onUserJoined((data: User) => {
      console.log("👤 User joined:", data);
      set((state) => ({
        userIds: [...new Set([...state.userIds, data.userId])],
      }));
    });

    // Listen for incoming messages
    onReceiveMessage((message: Message) => {
      console.log("💬 Message received:", message);
      set((state) => ({
        messages: [...state.messages, message],
      }));
    });

    // Set initial connection state
    set({ 
      connected: isSocketConnected(),
      currentUserId: socket.id || null,
    });
  },

  joinRoom: (roomId: string) => {
    const { connected } = get();

    if (!connected) {
      set({ error: "Not connected to server. Please try again." });
      return;
    }

    // Clear any previous state
    set({ 
      error: null, 
      roomId,
      messages: [],
      userIds: [],
    });

    // Emit join event
    socketJoinRoom(roomId);

    // Add current user to the room
    const currentUserId = getSocket()?.id;
    if (currentUserId) {
      set((state) => ({
        currentUserId,
        userIds: [...new Set([...state.userIds, currentUserId])],
      }));
    }
  },

  sendMessage: (message: string) => {
    const { roomId, connected } = get();

    if (!connected) {
      set({ error: "Not connected to server." });
      return;
    }

    if (!roomId) {
      set({ error: "You must join a room first." });
      return;
    }

    if (!message.trim()) {
      return; // Silently ignore empty messages
    }

    // Emit send event
    socketSendMessage(roomId, message.trim());
  },

  leaveRoom: () => {
    // Disconnect and reset to initial state
    disconnectSocket();
    set({
      ...initialState,
      connected: false,
    });
  },

  clearError: () => {
    set({ error: null });
  },

  cleanup: () => {
    disconnectSocket();
    set(initialState);
  },
}));
