"use client";

/**
 * Message input component
 * Allows users to type and send messages
 */

import { useState } from "react";
import { useChatStore } from "@/lib/chat/store";

export function MessageInput() {
  const [message, setMessage] = useState("");
  const { sendMessage, connected, error, clearError } = useChatStore();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!message.trim()) {
      return;
    }

    sendMessage(message);
    setMessage("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="border-t border-gray-200 p-4">
      {error && (
        <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded-lg flex items-start justify-between">
          <p className="text-xs text-red-600">{error}</p>
          <button
            onClick={clearError}
            className="text-red-400 hover:text-red-600 text-xs"
            aria-label="Clear error"
          >
            ✕
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={
            connected ? "Type your message..." : "Connecting to server..."
          }
          disabled={!connected}
          className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition disabled:bg-gray-100 disabled:cursor-not-allowed"
          maxLength={500}
        />
        <button
          type="submit"
          disabled={!connected || !message.trim()}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition duration-200"
        >
          Send
        </button>
      </form>

      <p className="text-xs text-gray-400 mt-2">
        Press Enter to send • Shift+Enter for new line
      </p>
    </div>
  );
}
