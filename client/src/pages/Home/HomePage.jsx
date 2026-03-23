import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import './home.css';

/* ── Scroll-reveal hook ── */
function useReveal() {
    useEffect(() => {
        const els = document.querySelectorAll('.reveal');
        const io = new IntersectionObserver(
            (entries) => entries.forEach((e) => {
                if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
            }),
            { threshold: 0.12 }
        );
        els.forEach((el) => io.observe(el));
        return () => io.disconnect();
    }, []);
}

export default function HomePage() {
    useReveal();

    return (
        <div className="home-page">

            {/* ══════════════════ NAV ══════════════════ */}
            <nav className="home-nav">
                <div className="nav-logo">
                    <span className="logo-dot"></span>
                    MATCH<span>.IO</span>
                </div>
                <ul className="nav-links">
                    <li><a href="#hero">Home</a></li>
                    <li><a href="#how">How It Works</a></li>
                    <li><a href="#services">Services</a></li>
                    <li><a href="#join">Join Us</a></li>
                </ul>
                <div className="nav-cta">
                    <Link to="/login" className="nav-btn-ghost">Sign In</Link>
                    <Link to="/register" className="nav-btn-solid">Apply Now</Link>
                </div>
            </nav>

            {/* ══════════════════ HERO ══════════════════ */}
            <section id="hero" className="hero-section">
                <div className="hero-inner">
                    {/* Text */}
                    <div className="hero-text">
                        <div className="hero-chip reveal">Smart Community Platform</div>
                        <h1 className="reveal">
                            Connect with<br />
                            <em>verified helpers</em><br />
                            near you.
                        </h1>
                        <p className="reveal">
                            Match.io links you with skilled, admin-verified service helpers in your community —
                            quickly, safely, and affordably. From plumbing to IT support, we've got you covered.
                        </p>

                    </div>

                    {/* Visual */}
                    <div className="hero-visual reveal">
                        <div className="hero-image-wrap">
                            <div className="hero-img-main">
                                <img src="/hero-handshake.png" alt="Professional helper connecting with client" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                            </div>

                            {/* Floating badge 1 */}
                            <div className="hero-badge">
                                <div className="badge-icon">✅</div>
                                <div className="badge-text">
                                    <strong>100% Verified</strong>
                                    <span>All helpers are ID checked</span>
                                </div>
                            </div>

                            {/* Floating badge 2 */}
                            <div className="hero-badge2">
                                <strong>500+</strong>
                                <span>Active Helpers</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ══════════════════ HOW IT WORKS ══════════════════ */}
            <section id="how" className="how-section">
                <div className="section-container">
                    <div className="section-header reveal">
                        <div className="section-chip">How It Works</div>
                        <h2>Simple. Fast. Trusted.</h2>
                        <p>Three easy steps to get the help you need or start earning as a helper.</p>
                    </div>

                    <div className="steps-grid">
                        <div className="step-card reveal">
                            <div className="step-number">01</div>
                            <div className="step-icon">📝</div>
                            <h3>Register & Select Role</h3>
                            <p>Create an account as either a Requester who needs help, or a Helper who provides services.</p>
                        </div>
                        <div className="step-card reveal">
                            <div className="step-number">02</div>
                            <div className="step-icon">🔍</div>
                            <h3>Get Verified</h3>
                            <p>Helpers upload their ID and skills. Our admin team reviews and approves every profile manually.</p>
                        </div>
                        <div className="step-card reveal">
                            <div className="step-number">03</div>
                            <div className="step-icon">🎯</div>
                            <h3>Match & Connect</h3>
                            <p>Requesters post needs, verified helpers respond. Get help within hours from someone you can trust.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ══════════════════ STATS ══════════════════ */}
            <section className="stats-section">
                <div className="stats-inner">
                    <div className="stats-item reveal">
                        <div className="stats-num">500+</div>
                        <div className="stats-label">Verified Helpers</div>
                    </div>
                    <div className="stats-item reveal">
                        <div className="stats-num">2,400+</div>
                        <div className="stats-label">Tasks Completed</div>
                    </div>
                    <div className="stats-item reveal">
                        <div className="stats-num">98%</div>
                        <div className="stats-label">Satisfaction Rate</div>
                    </div>
                    <div className="stats-item reveal">
                        <div className="stats-num">12+</div>
                        <div className="stats-label">Service Categories</div>
                    </div>
                </div>
            </section>

            {/* ══════════════════ SERVICES ══════════════════ */}
            <section id="services" className="services-section">
                <div className="section-container">
                    <div className="section-header reveal">
                        <div className="section-chip">Services</div>
                        <h2>What Can Helpers Do?</h2>
                        <p>Browse our growing categories of skilled community helpers.</p>
                    </div>

                    <div className="services-grid">
                        {[
                            { emoji: '🔧', title: 'Plumbing', desc: 'Pipe repairs, installations & leak fixes.' },
                            { emoji: '⚡', title: 'Electrical', desc: 'Wiring, switches & appliance installation.' },
                            { emoji: '💻', title: 'IT Support', desc: 'Laptop repairs, networking & software help.' },
                            { emoji: '🧹', title: 'Cleaning', desc: 'Home, office & deep cleaning services.' },
                            { emoji: '🚗', title: 'Transport', desc: 'Goods delivery & local moving assistance.' },
                            { emoji: '📚', title: 'Tutoring', desc: 'Academic support for all age groups.' },
                            { emoji: '🌿', title: 'Gardening', desc: 'Lawn care, planting & garden maintenance.' },
                            { emoji: '🍳', title: 'Cooking', desc: 'Home cooking, meal prep & catering help.' },
                        ].map((s, i) => (
                            <div key={i} className="service-card reveal">
                                <div className="service-emoji">{s.emoji}</div>
                                <h4>{s.title}</h4>
                                <p>{s.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ══════════════════ JOIN SECTION ══════════════════ */}
            <section id="join" className="join-section">
                <div className="join-inner">
                    {/* Left — Text */}
                    <div className="join-text">
                        <div className="section-chip reveal">Join the Platform</div>
                        <h2 className="reveal">Become a <em>verified helper</em> today.</h2>
                        <p className="reveal">
                            Register in minutes, upload your documents, and start accepting service requests
                            from real people in your community who need your skills.
                        </p>
                        <Link to="/register" className="btn-primary-light reveal">
                            Register as Helper →
                        </Link>
                    </div>

                    {/* Right — Cards */}
                    <div className="join-visual">
                        {[
                            { icon: '🔒', title: 'Secure Verification', desc: 'Your identity is verified by a real admin — no bots.' },
                            { icon: '💰', title: 'Earn On Your Terms', desc: 'Accept only the requests that suit your schedule.' },
                            { icon: '⭐', title: 'Build Your Reputation', desc: 'Earn ratings after each completed task.' },
                            { icon: '📍', title: 'Work Locally', desc: 'Connect with people in your own community.' },
                        ].map((c, i) => (
                            <div key={i} className="join-card reveal">
                                <div className="join-card-icon">{c.icon}</div>
                                <div>
                                    <h4>{c.title}</h4>
                                    <p>{c.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ══════════════════ FOOTER ══════════════════ */}
            <footer className="home-footer">
                <div className="footer-inner">
                    <div className="footer-top">
                        <div>
                            <div className="footer-brand-name">
                                <span className="logo-dot"></span>
                                MATCH<span>.IO</span>
                            </div>
                            <p className="footer-brand-desc">
                                Smart community service matching — connecting verified helpers with people who need them.
                            </p>
                        </div>
                        <div className="footer-col">
                            <h5>Platform</h5>
                            <a href="#hero">Home</a>
                            <a href="#how">How It Works</a>
                            <a href="#services">Services</a>
                            <a href="#join">Join Us</a>
                        </div>
                        <div className="footer-col">
                            <h5>Account</h5>
                            <Link to="/login">Sign In</Link>
                            <Link to="/register">Register</Link>
                            <Link to="/register">Apply as Helper</Link>
                        </div>
                        <div className="footer-col">
                            <h5>Legal</h5>
                            <a href="#">Privacy Policy</a>
                            <a href="#">Terms of Service</a>
                            <a href="#">Cookie Policy</a>
                        </div>
                    </div>
                    <div className="footer-bottom">
                        <p className="footer-copy">© 2026 Match.io. All rights reserved.</p>
                        <p className="footer-copy">Built with ❤️ for the community.</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
