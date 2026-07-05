import React from 'react';
import { ShieldAlert, AlertTriangle, EyeOff, Send } from 'lucide-react';

export function Message({ message }) {
  const isUser = message.role === 'user';
  const hasError = message.error;
  const decision = message.metadata?.decision;

  return (
    <div className={`group w-full text-gray-800 ${isUser ? 'bg-white' : 'bg-gray-50 border-y border-gray-100'} py-8`}>
      <div className="flex max-w-3xl mx-auto gap-4 px-4 sm:px-6 md:gap-6">
        <div className="flex-shrink-0 flex flex-col relative items-end">
          <div className={`h-8 w-8 rounded-sm flex items-center justify-center ${isUser ? 'bg-blue-600 text-white' : 'bg-green-600 text-white'}`}>
            {isUser ? 'U' : 'AI'}
          </div>
        </div>
        <div className="relative flex w-full flex-col gap-1 md:gap-3 lg:w-[calc(100%-115px)]">
          <div className="flex flex-grow flex-col gap-3 min-h-[20px] text-base whitespace-pre-wrap">
            {message.content}
            
            {/* Display Gateway Metadata inline */}
            {decision === 'redact' && (
              <div className="mt-2 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-2 flex items-center gap-2 max-w-fit">
                <EyeOff size={14} /> warz connect: PII redacted before reaching model ({message.metadata.redaction_count} items)
              </div>
            )}

            {decision === 'escalate' && (
              <div className="mt-2 text-xs font-medium text-purple-700 bg-purple-50 border border-purple-200 rounded-md p-2 flex items-center gap-2 max-w-fit">
                <AlertTriangle size={14} /> warz connect: Request escalated for human approval. Awaiting decision...
              </div>
            )}

            {hasError && (
              <div className="mt-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-md p-3 flex flex-col gap-2">
                <div className="flex items-center gap-2 font-bold">
                  <ShieldAlert size={16} /> Blocked by warz connect
                </div>
                <div>{message.errorMsg}</div>
                {message.findings && (
                  <ul className="list-disc pl-5 text-xs opacity-90 mt-1">
                    {message.findings.map((f, i) => (
                      <li key={i}>{f.inspector}: {f.findings[0]}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
