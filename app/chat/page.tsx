"use client";

/**
 * Main chat page component
 * Handles room join and displays chat interface
 */

import { useEffect, useState } from "react";
import { useChatStore } from "@/lib/chat/store";
import { JoinRoomForm } from "./components/JoinRoomForm";
import { ChatInterface } from "./components/ChatInterface";

export default function ChatPage() {
  const [isClient, setIsClient] = useState(false);
  const { initialize, cleanup, roomId } = useChatStore();

  console.log(roomId);

  // Handle client-side hydration
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Initialize socket connection on mount
  useEffect(() => {
    if (isClient) {
      initialize();
      return () => cleanup();
    }
  }, [isClient, initialize, cleanup]);

  if (!isClient) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            EcoPole Live Chat
          </h1>
          <p className="text-gray-600">
            Real-time audience interaction platform
          </p>
        </header>

        {!roomId ? <JoinRoomForm /> : <ChatInterface />}
      </div>
    </div>
  );
}
