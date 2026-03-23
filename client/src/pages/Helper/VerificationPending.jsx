import React from 'react';
import { Clock, FileText, CheckCircle, LogOut } from 'lucide-react';
import { useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';

const VerificationPending = () => {
    const { user, logout } = useContext(AuthContext);

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #f0f4ff 0%, #fafafa 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            fontFamily: 'Inter, sans-serif'
        }}>
            <div style={{
                background: '#fff',
                borderRadius: '16px',
                boxShadow: '0 4px 30px rgba(0,0,0,0.08)',
                padding: '48px 40px',
                maxWidth: '560px',
                width: '100%',
                textAlign: 'center'
            }}>
                {/* Status Icon */}
                <div style={{
                    width: '80px', height: '80px', borderRadius: '50%',
                    background: '#fffbeb', border: '3px solid #f59e0b',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 24px'
                }}>
                    <Clock size={36} color="#f59e0b" />
                </div>

                <h1 style={{ fontSize: '1.6rem', fontWeight: '700', color: '#1e293b', margin: '0 0 12px' }}>
                    Profile Under Review
                </h1>
                <p style={{ color: '#64748b', fontSize: '1rem', lineHeight: '1.6', margin: '0 0 32px' }}>
                    Hi <strong>{user?.name}</strong>, your helper account has been created. Our admin team is reviewing your submitted documents.
                    You'll be able to access your dashboard once your profile is approved.
                </p>

                {/* Steps */}
                <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '24px', marginBottom: '32px', textAlign: 'left' }}>
                    <h3 style={{ fontSize: '0.85rem', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 16px' }}>
                        What happens next
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        {[
                            { icon: <FileText size={18} color="#2563eb" />, text: 'Admin reviews your Government ID and uploaded documents' },
                            { icon: <CheckCircle size={18} color="#2563eb" />, text: 'OCR name verification runs automatically against your registration name' },
                            { icon: <Clock size={18} color="#2563eb" />, text: 'You will receive approval notification (typically within 24 hours)' }
                        ].map((step, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                                <div style={{ flexShrink: 0, marginTop: '2px' }}>{step.icon}</div>
                                <p style={{ margin: 0, color: '#475569', fontSize: '0.9rem', lineHeight: '1.5' }}>{step.text}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '20px' }}>
                    Please do not re-register with the same email. Your documents have been received.
                </p>

                <button
                    onClick={logout}
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: '8px',
                        background: 'none', border: '1.5px solid #e2e8f0',
                        borderRadius: '8px', padding: '10px 20px',
                        color: '#64748b', cursor: 'pointer', fontSize: '0.9rem',
                        fontWeight: '500', transition: 'all 0.2s'
                    }}
                    onMouseOver={e => e.currentTarget.style.borderColor = '#94a3b8'}
                    onMouseOut={e => e.currentTarget.style.borderColor = '#e2e8f0'}
                >
                    <LogOut size={16} /> Sign Out
                </button>
            </div>
        </div>
    );
};

export default VerificationPending;
