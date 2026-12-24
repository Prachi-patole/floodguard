import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import DashboardLayout from './layouts/DashboardLayout';
import IncidentDetails from './pages/IncidentDetails';
import PriorityAlerts from './pages/PriorityAlerts';
import AuditLog from './pages/AuditLog';
import Profile from './pages/Profile';
import ExportReports from './pages/ExportReports';
import Overview from './pages/Overview';
import Incidents from './pages/Incidents';
import Monitoring from './pages/Monitoring';
import Home from './pages/Home';
import Auth from './pages/Auth';
import Safety from './pages/Safety';
import Dashboard from './pages/Dashboard';
import { MapPage } from './pages/FloodMap';
import { Report } from './pages/ReportIncident';
import Manage from './pages/ManagePanel';
export default function App() {
  const { user } = useAuth();
  return <BrowserRouter><Routes><Route element={<MainLayout />}>
    <Route path="/" element={<Home />} />
    <Route path="/map" element={<MapPage user={user} />} />
    <Route path="/safety" element={<Safety />} />
    <Route path="/login" element={<Auth key="in" />} />
    <Route path="/register" element={<Auth key="up" register />} />
    <Route element={<DashboardLayout roles={['citizen']} />}>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/report" element={<Report />} />
    </Route>
    <Route element={<DashboardLayout roles={['admin', 'coordinator']} />}>
      <Route path="/manage" element={<Manage user={user} />} />
      <Route path="/alerts" element={<PriorityAlerts />} />
    </Route>
    <Route element={<DashboardLayout roles={['citizen', 'admin', 'coordinator']} />}>
      <Route path="/overview" element={<Overview />} />
      <Route path="/incidents" element={<Incidents />} />
      <Route path="/activity" element={<AuditLog />} />
      <Route path="/monitoring" element={<Monitoring />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/incidents/:id" element={<IncidentDetails />} />
    </Route>
    <Route element={<DashboardLayout roles={['admin']} />}>
      <Route path="/export" element={<ExportReports />} />
      <Route path="/audit" element={<AuditLog />} />
    </Route>
    <Route path="*" element={<Navigate to="/" />} />
  </Route></Routes></BrowserRouter>;
}
