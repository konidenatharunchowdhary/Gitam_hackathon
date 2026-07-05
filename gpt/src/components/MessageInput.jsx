import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2 } from 'lucide-react';

export function MessageInput({ onSendMessage, isLoading }) {
  const [input, setInput] = useState('');
  const textareaRef = useRef(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="w-full bg-white pt-2 pb-6 border-t border-gray-100">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <form onSubmit={handleSubmit} className="relative flex flex-col w-full flex-grow rounded-xl border border-gray-300 bg-white shadow-sm focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-blue-500 overflow-hidden">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Send a message..."
            className="m-0 w-full resize-none border-0 bg-transparent py-3.5 pr-12 pl-4 focus:ring-0 focus-visible:ring-0 outline-none max-h-[200px]"
            rows={1}
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-2 bottom-2 rounded-lg p-1.5 text-white bg-blue-600 transition-colors disabled:bg-gray-300 disabled:text-gray-500 hover:bg-blue-700"
          >
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </form>
        <div className="text-center text-xs text-gray-400 mt-2">
          Demo Chat UI powered by warz connect.
        </div>
      </div>
    </div>
  );
}
