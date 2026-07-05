import { Plus, MessageSquare } from "lucide-react";

export function Sidebar({ isOpen, toggleSidebar }) {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/20 lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-gray-50 px-3 py-3 text-gray-900 border-r border-gray-200 transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <button className="flex w-full items-center justify-between rounded-lg hover:bg-gray-200 px-3 py-2 text-sm font-medium transition-colors">
          <span className="flex items-center gap-2">
            <Plus size={16} />
            New chat
          </span>
        </button>

        <div className="mt-6 flex-1 overflow-y-auto">
          <div className="text-xs font-semibold text-gray-500 mb-3 px-3">Recent</div>
          <div className="space-y-1">
            <button className="w-full flex items-center gap-3 rounded-lg hover:bg-gray-200 px-3 py-2 text-sm text-left truncate transition-colors text-gray-700">
              <MessageSquare size={16} className="shrink-0" />
              <span className="truncate">React Architecture Best Practices</span>
            </button>
            <button className="w-full flex items-center gap-3 rounded-lg hover:bg-gray-200 px-3 py-2 text-sm text-left truncate transition-colors text-gray-700">
              <MessageSquare size={16} className="shrink-0" />
              <span className="truncate">Explain Quantum Computing</span>
            </button>
          </div>
        </div>

        <div className="mt-auto pt-4 border-t border-gray-200">
          <button className="w-full flex items-center gap-3 rounded-lg hover:bg-gray-200 px-3 py-3 text-sm font-medium transition-colors">
            <div className="h-7 w-7 rounded-full bg-blue-600 flex items-center justify-center text-xs text-white">
              US
            </div>
            User Profile
          </button>
        </div>
      </aside>
    </>
  );
}
