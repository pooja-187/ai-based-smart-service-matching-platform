import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../../context/AuthContext';
import { CheckCircle, XCircle, Clock, User, FileText, AlertTriangle, RefreshCw } from 'lucide-react';

const API = 'http://localhost:5001/api/admin';

const AdminDashboard = () => {
    const { user } = useContext(AuthContext);
    const [helpers, setHelpers] = useState([]);
    const [filter, setFilter] = useState('PENDING'); // PENDING | ALL
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(null);
    const [message, setMessage] = useState('');

    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };

    const fetchHelpers = async () => {
        setLoading(true);
        try {
            const endpoint = filter === 'PENDING' ? '/pending-helpers' : '/all-helpers';
            const { data } = await axios.get(`${API}${endpoint}`, { headers });
            setHelpers(data.helpers);
        } catch (err) {
            setMessage('Failed to load helpers. Make sure you are logged in as Admin.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchHelpers(); }, [filter]);

    const handleApprove = async (userId, helperName) => {
        setActionLoading(userId + '_approve');
        try {
            await axios.post(`${API}/approve/${userId}`, {}, { headers });
            setMessage(`✅ ${helperName} has been approved!`);
            fetchHelpers();
        } catch {
            setMessage('Failed to approve. Please try again.');
        } finally {
            setActionLoading(null);
        }
    };

    const handleReject = async (userId, helperName) => {
        const reason = prompt(`Enter rejection reason for ${helperName} (optional):`);
        if (reason === null) return; // user cancelled
        setActionLoading(userId + '_reject');
        try {
            await axios.post(`${API}/reject/${userId}`, { reason }, { headers });
            setMessage(`❌ ${helperName} has been rejected.`);
            fetchHelpers();
        } catch {
            setMessage('Failed to reject. Please try again.');
        } finally {
            setActionLoading(null);
        }
    };

    const statusBadge = (status, ocrNameMatch) => {
        const colors = {
            PENDING: { bg: '#fffbeb', color: '#d97706', border: '#fcd34d' },
            APPROVED: { bg: '#f0fdf4', color: '#16a34a', border: '#86efac' },
            REJECTED: { bg: '#fef2f2', color: '#dc2626', border: '#fca5a5' }
        };
        const ocrColors = {
            NAME_VERIFIED: { bg: '#f0fdf4', color: '#16a34a' },
            NAME_MISMATCH: { bg: '#fef2f2', color: '#dc2626' },
            NO_ID_UPLOADED: { bg: '#f8fafc', color: '#94a3b8' },
            OCR_ERROR: { bg: '#fff7ed', color: '#ea580c' },
            MANUAL_REVIEW_REQUIRED: { bg: '#fffbeb', color: '#d97706' }
        };
        const s = colors[status] || colors.PENDING;
        const o = ocrColors[ocrNameMatch] || ocrColors.NO_ID_UPLOADED;
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', padding: '3px 8px', borderRadius: '20px', background: s.bg, color: s.color, border: `1px solid ${s.border}`, display: 'inline-block' }}>{status}</span>
                <span style={{ fontSize: '10px', fontWeight: '600', padding: '2px 6px', borderRadius: '20px', background: o.bg, color: o.color, display: 'inline-block' }}>ID: {ocrNameMatch || 'N/A'}</span>
            </div>
        );
    };

    return (
        <div style={{ padding: '24px', fontFamily: 'Inter, sans-serif', maxWidth: '1100px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1e293b', margin: 0 }}>Helper Verification Panel</h1>
                    <p style={{ color: '#64748b', margin: '4px 0 0', fontSize: '0.9rem' }}>Review and approve helper applications after verifying their ID.</p>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <button onClick={fetchHelpers} style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', padding: '8px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', color: '#475569', fontSize: '13px' }}>
                        <RefreshCw size={14} /> Refresh
                    </button>
                    <select value={filter} onChange={e => setFilter(e.target.value)} style={{ border: '1.5px solid #e2e8f0', borderRadius: '8px', padding: '8px 12px', fontSize: '13px', cursor: 'pointer', background: '#fff' }}>
                        <option value="PENDING">Pending Only</option>
                        <option value="ALL">All Helpers</option>
                    </select>
                </div>
            </div>

            {message && (
                <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '12px 16px', marginBottom: '20px', color: '#16a34a', fontSize: '14px', fontWeight: '600' }}>
                    {message}
                    <button onClick={() => setMessage('')} style={{ float: 'right', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', fontSize: '16px', lineHeight: 1 }}>×</button>
                </div>
            )}

            {loading ? (
                <div style={{ textAlign: 'center', padding: '60px', color: '#94a3b8' }}>
                    <RefreshCw size={32} style={{ animation: 'spin 1s linear infinite', marginBottom: '12px' }} />
                    <p>Loading helpers...</p>
                </div>
            ) : helpers.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px', background: '#f8fafc', borderRadius: '12px', color: '#94a3b8' }}>
                    <CheckCircle size={40} style={{ marginBottom: '12px', color: '#d1fae5' }} />
                    <p style={{ fontWeight: '600', fontSize: '1rem', color: '#64748b' }}>No {filter === 'PENDING' ? 'pending' : ''} helpers found.</p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {helpers.map(h => (
                        <div key={h.id} style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: '12px', padding: '20px 24px', display: 'flex', gap: '20px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                            {/* Avatar */}
                            <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <User size={22} color="#2563eb" />
                            </div>

                            {/* Info */}
                            <div style={{ flex: 1, minWidth: '200px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '4px' }}>
                                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '700', color: '#1e293b' }}>{h.user.name}</h3>
                                    {statusBadge(h.verificationStatus, h.ocrNameMatch)}
                                </div>
                                <p style={{ margin: '0 0 8px', color: '#64748b', fontSize: '13px' }}>{h.user.email} · {h.user.phone}</p>
                                <p style={{ margin: '0 0 8px', color: '#475569', fontSize: '13px' }}><strong>Skills:</strong> {h.skills}</p>
                                {h.ocrExtractedText && (
                                    <details style={{ cursor: 'pointer' }}>
                                        <summary style={{ fontSize: '12px', color: '#94a3b8', userSelect: 'none' }}>View OCR extracted text</summary>
                                        <div style={{ marginTop: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '8px 10px', fontSize: '11px', color: '#475569', fontFamily: 'monospace', whiteSpace: 'pre-wrap', maxHeight: '100px', overflow: 'auto' }}>
                                            {h.ocrExtractedText}
                                        </div>
                                    </details>
                                )}
                                {/* ID Document Link */}
                                {h.documentIdUrl && (
                                    <a href={`http://localhost:5001${h.documentIdUrl}`} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '8px', marginRight: '10px', fontSize: '12px', color: '#2563eb', textDecoration: 'none' }}>
                                        <FileText size={12} /> View ID Document
                                    </a>
                                )}
                                {/* Skill Certificate Link */}
                                {h.certificateUrl && (
                                    <a href={`http://localhost:5001${h.certificateUrl}`} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '8px', marginRight: '10px', fontSize: '12px', color: '#2563eb', textDecoration: 'none' }}>
                                        <FileText size={12} /> View Skill Certificate
                                    </a>
                                )}
                                {/* Selfie Link */}
                                {h.documentSelfieUrl && (
                                    <a href={`http://localhost:5001${h.documentSelfieUrl}`} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '8px', fontSize: '12px', color: '#2563eb', textDecoration: 'none' }}>
                                        <User size={12} /> View Selfie
                                    </a>
                                )}
                            </div>

                            {/* Action Buttons — only for PENDING helpers */}
                            {h.verificationStatus === 'PENDING' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0, minWidth: '130px' }}>
                                    <button
                                        onClick={() => handleApprove(h.userId, h.user.name)}
                                        disabled={actionLoading === `${h.userId}_approve`}
                                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '8px', padding: '9px 14px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', opacity: actionLoading ? 0.7 : 1 }}
                                    >
                                        <CheckCircle size={15} /> Approve
                                    </button>
                                    <button
                                        onClick={() => handleReject(h.userId, h.user.name)}
                                        disabled={actionLoading === `${h.userId}_reject`}
                                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', background: '#fff', color: '#dc2626', border: '1.5px solid #fca5a5', borderRadius: '8px', padding: '9px 14px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', opacity: actionLoading ? 0.7 : 1 }}
                                    >
                                        <XCircle size={15} /> Reject
                                    </button>
                                </div>
                            )}
                            {h.verificationStatus === 'APPROVED' && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#16a34a', fontSize: '13px', fontWeight: '600', padding: '9px 14px' }}>
                                    <CheckCircle size={15} /> Approved
                                </div>
                            )}
                            {h.verificationStatus === 'REJECTED' && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#dc2626', fontSize: '13px', fontWeight: '600', padding: '9px 14px' }}>
                                    <XCircle size={15} /> Rejected
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
