import React, { useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext, AuthProvider } from './context/AuthContext';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import HomePage from './pages/Home/HomePage';
import DashboardLayout from './components/DashboardLayout';
import HelperDashboard from './pages/Helper/HelperDashboard';
import RequesterDashboard from './pages/Requester/RequesterDashboard';
import MyRequests from './pages/Requester/MyRequests';
import VerificationPending from './pages/Helper/VerificationPending';
import AdminDashboard from './pages/Admin/AdminDashboard';
import MessagesPage from './pages/Messages/MessagesPage';
import './assets/globals.css';

// Protected Route Wrapper
const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading } = useContext(AuthContext);
    if (loading) return <div className="loading-screen">Loading...</div>;
    if (!user) return <Navigate to="/login" replace />;
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        if (user.role === 'HELPER') return <Navigate to="/helper/dashboard" replace />;
        if (user.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
        return <Navigate to="/requester/dashboard" replace />;
    }
    return children;
};

function AppRoutes() {
    const { user } = useContext(AuthContext);

    const getDashboardRoute = (role) => {
        if (!role) return '/login';
        if (role === 'HELPER') return '/helper/dashboard';
        if (role === 'ADMIN') return '/admin/dashboard';
        return '/requester/dashboard';
    };

    return (
        <Routes>
            <Route path="/" element={user ? <Navigate to={getDashboardRoute(user.role)} replace /> : <HomePage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Helper pending screen — accessible immediately after registration */}
            <Route
                path="/helper/pending"
                element={
                    <ProtectedRoute allowedRoles={['HELPER']}>
                        <VerificationPending />
                    </ProtectedRoute>
                }
            />

            {/* Helper Dashboard */}
            <Route
                path="/helper/dashboard"
                element={
                    <ProtectedRoute allowedRoles={['HELPER']}>
                        <DashboardLayout title="Helper Dashboard">
                            <HelperDashboard />
                        </DashboardLayout>
                    </ProtectedRoute>
                }
            />

            {/* Helper Verification / Profile Upload — triggered by "New Request" button */}
            <Route
                path="/helper/verification"
                element={
                    <ProtectedRoute allowedRoles={['HELPER']}>
                        <DashboardLayout title="Verification & Profile">
                            <HelperDashboard openVerification={true} />
                        </DashboardLayout>
                    </ProtectedRoute>
                }
            />

            {/* Requester Dashboard */}
            <Route
                path="/requester/dashboard"
                element={
                    <ProtectedRoute allowedRoles={['REQUESTER']}>
                        <DashboardLayout title="Requester Dashboard">
                            <RequesterDashboard />
                        </DashboardLayout>
                    </ProtectedRoute>
                }
            />

            {/* My Requests */}
            <Route
                path="/requester/requests"
                element={
                    <ProtectedRoute allowedRoles={['REQUESTER']}>
                        <DashboardLayout title="My Requests">
                            <MyRequests />
                        </DashboardLayout>
                    </ProtectedRoute>
                }
            />

            {/* Admin Dashboard */}
            <Route
                path="/admin/dashboard"
                element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                        <DashboardLayout title="Admin Dashboard">
                            <AdminDashboard />
                        </DashboardLayout>
                    </ProtectedRoute>
                }
            />

            {/* Messages — shared by helper & requester */}
            <Route
                path="/messages"
                element={
                    <ProtectedRoute allowedRoles={['HELPER', 'REQUESTER']}>
                        <DashboardLayout title="Messages">
                            <MessagesPage />
                        </DashboardLayout>
                    </ProtectedRoute>
                }
            />

            {/* Catch-all route to prevent blank screens on unknown paths */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <AppRoutes />
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
