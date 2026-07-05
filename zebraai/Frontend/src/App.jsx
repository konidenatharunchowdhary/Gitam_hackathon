import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { DashboardLayout } from './components/DashboardLayout';
import { Landing } from './pages/Landing';
import { Login } from './pages/Login';
import { Feed } from './pages/Feed';
import { Projects } from './pages/Projects';
import { Escalations } from './pages/Escalations';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />

          {/* Protected Dashboard Routes */}
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<Navigate to="/dashboard/feed" replace />} />
            <Route path="feed" element={<Feed />} />
            <Route path="projects" element={<Projects />} />
            <Route path="escalations" element={<Escalations />} />
            
            {/* Placeholder for Analytics and Audit Log */}
            <Route path="analytics" element={<div className="p-8 text-gray-500">Analytics coming soon...</div>} />
            <Route path="audit" element={<div className="p-8 text-gray-500">Audit Log coming soon...</div>} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
