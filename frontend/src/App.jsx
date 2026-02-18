import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Header from './components/Header';
import RoleProtectedRoute from './components/RoleProtectedRoute';

// Pages
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import RegistrarDashboard from './pages/RegistrarDashboard';
import PropertyCreate from './pages/PropertyCreate';
import CitizenDashboard from './pages/CitizenDashboard';
import TransferRequest from './pages/TransferRequest';
import PublicSearch from './pages/PublicSearch';

function AppRoutes() {
  const { user } = useAuth();

  const homeRedirect = () => {
    if (!user) return '/login';
    if (user.role === 'superadmin') return '/admin';
    if (user.role === 'registrar') return '/registrar';
    return '/citizen';
  };

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={homeRedirect()} replace /> : <Login />} />

      <Route path="/admin" element={
        <RoleProtectedRoute allowedRoles={['superadmin']}>
          <AdminDashboard />
        </RoleProtectedRoute>
      } />

      <Route path="/registrar" element={
        <RoleProtectedRoute allowedRoles={['registrar']}>
          <RegistrarDashboard />
        </RoleProtectedRoute>
      } />

      <Route path="/registrar/create-property" element={
        <RoleProtectedRoute allowedRoles={['registrar']}>
          <PropertyCreate />
        </RoleProtectedRoute>
      } />

      <Route path="/citizen" element={
        <RoleProtectedRoute allowedRoles={['citizen']}>
          <CitizenDashboard />
        </RoleProtectedRoute>
      } />

      <Route path="/citizen/transfer" element={
        <RoleProtectedRoute allowedRoles={['citizen']}>
          <TransferRequest />
        </RoleProtectedRoute>
      } />

      <Route path="/search" element={<PublicSearch />} />

      <Route path="/" element={<Navigate to={homeRedirect()} replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1">
          <AppRoutes />
        </div>
        <footer className="bg-navy-50 border-t border-gov-border py-4 text-center text-xs text-gov-muted">
          National Land Registry — Demo System | Not for production use
        </footer>
      </div>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { background: '#0b3d91', color: '#fff', fontSize: '14px' },
          success: { style: { background: '#166534' } },
          error: { style: { background: '#991b1b' } },
        }}
      />
    </AuthProvider>
  );
}
