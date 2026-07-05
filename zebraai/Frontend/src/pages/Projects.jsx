import { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import { FolderGit2, Key, Copy, CheckCircle2, Plus } from 'lucide-react';

export function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState(null);
  
  const api = useApi();

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const data = await api('/api/projects');
      setProjects(data.projects);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  if (loading) {
    return <div className="p-8 text-gray-500">Loading projects...</div>;
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-gray-50 p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Projects & Policies</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your workspaces and API keys.</p>
        </div>
        <button className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-500 transition-colors shadow-sm">
          <Plus size={16} /> New Project
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map(project => (
          <div key={project.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center">
                <FolderGit2 className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-gray-900">{project.name}</h3>
                <p className="text-xs text-gray-500">{project.provider} • {project.model}</p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-100 flex-1">
              <label className="text-xs font-medium text-gray-500 mb-1 block">API Key</label>
              <div className="flex items-center gap-2 bg-gray-50 rounded-md border border-gray-200 p-2">
                <Key className="h-4 w-4 text-gray-400 shrink-0" />
                <code className="text-xs text-gray-900 truncate flex-1 font-mono">
                  {project.api_key}
                </code>
                <button 
                  onClick={() => copyToClipboard(project.api_key, project.id)}
                  className="text-gray-400 hover:text-gray-900 transition-colors p-1"
                >
                  {copiedKey === project.id ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <button className="flex-1 bg-white border border-gray-300 text-gray-700 px-3 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors shadow-sm">
                Edit Policy
              </button>
              <button className="text-sm font-medium text-red-600 hover:text-red-700 px-2 py-2">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
