import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import {
    LayoutDashboard, BarChart2, ListChecks,
    Activity, Settings, LogOut, MessageSquare
} from 'lucide-react';
import '../assets/dashboard.css';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const DashboardLayout = ({ title, children }) => {
    const { user, logout } = useContext(AuthContext);
    const location = useLocation();
    const navigate = useNavigate();

    const handleNewRequest = () => {
        if (user?.role === 'HELPER') navigate('/helper/verification');
        else if (user?.role === 'ADMIN') navigate('/admin/users');
        else navigate('/requester/new-request');
    };

    const helperLinks = [
        { to: '/helper/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/helper/requests', icon: ListChecks, label: 'My Requests' },
        { to: '/messages', icon: MessageSquare, label: 'Messages' },
        { to: '/helper/earnings', icon: BarChart2, label: 'Earnings' },
        { to: '/helper/verification', icon: Activity, label: 'Verification' },
        { to: '/helper/settings', icon: Settings, label: 'Settings' },
    ];

    const requesterLinks = [
        { to: '/requester/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/requester/requests', icon: ListChecks, label: 'My Requests' },
        { to: '/messages', icon: MessageSquare, label: 'Messages' },
        { to: '/requester/settings', icon: Settings, label: 'Settings' },
    ];

    const adminLinks = [
        { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/admin/users', icon: ListChecks, label: 'Users' },
        { to: '/admin/settings', icon: Settings, label: 'Settings' },
    ];

    const getLinks = () => {
        if (user?.role === 'HELPER') return helperLinks;
        if (user?.role === 'ADMIN') return adminLinks;
        return requesterLinks;
    };

    const isActive = (path) => location.pathname.startsWith(path);

    // Today's date string
    const today = new Date().toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });

    return (
        <div className="dashboard-shell">

            {/* ═══════ LEFT SIDEBAR ═══════ */}
            <aside className="ds-sidebar">
                {/* Logo */}
                <div className="ds-logo">
                    <div className="ds-logo-icon">
                        <span></span><span></span><span></span>
                    </div>
                    <span>Match<b>.io</b></span>
                </div>

                {/* Avatar + Info */}
                <div className="ds-profile">
                    <div className="ds-avatar">
                        {user?.name?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="ds-online-dot"></div>
                    <p className="ds-name">{user?.name || 'User'}</p>
                    <p className="ds-email">{user?.email || 'user@example.com'}</p>
                </div>

                {/* Nav */}
                <nav className="ds-nav">
                    {getLinks().map(({ to, icon: Icon, label }) => (
                        <Link
                            key={to}
                            to={to}
                            className={`ds-nav-item ${isActive(to) ? 'active' : ''}`}
                        >
                            <Icon size={18} />
                            <span>{label}</span>
                        </Link>
                    ))}
                </nav>

                {/* Logout */}
                <button className="ds-logout" onClick={logout}>
                    <LogOut size={16} />
                    <span>Sign Out</span>
                </button>

                {/* Decorative blob */}
                <div className="ds-blob" aria-hidden="true"></div>
            </aside>

            {/* ═══════ MAIN CONTENT ═══════ */}
            <main className="ds-main">
                {/* Top greeting bar */}
                <div className="ds-topbar">
                    <div>
                        <h2 className="ds-greeting">Hello, {user?.name?.split(' ')[0] || 'User'} 👋</h2>
                        <p className="ds-date">Today is {today}</p>
                    </div>
                    <div className="ds-topbar-right">
                        <div className="ds-search">
                            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
                            <input placeholder="Search…" />
                        </div>
                        <button className="ds-action-btn" onClick={handleNewRequest}>+ New Request</button>
                    </div>
                </div>

                {/* Dynamic page content */}
                <div className="ds-content">
                    {children}
                </div>
            </main>
        </div>
    );
};

export default DashboardLayout;
