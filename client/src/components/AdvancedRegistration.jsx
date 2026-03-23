import React, { useState } from 'react';
import { Upload, FileText, Loader } from 'lucide-react';
import '../assets/advanced-registration.css';

const AdvancedRegistration = ({ onComplete }) => {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);

    // Step 1 — Skills & Certificate
    const [skills, setSkills] = useState('');
    const [skillDetails, setSkillDetails] = useState('');
    const [certificateFile, setCertificateFile] = useState(null);

    // Step 2 — Documents
    const [idFile, setIdFile] = useState(null);
    const [idPreviewUrl, setIdPreviewUrl] = useState(null);
    const [selfieFile, setSelfieFile] = useState(null);
    const [selfiePreviewUrl, setSelfiePreviewUrl] = useState(null);

    const handleIdUpload = (e) => {
        const file = e.target.files[0];
        if (file) { setIdFile(file); setIdPreviewUrl(URL.createObjectURL(file)); }
    };

    const handleSelfieUpload = (e) => {
        const file = e.target.files[0];
        if (file) { setSelfieFile(file); setSelfiePreviewUrl(URL.createObjectURL(file)); }
    };

    // Final submit
    const handleSubmit = async () => {
        if (!idFile) {
            alert('Please upload your Government ID to proceed.');
            return;
        }
        setLoading(true);
        await onComplete({ skills, skillDetails, idFile, selfieFile, certificateFile });
        setLoading(false);
    };

    return (
        <div className="advanced-registration-wrapper">
            {/* Progress Steps */}
            <div className="registration-progress" style={{ gridTemplateColumns: '1fr auto 1fr' }}>
                <div className={`step ${step >= 1 ? 'active' : ''}`}>1. Skills</div>
                <div className="step-line"></div>
                <div className={`step ${step >= 2 ? 'active' : ''}`}>2. Documents</div>
            </div>

            <div className="registration-card">
                {/* ── STEP 1: Skills & Certificate ───────────────────────────────── */}
                {step === 1 && (
                    <div className="step-content">
                        <div className="step-header">
                            <h3>Professional Profile</h3>
                            <p>Tell us about your skills and experience.</p>
                        </div>

                        <div className="form-group">
                            <label>Primary Skills <span style={{ color: '#ef4444' }}>*</span></label>
                            <input
                                type="text"
                                placeholder="e.g. Plumbing, IT Support, Babysitting"
                                value={skills}
                                onChange={e => setSkills(e.target.value)}
                                className="input-field"
                            />
                        </div>

                        <div className="form-group">
                            <label>Experience Details</label>
                            <textarea
                                placeholder="Describe your experience, years in the field, tools used..."
                                value={skillDetails}
                                onChange={e => setSkillDetails(e.target.value)}
                                className="input-field textarea"
                                rows="4"
                            />
                        </div>

                        <div className="form-group">
                            <label>Skill Certification (Optional)</label>
                            <div className="upload-box">
                                <Upload size={24} />
                                <span>Upload PDF or Image of certification</span>
                                <input type="file" onChange={e => setCertificateFile(e.target.files[0])} accept="image/*,.pdf" />
                            </div>
                            {certificateFile && <span className="file-name success-text">✓ {certificateFile.name}</span>}
                        </div>

                        <div className="step-actions">
                            <button
                                className="primary-btn"
                                disabled={!skills}
                                style={{ marginLeft: 'auto' }}
                                onClick={() => setStep(2)}
                            >
                                Next: Upload Documents →
                            </button>
                        </div>
                    </div>
                )}

                {/* ── STEP 2: Document Upload ─────────────────────────────────────── */}
                {step === 2 && (
                    <div className="step-content">
                        <div className="step-header">
                            <h3>Identity Verification</h3>
                            <p>Upload your Government ID. Our system will manually review your documents.</p>
                        </div>

                        {loading ? (
                            <div className="verification-loading">
                                <Loader className="spin-icon" size={48} />
                                <h4>Submitting your documents...</h4>
                                <p>Please wait.</p>
                            </div>
                        ) : (
                            <div className="verification-grid">
                                {/* Left: Government ID */}
                                <div className="verification-column">
                                    <h4>1. Government ID <span style={{ color: '#ef4444' }}>*</span></h4>
                                    <p className="sub-text">Driver's License, Aadhaar, Passport, or any national ID.</p>

                                    {!idPreviewUrl ? (
                                        <div className="upload-box lg">
                                            <FileText size={32} />
                                            <span>Click to upload ID Card</span>
                                            <input type="file" onChange={handleIdUpload} accept="image/*" />
                                        </div>
                                    ) : (
                                        <div className="image-preview">
                                            <img src={idPreviewUrl} alt="ID Preview" />
                                            <button className="text-btn" onClick={() => { setIdFile(null); setIdPreviewUrl(null); }}>Remove</button>
                                        </div>
                                    )}

                                    <div style={{ marginTop: '12px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '10px 12px', fontSize: '12px', color: '#16a34a' }}>
                                        <strong>🔍 Manual Verification:</strong> An admin will review your documents before approving your profile.
                                    </div>
                                </div>

                                {/* Right: Selfie (optional) */}
                                <div className="verification-column">
                                    <h4>2. Selfie Photo <span style={{ color: '#94a3b8', fontSize: '12px', fontWeight: 400 }}>(Optional)</span></h4>
                                    <p className="sub-text">A clear photo of your face for the admin to visually verify.</p>

                                    {!selfiePreviewUrl ? (
                                        <div className="upload-box lg">
                                            <Upload size={32} />
                                            <span>Click to upload selfie photo</span>
                                            <input type="file" onChange={handleSelfieUpload} accept="image/*" />
                                        </div>
                                    ) : (
                                        <div className="image-preview">
                                            <img src={selfiePreviewUrl} alt="Selfie Preview" />
                                            <button className="text-btn" onClick={() => { setSelfieFile(null); setSelfiePreviewUrl(null); }}>Remove Photo</button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {!loading && (
                            <div className="step-actions">
                                <button className="secondary-btn" onClick={() => setStep(1)}>← Back</button>
                                <button
                                    className="primary-btn"
                                    disabled={!idFile}
                                    onClick={handleSubmit}
                                >
                                    Complete Verification ✓
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdvancedRegistration;
