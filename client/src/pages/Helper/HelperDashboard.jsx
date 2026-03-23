import React, { useState, useEffect, useContext, useCallback } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    CheckCircle, AlertTriangle, XCircle, Loader,
    MapPin, CheckCircle2, Clock, TrendingUp,
    Briefcase, RefreshCw, Star, Bell,
    Zap, Droplets, Wifi, Wrench, Leaf,
    UserCheck, Activity, Send, MessageSquare,
    ChefHat, Car, BookOpen
} from 'lucide-react';
import AdvancedRegistration from '../../components/AdvancedRegistration';
import ChatModal from '../../components/ChatModal';
import '../../assets/helper-dashboard.css';

const API = 'http://localhost:5001/api';

/* ── Category metadata ── */
const CAT_META = {
    electrical: { label: 'Electrical', icon: Zap, color: '#f59e0b' },
    plumbing: { label: 'Plumbing', icon: Droplets, color: '#7c3aed' },
    it: { label: 'IT Support', icon: Wifi, color: '#f97316' },
    repair: { label: 'General Repair', icon: Wrench, color: '#ef4444' },
    gardening: { label: 'Gardening', icon: Leaf, color: '#10b981' },
    cooking: { label: 'Cooking', icon: ChefHat, color: '#ec4899' },
    transport: { label: 'Transport', icon: Car, color: '#06b6d4' },
    tutoring: { label: 'Tutoring', icon: BookOpen, color: '#8b5cf6' },
    general: { label: 'General', icon: Wrench, color: '#1e5c45' },
};

const STATUS_META = {
    OPEN: { label: 'Open', color: '#8b5cf6', bg: '#f3f0ff' },
    MATCHED: { label: 'Accepted', color: '#3b82f6', bg: '#eff6ff' },
    IN_PROGRESS: { label: 'In Progress', color: '#f97316', bg: '#fff7ed' },
    COMPLETED: { label: 'Completed', color: '#10b981', bg: '#f0fdf4' },
    CANCELLED: { label: 'Cancelled', color: '#ef4444', bg: '#fef2f2' },
};

const URGENCY_COLOR = { urgent: '#ef4444', normal: '#3b82f6', flexible: '#10b981' };

function timeAgo(iso) {
    const m = Math.floor((Date.now() - new Date(iso)) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
}

/* ════════════════════════════════════════
   HELPER DASHBOARD
════════════════════════════════════════ */
export default function HelperDashboard() {
    const { user } = useContext(AuthContext);
    const routeLocation = useLocation();
    const navigate = useNavigate();

    const isVerificationRoute = routeLocation.pathname === '/helper/verification';

    /* ── Profile ── */
    const [status, setStatus] = useState('LOADING');
    const [profile, setProfile] = useState(null);
    const [isAvailable, setIsAvailable] = useState(false);
    const [showVerificationFlow, setShowVerificationFlow] = useState(isVerificationRoute);
    const [gpsLocation, setGpsLocation] = useState('Locating...');

    /* ── Real data ── */
    const [availableRequests, setAvailableRequests] = useState([]);
    const [myJobs, setMyJobs] = useState([]);
    const [helperStats, setHelperStats] = useState({ accepted: 0, inProgress: 0, completed: 0, total: 0 });
    const [accepting, setAccepting] = useState(null); // ID of request being accepted
    const [loadingData, setLoadingData] = useState(true);
    const [toast, setToast] = useState(null);
    const [chatOpen, setChatOpen] = useState(false);
    const [activeChatReq, setActiveChatReq] = useState(null);
    const [updatingStatus, setUpdatingStatus] = useState(null);

    useEffect(() => {
        setShowVerificationFlow(routeLocation.pathname === '/helper/verification');
    }, [routeLocation.pathname]);

    /* Fetch profile */
    const fetchProfile = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API}/auth/me`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (data.user?.helperProfile) {
                const p = data.user.helperProfile;
                setProfile(p);
                setStatus(p.verificationStatus || 'MISSING');
                setIsAvailable(p.isAvailable || false);
            } else { setStatus('MISSING'); }
        } catch { setStatus('MISSING'); }
    }, []);

    /* Fetch available open requests + helper job stats */
    const fetchDashboardData = useCallback(async () => {
        setLoadingData(true);
        try {
            const token = localStorage.getItem('token');
            const headers = { Authorization: `Bearer ${token}` };

            const [availRes, statsRes] = await Promise.all([
                fetch(`${API}/requests/available`, { headers }),
                fetch(`${API}/requests/helper-stats`, { headers }),
            ]);

            if (availRes.ok) {
                const d = await availRes.json();
                setAvailableRequests(d.requests || []);
            }
            if (statsRes.ok) {
                const d = await statsRes.json();
                setHelperStats(d.stats || {});
                setMyJobs(d.myJobs || []);
            }
        } catch (e) {
            console.error('Dashboard data fetch failed', e);
        } finally {
            setLoadingData(false);
        }
    }, []);

    useEffect(() => {
        fetchProfile();
        fetchDashboardData();
    }, [fetchProfile, fetchDashboardData]);

    /* GPS */
    useEffect(() => {
        if (!navigator.geolocation) { setGpsLocation('GPS Not Supported'); return; }
        navigator.geolocation.getCurrentPosition(
            async ({ coords: { latitude, longitude } }) => {
                try {
                    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
                    const data = await res.json();
                    const city = data?.address?.city || data?.address?.town || data?.address?.village || 'Unknown';
                    setGpsLocation(`${city}, ${data?.address?.state || ''}`);
                } catch { setGpsLocation(`${latitude.toFixed(2)}, ${longitude.toFixed(2)}`); }
            },
            () => setGpsLocation('GPS Access Denied'),
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    }, []);

    /* Accept a request */
    const handleAccept = async (reqId) => {
        setAccepting(reqId);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API}/requests/${reqId}/accept`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            if (res.ok) {
                showToast('✅ Request accepted! The requester will be notified.', 'success');
                fetchDashboardData(); // refresh both lists
            } else {
                showToast(data.message || 'Could not accept request.', 'error');
            }
        } catch {
            showToast('Network error. Please try again.', 'error');
        } finally {
            setAccepting(null);
        }
    };

    /* Update Status */
    const updateRequestStatus = async (reqId, newStatus) => {
        setUpdatingStatus(reqId);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API}/requests/${reqId}/status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ status: newStatus })
            });
            if (res.ok) {
                showToast(`✅ Status updated to ${newStatus}`, 'success');
                fetchDashboardData();
            } else {
                const data = await res.json();
                showToast(data.message || 'Failed to update status', 'error');
            }
        } catch (error) {
            showToast('Network error', 'error');
        } finally {
            setUpdatingStatus(null);
        }
    };

    /* Toast helper */
    const showToast = (msg, type = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3500);
    };

    /* Submit docs */
    const handleDocumentSubmit = async (data) => {
        try {
            const token = localStorage.getItem('token');
            const fd = new FormData();
            fd.append('skills', data.skills);
            fd.append('skillDetails', data.skillDetails || '');
            if (data.idFile) fd.append('idDocument', data.idFile);
            if (data.selfieFile) fd.append('selfie', data.selfieFile);
            if (data.certificateFile) fd.append('certificate', data.certificateFile);
            const res = await fetch(`${API}/auth/submit-helper-profile`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
                body: fd,
            });
            if (res.ok) {
                setStatus('PENDING');
                setShowVerificationFlow(false);
                navigate('/helper/dashboard');
            } else {
                const r = await res.json();
                alert(r.message || 'Submission failed');
            }
        } catch { alert('Error submitting documents'); }
    };

    /* Status banner */
    const renderStatus = () => {
        const map = {
            APPROVED: { cls: 'approved', icon: <CheckCircle size={20} />, text: '✅ Your account is verified — you can accept service requests!', btn: null },
            PENDING: { cls: 'pending', icon: <Loader size={20} className="spin-icon" />, text: '⏳ Documents submitted. Awaiting admin review.', btn: null },
            MISSING: { cls: 'missing', icon: <AlertTriangle size={20} />, text: '⚠️ Profile incomplete — upload skills & documents to get started.', btn: 'Start Verification' },
            REJECTED: { cls: 'rejected', icon: <XCircle size={20} />, text: '❌ Documents rejected. Please re-upload valid documents.', btn: 'Re-upload Documents' },
            LOADING: { cls: 'pending', icon: <Loader size={20} className="spin-icon" />, text: 'Loading your profile…', btn: null },
        };
        const s = map[status] || map.LOADING;
        return (
            <div className={`hd-status ${s.cls}`}>
                {s.icon}
                <span>{s.text}</span>
                {s.btn && (
                    <button className="hd-status-btn" onClick={() => setShowVerificationFlow(true)}>
                        {s.btn}
                    </button>
                )}
            </div>
        );
    };

    /* Verification overlay */
    if (showVerificationFlow) {
        return (
            <div className="hd-wrap">
                <button className="hd-back-btn" onClick={() => navigate('/helper/dashboard')}>
                    ← Back to Dashboard
                </button>
                <AdvancedRegistration onComplete={handleDocumentSubmit} />
            </div>
        );
    }

    const skills = profile?.skills
        ? profile.skills.split(',').map(s => s.trim()).filter(Boolean)
        : [];

    // Group myJobs by status for the "Today's tasks" panel
    // Show all non-cancelled jobs in the active jobs panel
    const todayJobs = myJobs.filter(j => j.status !== 'CANCELLED');

    return (
        <div className="hd-layout">

            {/* Toast */}
            {toast && (
                <div className={`hd-toast ${toast.type}`}>{toast.msg}</div>
            )}

            {/* ══ LEFT + MIDDLE ══ */}
            <div className="hd-middle">

                {/* Status banner */}
                {renderStatus()}

                {/* ── Real Stat Cards ── */}
                <div className="hd-cards-row">
                    {[
                        { color: '#7c3aed', label: 'Jobs Accepted', val: helperStats.accepted, icon: Briefcase, sub: 'Awaiting your work' },
                        { color: '#0e9f84', label: 'In Progress', val: helperStats.inProgress, icon: Activity, sub: 'Currently active' },
                        { color: '#f97316', label: 'Completed', val: helperStats.completed, icon: CheckCircle2, sub: 'Successfully done' },
                    ].map((c, i) => {
                        const Icon = c.icon;
                        return (
                            <div key={i} className="hd-card" style={{ background: c.color }}>
                                <div className="hd-card-top">
                                    <div className="hd-card-icon-wrap">
                                        <Icon size={20} />
                                    </div>
                                    <button className="hd-card-more" onClick={fetchDashboardData}>
                                        <RefreshCw size={14} />
                                    </button>
                                </div>
                                <h3 className="hd-card-title">{c.label}</h3>
                                <div className="hd-card-big-val">{loadingData ? '…' : c.val}</div>
                                <div className="hd-card-meta">{c.sub}</div>
                            </div>
                        );
                    })}
                </div>

                {/* ── Bottom two-column ── */}
                <div className="hd-bottom-grid">

                    {/* ── Open Requests (available to accept) ── */}
                    <div className="hd-panel">
                        <div className="hd-panel-header">
                            <h4 className="hd-panel-title">Open Requests Near You</h4>
                            <button className="hd-refresh-mini" onClick={fetchDashboardData} title="Refresh">
                                <RefreshCw size={13} />
                            </button>
                        </div>

                        {loadingData && (
                            <div className="hd-empty-state">
                                <Loader size={20} className="spin-icon" /> Loading requests…
                            </div>
                        )}

                        {!loadingData && availableRequests.length === 0 && (
                            <div className="hd-empty-state">
                                🎉 No open requests right now. Check back soon!
                            </div>
                        )}

                        <div className="hd-tasks">
                            {availableRequests.slice(0, 5).map(req => {
                                const cat = CAT_META[req.category] || CAT_META.general;
                                const Icon = cat.icon;
                                return (
                                    <div key={req.id} className="hd-task hd-open-req" style={{ '--cat-color': cat.color }}>
                                        <div className="hd-req-icon" style={{ background: `${cat.color}18`, color: cat.color }}>
                                            <Icon size={15} />
                                        </div>
                                        <div className="hd-task-info">
                                            <span className="hd-task-label">{req.title}</span>
                                            <span className="hd-task-cat">
                                                {cat.label} · <span style={{ color: URGENCY_COLOR[req.urgency] }}>{req.urgency}</span> · {timeAgo(req.createdAt)}
                                            </span>
                                        </div>
                                        {status === 'APPROVED' ? (
                                            <button
                                                className="hd-accept-btn"
                                                onClick={() => handleAccept(req.id)}
                                                disabled={accepting === req.id}
                                            >
                                                {accepting === req.id ? <Loader size={13} className="spin-icon" /> : 'Accept'}
                                            </button>
                                        ) : (
                                            <span className="hd-req-locked" title="Get verified to accept requests">🔒</span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* ── My Accepted Jobs + Profile ── */}
                    <div className="hd-panel">
                        <h4 className="hd-panel-title">My Active Jobs</h4>

                        {todayJobs.length === 0 && !loadingData && (
                            <div className="hd-empty-state" style={{ marginBottom: '1rem' }}>
                                No active jobs. Accept a request above!
                            </div>
                        )}

                        <div className="hd-tasks">
                            {todayJobs.slice(0, 4).map(job => {
                                const cat = CAT_META[job.category] || CAT_META.general;
                                const sm = STATUS_META[job.status] || STATUS_META.MATCHED;
                                const Icon = cat.icon;
                                return (
                                    <div key={job.id} className="hd-task" style={{ '--cat-color': cat.color }}>
                                        <div className="hd-req-icon" style={{ background: `${cat.color}18`, color: cat.color }}>
                                            <Icon size={15} />
                                        </div>
                                        <div className="hd-task-info">
                                            <span className="hd-task-label">{job.title}</span>
                                            <span className="hd-task-cat">By {job.requester?.name} · {timeAgo(job.updatedAt)}</span>
                                        </div>
                                        <div className="hd-task-actions" style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                            <button
                                                className="hd-action-btn-mini chat"
                                                onClick={() => {
                                                    setActiveChatReq(job);
                                                    setChatOpen(true);
                                                }}
                                                style={{ width: '28px', height: '28px', borderRadius: '50%' }}
                                            >
                                                <MessageSquare size={14} />
                                            </button>
                                            <span className="hd-job-status" style={{ color: sm.color, background: sm.bg, fontSize: '0.6rem' }}>
                                                {sm.label}
                                            </span>
                                            {job.status === 'MATCHED' && (
                                                <button
                                                    className="hd-action-btn-mini primary"
                                                    onClick={() => updateRequestStatus(job.id, 'IN_PROGRESS')}
                                                    disabled={updatingStatus === job.id}
                                                >
                                                    Start
                                                </button>
                                            )}
                                            {job.status === 'IN_PROGRESS' && (
                                                <button
                                                    className="hd-action-btn-mini success"
                                                    onClick={() => updateRequestStatus(job.id, 'COMPLETED')}
                                                    disabled={updatingStatus === job.id}
                                                >
                                                    Done
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Profile Card */}
                        <div className="hd-profile-card">
                            <div className="hd-profile-card-info">
                                <div className="hd-profile-card-name">{user?.name}</div>
                                <div className="hd-profile-card-role">
                                    {status === 'APPROVED' ? (
                                        <span style={{ color: '#10b981' }}>✅ Verified Helper</span>
                                    ) : (
                                        <span style={{ color: '#f59e0b' }}>⏳ Pending Verification</span>
                                    )}
                                </div>
                                <div className="hd-profile-card-loc">
                                    <MapPin size={12} /> {gpsLocation}
                                </div>
                                <div className="hd-skills-row">
                                    {skills.slice(0, 3).map((s, i) => (
                                        <span key={i} className="hd-skill-chip">{s}</span>
                                    ))}
                                    {skills.length === 0 && (
                                        <span className="hd-skill-chip muted">No skills set</span>
                                    )}
                                </div>
                            </div>
                            <div className="hd-illus">🧑‍🔧</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ══ RIGHT — Schedule (My Accepted Jobs Timeline) ══ */}
            <div className="hd-right">
                <div className="hd-right-header">
                    <h4>My Jobs</h4>
                    <button className="hd-notif-btn"><Bell size={16} /></button>
                </div>

                {myJobs.length === 0 && !loadingData && (
                    <div className="hd-empty-state" style={{ padding: '2rem 1rem' }}>
                        No jobs yet. Accept an open request!
                    </div>
                )}

                <div className="hd-calendar-list">
                    {myJobs.map(job => {
                        const cat = CAT_META[job.category] || CAT_META.general;
                        const sm = STATUS_META[job.status] || STATUS_META.MATCHED;
                        return (
                            <div key={job.id} className="hd-cal-event" style={{ '--ev-color': cat.color }}>
                                <span className="hd-cal-time">{new Date(job.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                                <div className="hd-cal-bar"></div>
                                <div className="hd-cal-info">
                                    <div className="hd-cal-cat" style={{ color: cat.color }}>{cat.label}</div>
                                    <div className="hd-cal-title">{job.title}</div>
                                    <div className="hd-cal-footer" style={{ fontSize: '0.68rem', marginTop: 8, display: 'flex', gap: '8px', alignItems: 'center' }}>
                                        <span style={{ color: sm.color, background: sm.bg, padding: '2px 7px', borderRadius: 10, fontWeight: 700, fontSize: '0.6rem' }}>
                                            {sm.label}
                                        </span>

                                        <button
                                            className="hd-action-btn-mini chat"
                                            onClick={() => {
                                                setActiveChatReq(job);
                                                setChatOpen(true);
                                            }}
                                            title="Chat with Requester"
                                            style={{ width: '24px', height: '24px', borderRadius: '50%' }}
                                        >
                                            <MessageSquare size={13} />
                                        </button>

                                        {job.status === 'MATCHED' && (
                                            <button
                                                className="hd-action-btn-mini primary"
                                                onClick={() => updateRequestStatus(job.id, 'IN_PROGRESS')}
                                                disabled={updatingStatus === job.id}
                                            >
                                                Start
                                            </button>
                                        )}

                                        {job.status === 'IN_PROGRESS' && (
                                            <button
                                                className="hd-action-btn-mini success"
                                                onClick={() => updateRequestStatus(job.id, 'COMPLETED')}
                                                disabled={updatingStatus === job.id}
                                            >
                                                Done
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Total stats summary */}
                {helperStats.total > 0 && (
                    <div className="hd-stats-summary">
                        <div className="hd-sum-item">
                            <TrendingUp size={14} />
                            <span>{helperStats.total} Total Jobs</span>
                        </div>
                        <div className="hd-sum-item">
                            <Star size={14} />
                            <span>{helperStats.completed} Completed</span>
                        </div>
                    </div>
                )}
            </div>
            {/* ── Chat Modal ── */}
            {activeChatReq && (
                <ChatModal
                    isOpen={chatOpen}
                    onClose={() => setChatOpen(false)}
                    requestId={activeChatReq.id}
                    requestTitle={activeChatReq.title}
                    currentUser={user}
                />
            )}
        </div>
    );
}
