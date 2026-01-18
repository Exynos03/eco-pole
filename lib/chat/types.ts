/**
 * Shared TypeScript types for the chat domain
 * These match the backend Socket.IO event contracts
 */

/**
 * Represents a user in a chat room
 */
export interface User {
  /** Unique user identifier (socket.id from server) */
  userId: string;
}

/**
 * Represents a chat message from backend
 */
export interface Message {
  /** Unique message identifier */
  id: string;
  /** Room ID */
  roomId: string;
  /** Message text content */
  message: string;
  /** ID of the user who sent the message */
  senderId: string;
  /** ISO timestamp when message was created */
  createdAt: string;
}

/**
 * Chat store state shape
 */
export interface ChatState {
  /** Socket connection status */
  connected: boolean;
  /** Current room ID (null if not joined) */
  roomId: string | null;
  /** Current user ID (socket.id) */
  currentUserId: string | null;
  /** List of user IDs in current room */
  userIds: string[];
  /** List of messages in current room */
  messages: Message[];
  /** Error message if any */
  error: string | null;
}
