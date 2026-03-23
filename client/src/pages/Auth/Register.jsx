import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { UserPlus } from 'lucide-react';
import '../../assets/auth.css';

const Register = () => {
    const { register, loading } = useContext(AuthContext);

    const [role, setRole] = useState('REQUESTER');
    const [error, setError] = useState('');

    const [formData, setFormData] = useState({
        name: '', email: '', phone: '', password: ''
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleRegisterSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const result = await register({ ...formData, role });
        if (!result.success) setError(result.message);
    };

    return (
        <div className="auth-container">
            <div className="auth-card register-card">
                <div className="auth-header">
                    <div className="logo-container"><UserPlus className="logo-icon" /></div>
                    <h2>Create Account</h2>
                    <p>Register to join the platform</p>
                </div>

                <div className="role-selector">
                    <button type="button" className={`role-btn ${role === 'REQUESTER' ? 'active' : ''}`} onClick={() => { setRole('REQUESTER'); setError(''); }}>
                        Requester
                    </button>
                    <button type="button" className={`role-btn ${role === 'HELPER' ? 'active' : ''}`} onClick={() => { setRole('HELPER'); setError(''); }}>
                        Helper (Service Provider)
                    </button>
                </div>

                {error && (
                    <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '8px', padding: '10px 14px', color: '#dc2626', fontSize: '14px', marginBottom: '12px' }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleRegisterSubmit} className="auth-form">
                    <div className="form-row">
                        <div className="input-group">
                            <label>Full Name</label>
                            <div className="input-wrapper">
                                <input type="text" name="name" placeholder="John Doe" onChange={handleChange} required />
                            </div>
                        </div>
                        <div className="input-group">
                            <label>Email</label>
                            <div className="input-wrapper">
                                <input type="email" name="email" placeholder="john@example.com" onChange={handleChange} required />
                            </div>
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="input-group">
                            <label>Phone Number</label>
                            <div className="input-wrapper">
                                <input type="tel" name="phone" placeholder="+91 9876543210" onChange={handleChange} required />
                            </div>
                        </div>
                        <div className="input-group">
                            <label>Password</label>
                            <div className="input-wrapper">
                                <input type="password" name="password" placeholder="••••••••" onChange={handleChange} required />
                            </div>
                        </div>
                    </div>

                    <button type="submit" className="primary-btn mt-4" disabled={loading}>
                        {loading ? <span className="loader"></span> : `Register as ${role === 'HELPER' ? 'Helper' : 'Requester'}`}
                    </button>
                </form>

                <p className="auth-footer">Already have an account? <Link to="/login">Sign in</Link></p>
            </div>
        </div>
    );
};

export default Register;
