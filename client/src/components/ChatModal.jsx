import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Send, MessageCircle, Loader, CheckCheck, User, Phone, Info, ChevronDown } from 'lucide-react';
import './ChatModal.css';

const API = 'http://localhost:5001/api';

function formatTime(iso) {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(iso) {
    const d = new Date(iso);
    const now = new Date();
    const diff = now - d;
    if (diff < 86400000) return 'Today';
    if (diff < 172800000) return 'Yesterday';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function groupByDate(messages) {
    const groups = [];
    let lastDate = null;
    for (const msg of messages) {
        const dateLabel = formatDate(msg.createdAt);
        if (dateLabel !== lastDate) {
            groups.push({ type: 'date', label: dateLabel, key: `date-${msg.id}` });
            lastDate = dateLabel;
        }
        groups.push({ type: 'message', data: msg, key: msg.id });
    }
    return groups;
}

const STATUS_COLORS = {
    OPEN: { color: '#8b5cf6', bg: '#f3f0ff', label: 'Open' },
    MATCHED: { color: '#3b82f6', bg: '#eff6ff', label: 'Matched' },
    IN_PROGRESS: { color: '#f97316', bg: '#fff7ed', label: 'In Progress' },
    COMPLETED: { color: '#10b981', bg: '#f0fdf4', label: 'Completed' },
    CANCELLED: { color: '#ef4444', bg: '#fef2f2', label: 'Cancelled' },
};

export default function ChatModal({ isOpen, onClose, requestId, requestTitle, currentUser }) {
    const [messages, setMessages] = useState([]);
    const [request, setRequest] = useState(null);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [updating, setUpdating] = useState(false);
    const [error, setError] = useState(null);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);
    const pollingRef = useRef(null);
    const lastMsgCountRef = useRef(0);

    const fetchData = useCallback(async (showLoading = false) => {
        if (!requestId) return;
        if (showLoading) setLoading(true);
        setError(null);
        try {
            const token = localStorage.getItem('token');
            const headers = { Authorization: `Bearer ${token}` };

            const [msgRes, reqRes] = await Promise.all([
                fetch(`${API}/messages/${requestId}`, { headers }),
                fetch(`${API}/requests/${requestId}`, { headers })
            ]);

            if (msgRes.ok) {
                const data = await msgRes.json();
                setMessages(data);
                lastMsgCountRef.current = data.length;
            } else if (msgRes.status === 403) {
                setError('You are not authorized to view this conversation.');
            }
            if (reqRes.ok) {
                const data = await reqRes.json();
                setRequest(data.request);
            }
        } catch (err) {
            setError('Could not load messages. Check your connection.');
        } finally {
            if (showLoading) setLoading(false);
        }
    }, [requestId]);

    useEffect(() => {
        if (isOpen && requestId) {
            fetchData(true);
            // Poll every 3s for new messages
            pollingRef.current = setInterval(() => fetchData(false), 3000);
            // Focus input after a short delay
            setTimeout(() => inputRef.current?.focus(), 400);
        }
        return () => {
            if (pollingRef.current) clearInterval(pollingRef.current);
        };
    }, [isOpen, requestId, fetchData]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const updateStatus = async (newStatus) => {
        setUpdating(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API}/requests/${requestId}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ status: newStatus })
            });
            if (res.ok) fetchData(true);
        } catch (e) {
            console.error('Status update failed', e);
        } finally {
            setUpdating(false);
        }
    };

    const handleSend = async (e) => {
        e?.preventDefault();
        const text = inputText.trim();
        if (!text || sending) return;

        // Optimistic update
        const optimisticMsg = {
            id: `temp-${Date.now()}`,
            senderId: currentUser?.id,
            sender: { id: currentUser?.id, name: currentUser?.name || 'You' },
            text,
            createdAt: new Date().toISOString(),
            _pending: true,
        };
        setMessages(prev => [...prev, optimisticMsg]);
        setInputText('');
        setSending(true);

        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ requestId, text })
            });

            if (res.ok) {
                const saved = await res.json();
                // Replace the optimistic message with the real one
                setMessages(prev => prev.map(m =>
                    m.id === optimisticMsg.id ? { ...saved, sender: saved.sender } : m
                ));
            } else {
                // Remove the optimistic message on failure
                setMessages(prev => prev.filter(m => m.id !== optimisticMsg.id));
                const data = await res.json();
                setError(data.message || 'Failed to send message.');
            }
        } catch (err) {
            setMessages(prev => prev.filter(m => m.id !== optimisticMsg.id));
            setError('Network error. Message not sent.');
        } finally {
            setSending(false);
            inputRef.current?.focus();
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    if (!isOpen) return null;

    const isHelper = currentUser?.role === 'HELPER';
    const status = request?.status || 'MATCHED';
    const statusMeta = STATUS_COLORS[status] || STATUS_COLORS.MATCHED;

    // Determine the other participant's info
    const otherName = isHelper
        ? (request?.requester?.name || 'Requester')
        : (request?.helper?.name || 'Helper');

    const grouped = groupByDate(messages);

    return (
        <div className="chat-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="chat-modal">

                {/* ─── Header ─── */}
                <div className="chat-header">
                    <div className="chat-title-info">
                        <div className="chat-icon-bg">
                            <MessageCircle size={20} color="#fff" />
                        </div>
                        <div>
                            <h3>{requestTitle || request?.title || 'Service Chat'}</h3>
                            <div className="chat-header-meta">
                                <span className="chat-with-label">
                                    Chat with <strong>{otherName}</strong>
                                </span>
                                <span className={`chat-status-pill ${status.toLowerCase()}`} style={{ color: statusMeta.color, background: statusMeta.bg }}>
                                    {statusMeta.label}
                                </span>
                            </div>
                        </div>
                    </div>
                    <div className="chat-header-actions">
                        {isHelper && status === 'MATCHED' && (
                            <button
                                className="chat-status-btn start"
                                onClick={() => updateStatus('IN_PROGRESS')}
                                disabled={updating}
                                title="Start working on this job"
                            >
                                {updating ? '…' : '▶ Start Job'}
                            </button>
                        )}
                        {isHelper && status === 'IN_PROGRESS' && (
                            <button
                                className="chat-status-btn complete"
                                onClick={() => updateStatus('COMPLETED')}
                                disabled={updating}
                                title="Mark this job as done"
                            >
                                {updating ? '…' : '✓ Mark Done'}
                            </button>
                        )}
                        <button className="chat-close-btn" onClick={onClose} title="Close">
                            <X size={20} />
                        </button>
                    </div>
                </div>

                {/* ─── Info Banner (requester contact info if available) ─── */}
                {isHelper && request?.requester?.phone && (
                    <div className="chat-info-banner">
                        <Phone size={13} />
                        <span>Requester: <strong>{request.requester.name}</strong> · {request.requester.phone}</span>
                    </div>
                )}

                {/* ─── Messages ─── */}
                <div className="chat-messages">
                    {loading && messages.length === 0 ? (
                        <div className="chat-empty-state">
                            <Loader className="spin-icon" size={32} />
                            <p>Loading conversation…</p>
                        </div>
                    ) : error ? (
                        <div className="chat-empty-state">
                            <div className="chat-error-icon">⚠️</div>
                            <p style={{ color: '#ef4444', fontWeight: 600 }}>{error}</p>
                            <button className="chat-retry-btn" onClick={() => fetchData(true)}>Try again</button>
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="chat-empty-state">
                            <div className="chat-illustration-circle">
                                <MessageCircle size={40} color="#86c8b0" />
                            </div>
                            <p>No messages yet</p>
                            <span className="chat-empty-hint">Say hello to {otherName}! 👋</span>
                        </div>
                    ) : (
                        grouped.map(item => {
                            if (item.type === 'date') {
                                return (
                                    <div key={item.key} className="chat-date-divider">
                                        <span>{item.label}</span>
                                    </div>
                                );
                            }
                            const msg = item.data;
                            const isMe = msg.senderId === currentUser?.id;
                            const senderName = isMe ? 'You' : (msg.sender?.name || otherName);
                            return (
                                <div key={item.key} className={`message-row ${isMe ? 'me' : 'them'}`}>
                                    {!isMe && (
                                        <div className="sender-avatar" title={senderName}>
                                            {senderName.charAt(0).toUpperCase()}
                                        </div>
                                    )}
                                    <div className="message-group">
                                        {!isMe && (
                                            <div className="message-sender-name">{senderName}</div>
                                        )}
                                        <div className={`message-bubble ${msg._pending ? 'pending' : ''}`}>
                                            <div className="message-text">{msg.text}</div>
                                            <div className="message-time">
                                                {formatTime(msg.createdAt)}
                                                {isMe && (
                                                    <span className="msg-check">
                                                        <CheckCheck size={12} color={msg._pending ? '#94a3b8' : '#a5b4fc'} />
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* ─── Closed/Completed notice ─── */}
                {status === 'COMPLETED' && (
                    <div className="chat-completed-notice">
                        <CheckCheck size={14} />
                        <span>This job is completed. You can still view the conversation.</span>
                    </div>
                )}
                {status === 'CANCELLED' && (
                    <div className="chat-completed-notice cancelled">
                        <Info size={14} />
                        <span>This request was cancelled.</span>
                    </div>
                )}

                {/* ─── Input ─── */}
                {['MATCHED', 'IN_PROGRESS'].includes(status) ? (
                    <form className="chat-input-area" onSubmit={handleSend}>
                        <textarea
                            ref={inputRef}
                            placeholder={`Message ${otherName}…`}
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            onKeyDown={handleKeyDown}
                            disabled={sending}
                            rows={1}
                            className="chat-textarea"
                        />
                        <button
                            type="submit"
                            className="chat-send-btn"
                            disabled={!inputText.trim() || sending}
                            title="Send message (Enter)"
                        >
                            {sending ? <Loader className="spin-icon" size={18} /> : <Send size={18} />}
                        </button>
                    </form>
                ) : (
                    <div className="chat-input-area disabled">
                        <span className="chat-input-disabled-label">
                            {status === 'COMPLETED' ? '✓ Job completed — chat is read-only' : 'Chat unavailable'}
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}
