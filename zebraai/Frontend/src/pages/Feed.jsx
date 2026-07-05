import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import { useSocket } from '../hooks/useSocket';
import { StatusBadge } from '../components/StatusBadge';
import { Shield, Clock, AlertTriangle, Eye, ArrowRight, Activity, Search } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export function Feed() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState(null);
  
  const api = useApi();
  const { socket, connected } = useSocket();

  // Initial fetch
  useEffect(() => {
    api('/api/dashboard/feed?limit=50')
      .then(data => {
        setLogs(data.logs);
        setLoading(false);
      })
      .catch(err => console.error(err));
  }, [api]);

  // Socket listener for real-time updates
  useEffect(() => {
    if (!socket) return;
    
    const handleNewAudit = (log) => {
      // Add new log to the top of the list, parse JSON strings if needed
      const parsedLog = {
        ...log,
        messages_preview: typeof log.messages_preview === 'string' ? JSON.parse(log.messages_preview) : log.messages_preview,
        inspection_summary: typeof log.inspection_summary === 'string' ? JSON.parse(log.inspection_summary) : log.inspection_summary
      };
      
      setLogs(prev => [parsedLog, ...prev].slice(0, 100)); // Keep max 100 on frontend feed
    };

    socket.on('audit:new', handleNewAudit);
    return () => socket.off('audit:new', handleNewAudit);
  }, [socket]);

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-8">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-semibold text-gray-900">Live Request Feed</h1>
          {connected ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
              <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse"></div> Live
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-50 px-2 py-0.5 text-xs font-medium text-yellow-800 ring-1 ring-inset ring-yellow-600/20">
              Reconnecting...
            </span>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Table List */}
        <div className={`flex-1 overflow-y-auto bg-gray-50 p-8 ${selectedLog ? 'pr-4' : ''}`}>
          <div className="bg-white rounded-xl shadow-sm ring-1 ring-gray-200 overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-3.5 pl-4 pr-3 text-left text-xs font-semibold text-gray-900 sm:pl-6">Status</th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold text-gray-900">Project</th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold text-gray-900">Time</th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold text-gray-900">Triggered Policy</th>
                  <th className="px-3 py-3.5 text-left text-xs font-semibold text-gray-900">Latency</th>
                  <th className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                    <span className="sr-only">View</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {logs.map((log) => (
                  <tr 
                    key={log.id} 
                    onClick={() => setSelectedLog(log)}
                    className={`cursor-pointer hover:bg-gray-50 transition-colors ${selectedLog?.id === log.id ? 'bg-blue-50/50' : ''}`}
                  >
                    <td className="whitespace-nowrap py-4 pl-4 pr-3 sm:pl-6">
                      <StatusBadge decision={log.decision} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900 font-medium">
                      {log.project_name}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                      {formatDistanceToNow(new Date(log.timestamp), { addSuffix: true })}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                      {log.policy_rule === 'default' ? <span className="text-gray-400 italic">None</span> : log.policy_rule}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                      {log.latency_ms}ms
                    </td>
                    <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                      <button className="text-gray-400 hover:text-gray-900"><ArrowRight size={16} /></button>
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && !loading && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-sm text-gray-500">
                      No requests yet. Send a request through the gateway to see it here.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail Panel */}
        {selectedLog && (
          <div className="w-96 shrink-0 border-l border-gray-200 bg-white overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-base font-semibold leading-6 text-gray-900">Request Details</h3>
                <button onClick={() => setSelectedLog(null)} className="text-gray-400 hover:text-gray-500">
                  <span className="sr-only">Close</span>
                  &times;
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <h4 className="text-sm font-medium text-gray-500 mb-2">Outcome</h4>
                  <StatusBadge decision={selectedLog.decision} />
                </div>

                <div>
                  <h4 className="text-sm font-medium text-gray-500 mb-2">Metadata</h4>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
                    <div>
                      <dt className="text-gray-500">Request ID</dt>
                      <dd className="font-mono text-xs text-gray-900 mt-1">{selectedLog.request_id}</dd>
                    </div>
                    <div>
                      <dt className="text-gray-500">Provider</dt>
                      <dd className="text-gray-900 mt-1">{selectedLog.provider_used}</dd>
                    </div>
                    <div>
                      <dt className="text-gray-500">Model</dt>
                      <dd className="text-gray-900 mt-1">{selectedLog.model_used}</dd>
                    </div>
                    <div>
                      <dt className="text-gray-500">Cost Estimate</dt>
                      <dd className="text-gray-900 mt-1">${selectedLog.cost_estimate?.toFixed(5) || 0}</dd>
                    </div>
                  </dl>
                </div>

                {selectedLog.inspection_summary?.findings?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-500 mb-2 text-red-600 flex items-center gap-1">
                      <AlertTriangle size={14} /> Findings
                    </h4>
                    <ul className="space-y-2">
                      {selectedLog.inspection_summary.findings.map((f, i) => (
                        <li key={i} className="text-sm bg-red-50 text-red-700 p-2 rounded-md border border-red-100">
                          <span className="font-semibold capitalize">{f.inspector}:</span> {f.findings[0]}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h4 className="text-sm font-medium text-gray-500 mb-2 flex items-center gap-1">
                    <Search size={14} /> Prompt Preview
                  </h4>
                  <div className="bg-gray-900 text-gray-100 rounded-lg p-3 text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                    {selectedLog.messages_preview?.map((m, i) => (
                      <div key={i} className="mb-2 last:mb-0">
                        <span className="text-blue-400">[{m.role}]</span> {m.content}
                      </div>
                    )) || "No prompt data"}
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
