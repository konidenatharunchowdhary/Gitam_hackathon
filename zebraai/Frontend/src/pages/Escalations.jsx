import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import { Shield, Check, X, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export function Escalations() {
  const [escalations, setEscalations] = useState([]);
  const [loading, setLoading] = useState(true);
  const api = useApi();

  useEffect(() => {
    fetchEscalations();
  }, []);

  const fetchEscalations = async () => {
    try {
      const data = await api('/api/dashboard/escalations?status=pending');
      setEscalations(data.escalations);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (id, decision) => {
    try {
      await api(`/api/dashboard/escalations/${id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ decision })
      });
      // Remove from list
      setEscalations(prev => prev.filter(e => e.id !== id));
    } catch (err) {
      console.error(err);
      alert('Failed to resolve escalation');
    }
  };

  if (loading) {
    return <div className="p-8 text-gray-500">Loading escalations...</div>;
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-gray-50 p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Escalation Queue</h1>
        <p className="text-sm text-gray-500 mt-1">Review and approve sensitive requests held by the policy engine.</p>
      </div>

      {escalations.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <Shield className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">All clear!</h3>
          <p className="text-gray-500 mt-2">No pending escalations require your attention.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {escalations.map(esc => (
            <div key={esc.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="border-b border-gray-200 bg-gray-50 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex items-center justify-center h-10 w-10 rounded-full bg-purple-100 text-purple-700">
                    <Clock size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">{esc.project_name}</h3>
                    <p className="text-xs text-gray-500">Requested {formatDistanceToNow(new Date(esc.request_time), { addSuffix: true })}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => handleResolve(esc.id, 'denied')}
                    className="flex items-center gap-2 bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors shadow-sm"
                  >
                    <X size={16} /> Deny
                  </button>
                  <button 
                    onClick={() => handleResolve(esc.id, 'approved')}
                    className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-purple-500 transition-colors shadow-sm"
                  >
                    <Check size={16} /> Approve
                  </button>
                </div>
              </div>
              <div className="p-6">
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-gray-500 mb-2">Reason for Hold</h4>
                  <p className="text-sm text-gray-900 bg-yellow-50 text-yellow-800 p-3 rounded-md border border-yellow-100">
                    {esc.reason || 'Tool call requires human approval before execution.'}
                  </p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-500 mb-2">Request Body (Preview)</h4>
                  <div className="bg-gray-900 text-gray-100 rounded-lg p-4 text-sm font-mono overflow-x-auto">
                    <pre>{JSON.stringify(esc.request_body?.messages || esc.request_body, null, 2)}</pre>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
