import React, { useState, useEffect, useRef, useCallback, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { MessageCircle, Send, Loader, CheckCheck, Search, ChevronRight } from 'lucide-react';
import './MessagesPage.css';

const API = 'http://localhost:5001/api';

const STATUS_META = {
    MATCHED:     { label: 'Matched',     color: '#3b82f6', bg: '#eff6ff' },
    IN_PROGRESS: { label: 'In Progress', color: '#f97316', bg: '#fff7ed' },
    COMPLETED:   { label: 'Completed',   color: '#10b981', bg: '#f0fdf4' },
};

function timeAgo(iso) {
    if (!iso) return '';
    const diff = Date.now() - new Date(iso).getTime();
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function formatTime(iso) {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDateLabel(iso) {
    const d = new Date(iso);
    const now = new Date();
    const diff = now - d;
    if (diff < 86400000) return 'Today';
    if (diff < 172800000) return 'Yesterday';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function groupByDate(messages) {
    const items = [];
    let lastDate = null;
    for (const msg of messages) {
        const label = formatDateLabel(msg.createdAt);
        if (label !== lastDate) {
            items.push({ type: 'date', label, key: `d-${msg.id}` });
            lastDate = label;
        }
        items.push({ type: 'msg', data: msg, key: msg.id });
    }
    return items;
}

export default function MessagesPage() {
    const { user } = useContext(AuthContext);
    const [threads, setThreads] = useState([]);
    const [loadingThreads, setLoadingThreads] = useState(true);
    const [selectedThread, setSelectedThread] = useState(null);
    const [messages, setMessages] = useState([]);
    const [loadingMsgs, setLoadingMsgs] = useState(false);
    const [inputText, setInputText] = useState('');
    const [sending, setSending] = useState(false);
    const [search, setSearch] = useState('');
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);
    const pollingRef = useRef(null);

    // Fetch threads
    const fetchThreads = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API}/messages/threads`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setThreads(data);
            }
        } catch (e) {
            console.error('fetchThreads error', e);
        } finally {
            setLoadingThreads(false);
        }
    }, []);

    useEffect(() => {
        fetchThreads();
    }, [fetchThreads]);

    // Fetch messages for selected thread
    const fetchMessages = useCallback(async (requestId, showLoader = false) => {
        if (!requestId) return;
        if (showLoader) setLoadingMsgs(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API}/messages/${requestId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) setMessages(await res.json());
        } catch (e) {
            console.error('fetchMessages error', e);
        } finally {
            if (showLoader) setLoadingMsgs(false);
        }
    }, []);

    useEffect(() => {
        if (selectedThread) {
            fetchMessages(selectedThread.requestId, true);
            clearInterval(pollingRef.current);
            pollingRef.current = setInterval(() => fetchMessages(selectedThread.requestId), 3000);
            setTimeout(() => inputRef.current?.focus(), 300);
        }
        return () => clearInterval(pollingRef.current);
    }, [selectedThread, fetchMessages]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async (e) => {
        e?.preventDefault();
        const text = inputText.trim();
        if (!text || sending || !selectedThread) return;

        const optimistic = {
            id: `tmp-${Date.now()}`,
            senderId: user?.id,
            sender: { id: user?.id, name: user?.name },
            text,
            createdAt: new Date().toISOString(),
            _pending: true
        };
        setMessages(prev => [...prev, optimistic]);
        setInputText('');
        setSending(true);

        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ requestId: selectedThread.requestId, text })
            });
            if (res.ok) {
                const saved = await res.json();
                setMessages(prev => prev.map(m => m.id === optimistic.id ? saved : m));
                // Update last message in thread list
                setThreads(prev => prev.map(t =>
                    t.requestId === selectedThread.requestId
                        ? { ...t, lastMessage: { text, createdAt: saved.createdAt, fromMe: true } }
                        : t
                ));
            } else {
                setMessages(prev => prev.filter(m => m.id !== optimistic.id));
            }
        } catch {
            setMessages(prev => prev.filter(m => m.id !== optimistic.id));
        } finally {
            setSending(false);
            inputRef.current?.focus();
        }
    };

    const filteredThreads = threads.filter(t =>
        t.otherPerson?.name?.toLowerCase().includes(search.toLowerCase()) ||
        t.title?.toLowerCase().includes(search.toLowerCase())
    );

    const canChat = selectedThread && ['MATCHED', 'IN_PROGRESS'].includes(selectedThread.status);
    const grouped = groupByDate(messages);

    return (
        <div className="mp-shell">

            {/* ── LEFT: Thread List ── */}
            <aside className="mp-sidebar">
                <div className="mp-sidebar-header">
                    <h2>Messages</h2>
                    <span className="mp-thread-count">{threads.length}</span>
                </div>
                <div className="mp-search-wrap">
                    <Search size={15} className="mp-search-icon" />
                    <input
                        className="mp-search-input"
                        placeholder="Search conversations…"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>

                <div className="mp-thread-list">
                    {loadingThreads ? (
                        <div className="mp-thread-empty">
                            <Loader className="spin" size={24} />
                            <p>Loading…</p>
                        </div>
                    ) : filteredThreads.length === 0 ? (
                        <div className="mp-thread-empty">
                            <MessageCircle size={36} color="#cbd5e1" />
                            <p>No conversations yet</p>
                            <span>Chat opens once a request is matched</span>
                        </div>
                    ) : (
                        filteredThreads.map(thread => {
                            const sm = STATUS_META[thread.status] || STATUS_META.MATCHED;
                            const isSelected = selectedThread?.requestId === thread.requestId;
                            return (
                                <button
                                    key={thread.requestId}
                                    className={`mp-thread-item ${isSelected ? 'active' : ''}`}
                                    onClick={() => setSelectedThread(thread)}
                                >
                                    <div className="mp-thread-avatar">
                                        {thread.otherPerson?.name?.charAt(0).toUpperCase() || '?'}
                                    </div>
                                    <div className="mp-thread-body">
                                        <div className="mp-thread-top">
                                            <span className="mp-thread-name">{thread.otherPerson?.name || 'Unknown'}</span>
                                            <span className="mp-thread-time">
                                                {thread.lastMessage ? timeAgo(thread.lastMessage.createdAt) : ''}
                                            </span>
                                        </div>
                                        <div className="mp-thread-sub">
                                            <span className="mp-thread-preview">
                                                {thread.lastMessage
                                                    ? (thread.lastMessage.fromMe ? '✓ You: ' : '') + thread.lastMessage.text.slice(0, 38) + (thread.lastMessage.text.length > 38 ? '…' : '')
                                                    : thread.title?.slice(0, 42) || 'No messages yet'}
                                            </span>
                                            <span className="mp-status-dot" style={{ background: sm.color }} title={sm.label} />
                                        </div>
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>
            </aside>

            {/* ── RIGHT: Chat Panel ── */}
            <section className="mp-chat-panel">
                {!selectedThread ? (
                    <div className="mp-chat-empty">
                        <div className="mp-chat-empty-icon">
                            <MessageCircle size={48} color="#c7d2fe" />
                        </div>
                        <h3>Select a conversation</h3>
                        <p>Choose a matched request from the left to start chatting</p>
                    </div>
                ) : (
                    <>
                        {/* Chat Header */}
                        <div className="mp-chat-header">
                            <div className="mp-chat-header-avatar">
                                {selectedThread.otherPerson?.name?.charAt(0).toUpperCase()}
                            </div>
                            <div className="mp-chat-header-info">
                                <h3>{selectedThread.otherPerson?.name}</h3>
                                <div className="mp-chat-header-meta">
                                    <span className="mp-chat-job-title">{selectedThread.title}</span>
                                    <span
                                        className="mp-chat-status-pill"
                                        style={{
                                            color: STATUS_META[selectedThread.status]?.color,
                                            background: STATUS_META[selectedThread.status]?.bg
                                        }}
                                    >
                                        {STATUS_META[selectedThread.status]?.label}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="mp-messages">
                            {loadingMsgs && messages.length === 0 ? (
                                <div className="mp-msgs-empty">
                                    <Loader className="spin" size={28} />
                                </div>
                            ) : messages.length === 0 ? (
                                <div className="mp-msgs-empty">
                                    <MessageCircle size={40} color="#e2e8f0" />
                                    <p>No messages yet</p>
                                    <span>Say hello to {selectedThread.otherPerson?.name}! 👋</span>
                                </div>
                            ) : (
                                grouped.map(item => {
                                    if (item.type === 'date') return (
                                        <div key={item.key} className="mp-date-divider">
                                            <span>{item.label}</span>
                                        </div>
                                    );
                                    const msg = item.data;
                                    const isMe = msg.senderId === user?.id;
                                    return (
                                        <div key={item.key} className={`mp-msg-row ${isMe ? 'me' : 'them'}`}>
                                            {!isMe && (
                                                <div className="mp-msg-avatar" title={msg.sender?.name}>
                                                    {msg.sender?.name?.charAt(0).toUpperCase()}
                                                </div>
                                            )}
                                            <div className="mp-msg-group">
                                                {!isMe && <div className="mp-msg-sender">{msg.sender?.name}</div>}
                                                <div className={`mp-bubble ${msg._pending ? 'pending' : ''}`}>
                                                    <span className="mp-bubble-text">{msg.text}</span>
                                                    <span className="mp-bubble-time">
                                                        {formatTime(msg.createdAt)}
                                                        {isMe && <CheckCheck size={11} color={msg._pending ? '#94a3b8' : '#a5b4fc'} style={{ marginLeft: 3 }} />}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input */}
                        {canChat ? (
                            <form className="mp-input-row" onSubmit={handleSend}>
                                <textarea
                                    ref={inputRef}
                                    className="mp-textarea"
                                    placeholder={`Message ${selectedThread.otherPerson?.name}…`}
                                    value={inputText}
                                    onChange={e => setInputText(e.target.value)}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
                                    }}
                                    rows={1}
                                    disabled={sending}
                                />
                                <button
                                    type="submit"
                                    className="mp-send-btn"
                                    disabled={!inputText.trim() || sending}
                                >
                                    {sending ? <Loader className="spin" size={18} /> : <Send size={18} />}
                                </button>
                            </form>
                        ) : (
                            <div className="mp-input-disabled">
                                {selectedThread.status === 'COMPLETED'
                                    ? '✓ Job completed — conversation is read-only'
                                    : 'Chat not available'}
                            </div>
                        )}
                    </>
                )}
            </section>
        </div>
    );
}
