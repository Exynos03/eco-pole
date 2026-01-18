"use client";

/**
 * Main chat interface
 * Displays messages, users, and input controls
 */

import { useChatStore } from "@/lib/chat/store";
import { MessageList } from "./MessageList";
import { MessageInput } from "./MessageInput";
import { UserList } from "./UserList";

export function ChatInterface() {
  const { roomId, leaveRoom, connected } = useChatStore();

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-white text-xl font-semibold">Room: {roomId}</h2>
            {/* <p className="text-blue-100 text-sm">
              Joined as {currentUser?.displayName || "Loading..."}
            </p> */}
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  connected ? "bg-green-400" : "bg-red-400"
                }`}
              />
              <span className="text-white text-sm">
                {connected ? "Connected" : "Disconnected"}
              </span>
            </div>
            <button
              onClick={leaveRoom}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-medium transition"
            >
              Leave Room
            </button>
          </div>
        </div>

        {/* Main content */}
        <div className="flex h-[calc(100vh-300px)]">
          {/* Messages area */}
          <div className="flex-1 flex flex-col">
            <MessageList />
            <MessageInput />
          </div>

          {/* Sidebar - User list */}
          {/* <UserList /> */}
        </div>
      </div>
    </div>
  );
}
