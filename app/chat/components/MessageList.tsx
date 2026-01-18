"use client";

/**
 * Displays the list of messages with upvote functionality
 */

import { useEffect, useRef } from "react";
import { useChatStore } from "@/lib/chat/store";
import type { Message } from "@/lib/chat/types";

export function MessageList() {
  const { messages, users, currentUser, upvoteMessage } = useChatStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // const getUserName = (userId: string) => {
  //   const user = users.find((u) => u.id === userId);
  //   return user?.displayName || "Unknown";
  // };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const handleUpvote = (messageId: string) => {
    upvoteMessage(messageId);
  };

  const canUpvote = (message: Message) => {
    if (!currentUser) return false;
    return !message.upvotedBy.includes(currentUser.id);
  };

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center text-gray-400">
          <p className="text-lg mb-2">No messages yet</p>
          <p className="text-sm">Be the first to send a message!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-4">
      {messages.map((message) => {
        // const isOwnMessage = message.userId === currentUser?.id;
        const isOwnMessage = true;
        // const userName = getUserName(message.userId);
        const userName = "John Doe";
        return (
          <div
            key={message.id}
            className={`flex gap-3 ${
              isOwnMessage ? "flex-row-reverse" : "flex-row"
            }`}
          >
            {/* Avatar */}
            <div className="flex-shrink-0">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white font-semibold">
                {/* {userName.charAt(0).toUpperCase()} */}
              </div>
            </div>

            {/* Message content */}
            <div
              className={`flex-1 max-w-lg ${
                isOwnMessage ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`flex items-baseline gap-2 mb-1 ${
                  isOwnMessage ? "flex-row-reverse" : "flex-row"
                }`}
              >
                <span className="font-medium text-gray-700 text-sm">
                  {userName}
                </span>
                <span className="text-xs text-gray-400">
                  {formatTime(message.createdAt)}
                </span>
              </div>

              <div
                className={`rounded-2xl px-4 py-2 ${
                  isOwnMessage
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                <p className="text-sm break-words">{message.message}</p>
              </div>

              {/* Upvote button */}
              <div
                className={`mt-2 flex items-center gap-1 ${
                  isOwnMessage ? "justify-end" : "justify-start"
                }`}
              >
                <button
                  onClick={() => handleUpvote(message.id)}
                  disabled={!canUpvote(message)}
                  className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium transition ${
                    canUpvote(message)
                      ? "bg-gray-200 hover:bg-gray-300 text-gray-700 cursor-pointer"
                      : "bg-gray-100 text-gray-400 cursor-not-allowed"
                  }`}
                  aria-label={`Upvote message from ${userName}`}
                >
                  <span>👍</span>
                  {/* <span>{message.upvotes}</span> */}
                </button>
              </div>
            </div>
          </div>
        );
      })}
      <div ref={messagesEndRef} />
    </div>
  );
}
