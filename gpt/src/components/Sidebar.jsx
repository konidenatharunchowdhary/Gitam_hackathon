import React from 'react';
import { Plus, MessageSquare, Settings } from 'lucide-react';

export function Sidebar({ onNewChat }) {
  return (
    <div className="w-[260px] bg-gray-50 flex flex-col h-full border-r border-gray-200">
      <div className="p-3">
        <button 
          onClick={onNewChat}
          className="flex w-full items-center gap-3 rounded-lg border border-gray-200 bg-white p-3 text-sm transition-colors hover:bg-gray-100 shadow-sm"
        >
          <Plus size={16} />
          New chat
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-3">
        <div className="text-xs font-semibold text-gray-500 mb-3 px-2">Recent</div>
        <div className="space-y-1">
          <button className="flex w-full items-center gap-3 rounded-lg p-3 text-sm bg-gray-200 font-medium transition-colors">
            <MessageSquare size={16} />
            Demo Chat
          </button>
        </div>
      </div>
      
      <div className="p-3 border-t border-gray-200">
        <button className="flex w-full items-center gap-3 rounded-lg p-3 text-sm text-gray-700 transition-colors hover:bg-gray-200">
          <Settings size={16} />
          Settings
        </button>
      </div>
    </div>
  );
}
