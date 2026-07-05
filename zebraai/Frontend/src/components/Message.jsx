export function Message({ role, content }) {
  const isUser = role === "user";

  return (
    <div className={`w-full ${isUser ? "bg-white" : "bg-gray-50 border-y border-gray-100"}`}>
      <div className="mx-auto flex max-w-3xl gap-4 px-4 py-6 md:gap-6 md:px-6 md:py-8">
        <div className="flex shrink-0 flex-col items-center">
          {isUser ? (
            <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-xs font-semibold text-white">
              US
            </div>
          ) : (
            <div className="h-8 w-8 rounded-full bg-emerald-600 flex items-center justify-center text-xs font-semibold text-white">
              AI
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 flex flex-col justify-center">
          <div className="prose prose-slate max-w-none text-gray-800 leading-relaxed break-words">
            {content}
          </div>
        </div>
      </div>
    </div>
  );
}
