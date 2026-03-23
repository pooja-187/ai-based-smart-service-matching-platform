import React, { useState, useEffect, useRef, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import {
    Wrench, Zap, Droplets, Wifi, Leaf,
    ChefHat, Car, BookOpen,
    RefreshCw, Clock, CheckCircle2,
    XCircle, AlertCircle, Loader2,
    SlidersHorizontal, Search, Filter,
    ChevronDown, Calendar, MapPin,
    MessageSquare, Star, Bell, Send
} from 'lucide-react';
import ChatModal from '../../components/ChatModal';
import '../../assets/my-requests.css';

const API = 'http://localhost:5001/api';

/* ── Category metadata ────────────────── */
const CATEGORIES = {
    electrical: { label: 'Electrical', icon: Zap, color: '#f59e0b' },
    plumbing: { label: 'Plumbing', icon: Droplets, color: '#3b82f6' },
    it: { label: 'IT Support', icon: Wifi, color: '#8b5cf6' },
    repair: { label: 'General Repair', icon: Wrench, color: '#ef4444' },
    gardening: { label: 'Gardening', icon: Leaf, color: '#10b981' },
    cooking: { label: 'Cooking', icon: ChefHat, color: '#f97316' },
    transport: { label: 'Transport', icon: Car, color: '#06b6d4' },
    tutoring: { label: 'Tutoring', icon: BookOpen, color: '#ec4899' },
    general: { label: 'General', icon: Wrench, color: '#64748b' },
};

/* ── Status metadata ──────────────────── */
const STATUS_META = {
    OPEN: { label: 'Open', icon: AlertCircle, color: '#8b5cf6', bg: '#f3f0ff', border: '#d4c5ff' },
    MATCHED: { label: 'Matched', icon: Star, color: '#3b82f6', bg: '#eff6ff', border: '#bfdbfe' },
    IN_PROGRESS: { label: 'In Progress', icon: Loader2, color: '#f97316', bg: '#fff7ed', border: '#fed7aa' },
    COMPLETED: { label: 'Completed', icon: CheckCircle2, color: '#10b981', bg: '#f0fdf4', border: '#bbf7d0' },
    CANCELLED: { label: 'Cancelled', icon: XCircle, color: '#ef4444', bg: '#fef2f2', border: '#fecaca' },
};

const URGENCY_META = {
    urgent: { label: 'Urgent', color: '#ef4444', bg: '#fef2f2' },
    normal: { label: 'Normal', color: '#3b82f6', bg: '#eff6ff' },
    flexible: { label: 'Flexible', color: '#10b981', bg: '#f0fdf4' },
};

/* ── Helpers ──────────────────────────── */
function timeAgo(isoStr) {
    const diff = Date.now() - new Date(isoStr).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.floor(h / 24);
    if (d < 30) return `${d}d ago`;
    return new Date(isoStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDate(isoStr) {
    return new Date(isoStr).toLocaleDateString('en-IN', {
        weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
    });
}

/* ════════════════════════════════════════
   MY REQUESTS PAGE
════════════════════════════════════════ */
export default function MyRequests() {
    const { user } = useContext(AuthContext);

    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('ALL');
    const [filterCat, setFilterCat] = useState('ALL');
    const [sortBy, setSortBy] = useState('newest');
    const [expanded, setExpanded] = useState(null);
    const [toast, setToast] = useState(null);
    const prevStatusMap = useRef({});  // id→status snapshot for change detection
    const lastChecked = useRef(new Date().toISOString());
    const [chatOpen, setChatOpen] = useState(false);
    const [activeChatReq, setActiveChatReq] = useState(null);

    const showToast = (msg, type = 'info') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 5000);
    };

    /* ── Fetch ── */
    const fetchRequests = async (silent = false) => {
        if (!silent) setLoading(true);
        setError(null);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API}/requests/mine`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Failed to fetch');
            const data = await res.json();
            setRequests(data.requests || []);
        } catch (e) {
            setError('Could not load your requests. Please try again.');
        } finally {
            if (!silent) setLoading(false);
        }
    };

    useEffect(() => { fetchRequests(); }, []);

    /* ── Stage 4: Poll every 30s for status changes ── */
    useEffect(() => {
        const poll = async () => {
            try {
                const token = localStorage.getItem('token');
                const res = await fetch(
                    `${API}/requests/poll-status?since=${encodeURIComponent(lastChecked.current)}`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                if (!res.ok) return;
                const data = await res.json();
                lastChecked.current = data.checkedAt;

                if (data.updates?.length > 0) {
                    // Detect which ones changed status
                    data.updates.forEach(upd => {
                        const prev = prevStatusMap.current[upd.id];
                        if (prev && prev !== upd.status) {
                            const labels = {
                                MATCHED: '🎉 A helper accepted your request',
                                IN_PROGRESS: '🔧 Work started on your request',
                                COMPLETED: '✅ Your request has been completed!',
                                CANCELLED: '❌ A request was cancelled',
                            };
                            const msg = labels[upd.status]
                                ? `${labels[upd.status]}: "${upd.title}"`
                                : `Request "${upd.title}" updated to ${upd.status}`;
                            showToast(msg, upd.status === 'MATCHED' || upd.status === 'COMPLETED' ? 'success' : 'info');
                        }
                        prevStatusMap.current[upd.id] = upd.status;
                    });
                    // Silently refresh the full list
                    fetchRequests(true);
                }
            } catch { /* silent fail */ }
        };

        // Build initial snapshot after first load
        const buildSnapshot = () => {
            setRequests(prev => {
                const map = {};
                prev.forEach(r => { map[r.id] = r.status; });
                prevStatusMap.current = map;
                return prev;
            });
        };

        buildSnapshot();
        const interval = setInterval(poll, 30000); // every 30 seconds
        return () => clearInterval(interval);
    }, []);

    /* ── Cancel request ── */
    const cancelRequest = async (id) => {
        if (!window.confirm('Are you sure you want to cancel this request?')) return;
        try {
            const token = localStorage.getItem('token');
            await fetch(`${API}/requests/${id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ status: 'CANCELLED' }),
            });
            fetchRequests();
        } catch (e) { alert('Could not cancel request.'); }
    };

    /* ── Filter + Sort ── */
    const filtered = requests
        .filter(r => {
            const matchSearch = r.title.toLowerCase().includes(search.toLowerCase()) ||
                r.description?.toLowerCase().includes(search.toLowerCase());
            const matchStatus = filterStatus === 'ALL' || r.status === filterStatus;
            const matchCat = filterCat === 'ALL' || r.category === filterCat;
            return matchSearch && matchStatus && matchCat;
        })
        .sort((a, b) => {
            if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
            if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
            return 0;
        });

    /* ── Stats bar ── */
    const stats = [
        { label: 'Total', value: requests.length, color: '#8b5cf6', bg: '#f3f0ff' },
        { label: 'Open', value: requests.filter(r => r.status === 'OPEN').length, color: '#f97316', bg: '#fff7ed' },
        { label: 'Matched', value: requests.filter(r => r.status === 'MATCHED').length, color: '#3b82f6', bg: '#eff6ff' },
        { label: 'Completed', value: requests.filter(r => r.status === 'COMPLETED').length, color: '#10b981', bg: '#f0fdf4' },
        { label: 'Cancelled', value: requests.filter(r => r.status === 'CANCELLED').length, color: '#ef4444', bg: '#fef2f2' },
    ];

    return (
        <div className="mr-page">

            {/* ── Toast Notification ── */}
            {toast && (
                <div className={`mr-toast mr-toast-${toast.type}`}>
                    <Bell size={16} />
                    {toast.msg}
                    <button onClick={() => setToast(null)}>✕</button>
                </div>
            )}

            {/* ── Page Header ── */}
            <div className="mr-header">
                <div>
                    <h2 className="mr-title">My Requests</h2>
                    <p className="mr-subtitle">Track all your service requests and their current status</p>
                </div>
                <button className="mr-refresh-btn" onClick={fetchRequests} disabled={loading}>
                    <RefreshCw size={15} className={loading ? 'spin' : ''} />
                    {loading ? 'Loading…' : 'Refresh'}
                </button>
            </div>

            {/* ── Stats Row ── */}
            <div className="mr-stats">
                {stats.map((s, i) => (
                    <button
                        key={i}
                        className={`mr-stat-pill ${filterStatus === (i === 0 ? 'ALL' : s.label.toUpperCase().replace(' ', '_')) ? 'active' : ''}`}
                        style={{ '--s-color': s.color, '--s-bg': s.bg }}
                        onClick={() => setFilterStatus(i === 0 ? 'ALL' : s.label.toUpperCase().replace(' ', '_'))}
                    >
                        <span className="mr-stat-val">{s.value}</span>
                        <span className="mr-stat-lbl">{s.label}</span>
                    </button>
                ))}
            </div>

            {/* ── Filters ── */}
            <div className="mr-filters">
                {/* Search */}
                <div className="mr-search">
                    <Search size={15} />
                    <input
                        placeholder="Search requests…"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>

                {/* Category filter */}
                <div className="mr-select-wrap">
                    <Filter size={14} />
                    <select value={filterCat} onChange={e => setFilterCat(e.target.value)}>
                        <option value="ALL">All Categories</option>
                        {Object.entries(CATEGORIES).map(([key, cat]) => (
                            <option key={key} value={key}>{cat.label}</option>
                        ))}
                    </select>
                    <ChevronDown size={13} />
                </div>

                {/* Sort */}
                <div className="mr-select-wrap">
                    <SlidersHorizontal size={14} />
                    <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
                        <option value="newest">Newest First</option>
                        <option value="oldest">Oldest First</option>
                    </select>
                    <ChevronDown size={13} />
                </div>

                <span className="mr-count">{filtered.length} request{filtered.length !== 1 ? 's' : ''}</span>
            </div>

            {/* ── Content ── */}
            {error && (
                <div className="mr-error">
                    <AlertCircle size={18} /> {error}
                    <button onClick={fetchRequests}>Try again</button>
                </div>
            )}

            {!loading && !error && filtered.length === 0 && (
                <div className="mr-empty">
                    <div className="mr-empty-icon">📭</div>
                    <h3>{requests.length === 0 ? 'No requests yet!' : 'No results found'}</h3>
                    <p>{requests.length === 0
                        ? 'Go to your dashboard and use the chat to submit your first service request.'
                        : 'Try adjusting your filters or search term.'}
                    </p>
                </div>
            )}

            {/* ── Request Cards ── */}
            <div className="mr-list">
                {filtered.map(req => {
                    const cat = CATEGORIES[req.category] || CATEGORIES.general;
                    const sm = STATUS_META[req.status] || STATUS_META.OPEN;
                    const urg = URGENCY_META[req.urgency] || URGENCY_META.normal;
                    const CatIcon = cat.icon;
                    const StatusIcon = sm.icon;
                    const isExpanded = expanded === req.id;

                    return (
                        <div
                            key={req.id}
                            className={`mr-card ${isExpanded ? 'expanded' : ''}`}
                            style={{ '--status-color': sm.color, '--cat-color': cat.color }}
                        >
                            {/* Left accent bar */}
                            <div className="mr-card-bar"></div>

                            {/* Card body */}
                            <div className="mr-card-body">

                                {/* Top row */}
                                <div className="mr-card-top">
                                    <div className="mr-card-left">
                                        {/* Category icon */}
                                        <div className="mr-cat-icon" style={{ background: `${cat.color}15`, color: cat.color }}>
                                            <CatIcon size={18} />
                                        </div>

                                        <div className="mr-card-info">
                                            <h4 className="mr-card-title">{req.title}</h4>
                                            <div className="mr-card-meta">
                                                <span className="mr-meta-item">
                                                    <Calendar size={12} />
                                                    {formatDate(req.createdAt)}
                                                </span>
                                                <span className="mr-meta-sep">·</span>
                                                <span className="mr-meta-item">
                                                    <Clock size={12} />
                                                    {timeAgo(req.createdAt)}
                                                </span>
                                                {req.location && (
                                                    <>
                                                        <span className="mr-meta-sep">·</span>
                                                        <span className="mr-meta-item">
                                                            <MapPin size={12} />
                                                            {req.location}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right: badges + actions */}
                                    <div className="mr-card-right">
                                        {/* Category badge */}
                                        <span className="mr-badge cat-badge" style={{ color: cat.color, background: `${cat.color}12`, border: `1px solid ${cat.color}30` }}>
                                            <CatIcon size={11} />
                                            {cat.label}
                                        </span>

                                        {/* Urgency badge */}
                                        <span className="mr-badge urg-badge" style={{ color: urg.color, background: urg.bg }}>
                                            {urg.label}
                                        </span>

                                        {/* Status badge */}
                                        <span className="mr-badge status-badge" style={{ color: sm.color, background: sm.bg, border: `1px solid ${sm.border}` }}>
                                            <StatusIcon size={12} className={req.status === 'IN_PROGRESS' ? 'spin' : ''} />
                                            {sm.label}
                                        </span>

                                        {['MATCHED', 'IN_PROGRESS', 'COMPLETED'].includes(req.status) && (
                                            <button
                                                className="mr-action-btn-mini chat"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setActiveChatReq(req);
                                                    setChatOpen(true);
                                                }}
                                                title="Chat with Helper"
                                                style={{
                                                    background: '#eff6ff', border: 'none', cursor: 'pointer',
                                                    color: '#3b82f6', width: '32px', height: '32px',
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    borderRadius: '50%', flexShrink: 0
                                                }}
                                            >
                                                <MessageSquare size={14} />
                                            </button>
                                        )}

                                        {/* Expand toggle */}
                                        <button
                                            className={`mr-expand-btn ${isExpanded ? 'open' : ''}`}
                                            onClick={() => setExpanded(isExpanded ? null : req.id)}
                                        >
                                            <ChevronDown size={16} />
                                        </button>
                                    </div>
                                </div>

                                {/* Expanded details */}
                                {isExpanded && (
                                    <div className="mr-card-detail">
                                        <div className="mr-detail-divider"></div>

                                        <div className="mr-detail-grid">
                                            <div className="mr-detail-section">
                                                <div className="mr-detail-label">
                                                    <MessageSquare size={13} /> Description
                                                </div>
                                                <p className="mr-detail-text">
                                                    {req.description || 'No description provided.'}
                                                </p>
                                            </div>

                                            <div className="mr-detail-section">
                                                <div className="mr-detail-label">📊 Request Details</div>
                                                <div className="mr-detail-kv">
                                                    <span>Request ID</span><span>#{req.id}</span>
                                                    <span>Category</span><span>{cat.label}</span>
                                                    <span>Urgency</span><span>{urg.label}</span>
                                                    <span>Status</span>
                                                    <span style={{ color: sm.color, fontWeight: 700 }}>{sm.label}</span>
                                                    <span>Submitted</span><span>{formatDate(req.createdAt)}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="mr-detail-actions">
                                            {(req.status === 'MATCHED' || req.status === 'IN_PROGRESS' || req.status === 'COMPLETED') && (
                                                <button
                                                    className="mr-action-btn chat"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setActiveChatReq(req);
                                                        setChatOpen(true);
                                                    }}
                                                >
                                                    <Send size={14} /> Chat with Helper
                                                </button>
                                            )}
                                            {req.status === 'OPEN' && (
                                                <button
                                                    className="mr-action-btn danger"
                                                    onClick={() => cancelRequest(req.id)}
                                                >
                                                    <XCircle size={14} /> Cancel Request
                                                </button>
                                            )}
                                            {req.status === 'COMPLETED' && (
                                                <button className="mr-action-btn primary">
                                                    <Star size={14} /> Rate Helper
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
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
