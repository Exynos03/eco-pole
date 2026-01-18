"use client";

/**
 * Form to join a chat room
 * Users can join anonymously or with a display name
 */

import { useState } from "react";
import { useChatStore } from "@/lib/chat/store";

export function JoinRoomForm() {
  const [roomId, setRoomId] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [joinAsAnonymous, setJoinAsAnonymous] = useState(false);
  
  const { joinRoom, connected, error, clearError } = useChatStore();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!roomId.trim()) {
      return;
    }

    // Join with name or anonymously
    const name = joinAsAnonymous ? undefined : displayName.trim() || undefined;
    console.log("joining room", roomId.trim(), name);
    joinRoom(roomId.trim(), name);
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="bg-white rounded-2xl shadow-xl p-8">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-2xl font-semibold text-gray-800">
              Join a Room
            </h2>
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  connected ? "bg-green-500" : "bg-red-500"
                }`}
              />
              <span className="text-sm text-gray-600">
                {connected ? "Connected" : "Disconnected"}
              </span>
            </div>
          </div>
          <p className="text-gray-600 text-sm">
            Enter a room ID to start chatting
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start justify-between">
            <p className="text-sm text-red-600">{error}</p>
            <button
              onClick={clearError}
              className="text-red-400 hover:text-red-600"
              aria-label="Clear error"
            >
              ✕
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="roomId"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Room ID *
            </label>
            <input
              id="roomId"
              type="text"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              placeholder="e.g., room-123"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
              required
            />
          </div>

          <div>
            <label
              htmlFor="displayName"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Display Name {joinAsAnonymous && "(Optional)"}
            </label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              disabled={joinAsAnonymous}
              className={`w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition ${
                joinAsAnonymous ? "bg-gray-100 cursor-not-allowed" : ""
              }`}
            />
          </div>

          <div className="flex items-center">
            <input
              id="anonymous"
              type="checkbox"
              checked={joinAsAnonymous}
              onChange={(e) => setJoinAsAnonymous(e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label
              htmlFor="anonymous"
              className="ml-2 text-sm text-gray-700 cursor-pointer"
            >
              Join as Anonymous
            </label>
          </div>

          <button
            type="submit"
            disabled={!connected || !roomId.trim()}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition duration-200"
          >
            Join Room
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <p className="text-xs text-gray-500 text-center">
            Room IDs are case-sensitive. Ask your host for the room ID.
          </p>
        </div>
      </div>
    </div>
  );
}
