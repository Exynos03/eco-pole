"use client";

/**
 * Displays the list of users currently in the room
 */

import { useChatStore } from "@/lib/chat/store";

export function UserList() {
  const { users, currentUser } = useChatStore();

  return (
    <div className="w-64 border-l border-gray-200 bg-gray-50">
      <div className="p-4 border-b border-gray-200">
        <h3 className="font-semibold text-gray-700 text-sm">
          Online Users ({users.length})
        </h3>
      </div>

      <div className="p-4 space-y-2 overflow-y-auto h-full">
        {users.map((user) => {
          const isCurrentUser = user.id === currentUser?.id;

          return (
            <div
              key={user.id}
              className={`flex items-center gap-3 p-2 rounded-lg transition ${
                isCurrentUser ? "bg-blue-100" : "hover:bg-gray-100"
              }`}
            >
              {/* Avatar */}
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                {user.displayName.charAt(0).toUpperCase()}
              </div>

              {/* User info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-700 truncate">
                  {user.displayName}
                  {isCurrentUser && (
                    <span className="text-xs text-blue-600 ml-1">(You)</span>
                  )}
                </p>
                {user.isAnonymous && (
                  <p className="text-xs text-gray-400">Anonymous</p>
                )}
              </div>

              {/* Online indicator */}
              <div className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0" />
            </div>
          );
        })}

        {users.length === 0 && (
          <div className="text-center text-gray-400 text-sm py-8">
            No users online
          </div>
        )}
      </div>
    </div>
  );
}
