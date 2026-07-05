import { CheckCircle2, XCircle, AlertCircle, EyeOff } from 'lucide-react';

export function StatusBadge({ decision }) {
  switch (decision) {
    case 'allow':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
          <CheckCircle2 size={12} /> Allow
        </span>
      );
    case 'block':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2 py-1 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/10">
          <XCircle size={12} /> Block
        </span>
      );
    case 'redact':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-50 px-2 py-1 text-xs font-medium text-yellow-800 ring-1 ring-inset ring-yellow-600/20">
          <EyeOff size={12} /> Redact
        </span>
      );
    case 'escalate':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-2 py-1 text-xs font-medium text-purple-700 ring-1 ring-inset ring-purple-700/10">
          <AlertCircle size={12} /> Escalate
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-50 px-2 py-1 text-xs font-medium text-gray-600 ring-1 ring-inset ring-gray-500/10">
          {decision}
        </span>
      );
  }
}
