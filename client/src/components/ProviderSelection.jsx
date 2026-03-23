import React, { useState } from 'react';
import { Star, Check, ShieldCheck, Mail, Phone, Wrench } from 'lucide-react';

const ProviderSelection = ({ helpers, onSelect, onCancel, onConfirm, isSubmitting }) => {
    const [selectedIds, setSelectedIds] = useState([]);

    const toggleHelper = (id) => {
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    return (
        <div className="ps-container">
            <div className="ps-header">
                <h3>Matching Service Providers</h3>
                <p>We found {helpers.length} verified helpers who match your request. Select the ones you'd like to notify.</p>
            </div>

            <div className="ps-grid">
                {helpers.length === 0 ? (
                    <div className="ps-empty">
                        <Wrench size={48} className="ps-empty-icon" />
                        <p>No verified helpers found for this category right now. You can still post your request for others to see later.</p>
                    </div>
                ) : (
                    helpers.map(helper => (
                        <div
                            key={helper.id}
                            className={`ps-card ${selectedIds.includes(helper.id) ? 'selected' : ''}`}
                            onClick={() => toggleHelper(helper.id)}
                        >
                            <div className="ps-card-check">
                                {selectedIds.includes(helper.id) && <Check size={16} />}
                            </div>

                            <div className="ps-avatar">
                                {helper.name.charAt(0)}
                            </div>

                            <div className="ps-info">
                                <div className="ps-name-row">
                                    <h4 className="ps-name">{helper.name}</h4>
                                    <div className="ps-rating">
                                        <Star size={12} fill="#f59e0b" color="#f59e0b" />
                                        <span>{helper.rating}</span>
                                    </div>
                                </div>

                                <div className="ps-badges">
                                    <span className="ps-badge verified">
                                        <ShieldCheck size={10} /> Verified
                                    </span>
                                    {helper.isAvailable && <span className="ps-badge available">Available</span>}
                                </div>

                                <p className="ps-skills">{helper.skills}</p>

                                <div className="ps-contact-preview">
                                    <span><Mail size={12} /> {helper.email}</span>
                                    <span><Phone size={12} /> {helper.phone}</span>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="ps-footer">
                <button className="ps-btn-cancel" onClick={onCancel}>
                    Back to Chat
                </button>
                <button
                    className="ps-btn-confirm"
                    onClick={() => onConfirm(selectedIds)}
                    disabled={isSubmitting}
                >
                    {isSubmitting ? 'Sending Request...' : `Send Request ${selectedIds.length > 0 ? `to ${selectedIds.length}` : 'Broadly (All)'}`}
                </button>
            </div>
        </div>
    );
};

export default ProviderSelection;
