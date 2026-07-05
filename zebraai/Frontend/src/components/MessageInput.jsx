import { ArrowUp } from "lucide-react";
import { useState, useRef, useEffect } from "react";

export function MessageInput({ onSendMessage }) {
  const [input, setInput] = useState("");
  const textareaRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendMessage(input);
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  return (
    <div className="w-full bg-white pt-2 pb-6 px-4 md:px-0">
      <div className="mx-auto max-w-3xl">
        <form
          onSubmit={handleSubmit}
          className="relative flex w-full items-center overflow-hidden rounded-2xl bg-gray-100 focus-within:ring-1 focus-within:ring-gray-300 border border-transparent shadow-sm"
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message AI..."
            className="w-full resize-none bg-transparent py-4 pl-4 pr-12 text-gray-900 outline-none placeholder:text-gray-500 max-h-[200px] min-h-[56px] overflow-y-auto"
            rows={1}
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-lg bg-black text-white transition-colors hover:bg-gray-800 disabled:bg-gray-300 disabled:text-gray-500 disabled:opacity-50"
          >
            <ArrowUp size={20} strokeWidth={2.5} />
          </button>
        </form>
        <div className="mt-2 text-center text-xs text-gray-500">
          AI can make mistakes. Consider verifying important information.
        </div>
      </div>
    </div>
  );
}
