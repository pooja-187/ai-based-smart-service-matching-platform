import { createContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export const AuthContext = createContext();

const API = 'http://localhost:5001/api/auth';

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    // On mount: restore session from localStorage
    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        const storedToken = localStorage.getItem('token');
        if (storedUser && storedToken) {
            setUser(JSON.parse(storedUser));
        }
        setLoading(false);
    }, []);

    // ── Real backend login ────────────────────────────────────────────────────
    const login = async (email, password) => {
        setLoading(true);
        try {
            const { data } = await axios.post(`${API}/login`, { email, password });

            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            setUser(data.user);
            setLoading(false);

            // Route based on role
            const role = data.user.role;
            if (role === 'HELPER') navigate('/helper/dashboard');
            else if (role === 'ADMIN') navigate('/admin/dashboard');
            else navigate('/requester/dashboard');

            return { success: true };
        } catch (err) {
            setLoading(false);
            const msg = err.response?.data?.message || 'Login failed. Please try again.';
            return { success: false, message: msg };
        }
    };

    // ── Real backend register ─────────────────────────────────────────────────
    const register = async (userData) => {
        setLoading(true);
        try {
            const { data } = await axios.post(`${API}/register`, {
                name: userData.name,
                email: userData.email,
                phone: userData.phone,
                password: userData.password,
                role: userData.role || 'REQUESTER',
                skills: userData.skills,
                skillDetails: userData.skillDetails
            });

            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            setUser(data.user);
            setLoading(false);

            if (data.user.role === 'HELPER') {
                navigate('/helper/dashboard');
            } else {
                navigate('/requester/dashboard');
            }
            return { success: true };
        } catch (err) {
            setLoading(false);
            const msg = err.response?.data?.message || 'Registration failed.';
            return { success: false, message: msg };
        }
    };

    // ── Real backend register (Helper) ────────────────────────────────────────
    // Returns { success, verificationStatus, ocrNameMatch }
    const registerHelper = async (formData) => {
        setLoading(true);
        try {
            const { data } = await axios.post(`${API}/register-helper`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            setUser(data.user);
            setLoading(false);

            // After helper registers, go to dashboard (which handles pending state)
            navigate('/helper/dashboard');
            return { success: true, verificationStatus: data.verificationStatus, ocrNameMatch: data.ocrNameMatch };
        } catch (err) {
            setLoading(false);
            const msg = err.response?.data?.message || 'Helper registration failed.';
            return { success: false, message: msg };
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        navigate('/');
    };

    return (
        <AuthContext.Provider value={{ user, login, register, registerHelper, logout, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
