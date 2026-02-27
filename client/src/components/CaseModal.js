import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import api from '../utils/api';
import './CaseModal.css';

const CaseModal = ({ caseData, onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    caseNumber: '',
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    opposingParty: '',
    caseTitle: '',
    caseType: 'Civil',
    status: 'Open',
    court: '',
    judge: '',
    opposingCounsel: '',
    filingDate: '',
    nextHearingDate: '',
    description: '',
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [autoGenerateId, setAutoGenerateId] = useState(!caseData);
  const [conflictWarning, setConflictWarning] = useState(null);
  const [checkingConflict, setCheckingConflict] = useState(false);

  useEffect(() => {
    if (caseData) {
      setFormData({
        ...caseData,
        clientEmail: caseData.clientEmail || '',
        clientPhone: caseData.clientPhone || '',
        opposingParty: caseData.opposingParty || '',
        filingDate: caseData.filingDate ? caseData.filingDate.split('T')[0] : '',
        nextHearingDate: caseData.nextHearingDate ? caseData.nextHearingDate.split('T')[0] : ''
      });
    }
  }, [caseData]);

  // Auto-generate case ID when court and case type are selected
  useEffect(() => {
    if (autoGenerateId && formData.court && formData.caseType && !caseData) {
      generateCaseId();
    }
  }, [formData.court, formData.caseType, autoGenerateId]);

  // Check for conflicts when relevant fields change
  useEffect(() => {
    if (formData.clientName || formData.opposingParty) {
      const timer = setTimeout(() => {
        checkConflict();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [formData.clientName, formData.opposingParty, formData.opposingCounsel]);

  const generateCaseId = async () => {
    try {
      const response = await api.post('/cases/generate-id', {
        court: formData.court,
        caseType: formData.caseType
      });
      setFormData(prev => ({ ...prev, caseNumber: response.data.caseNumber }));
    } catch (error) {
      console.error('Failed to generate case ID');
    }
  };

  const checkConflict = async () => {
    setCheckingConflict(true);
    try {
      const response = await api.post('/cases/check-conflict', {
        clientName: formData.clientName,
        opposingParty: formData.opposingParty,
        opposingCounsel: formData.opposingCounsel,
        currentCaseId: caseData?._id
      });
      
      if (response.data.hasConflict) {
        setConflictWarning(response.data.conflicts);
      } else {
        setConflictWarning(null);
      }
    } catch (error) {
      console.error('Failed to check conflict');
    } finally {
      setCheckingConflict(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const submitData = { ...formData, autoGenerateId };
      
      if (caseData) {
        // Update existing case
        await api.put(`/cases/${caseData._id}`, submitData);
        toast.success('Case updated successfully');
      } else {
        // Create new case
        const response = await api.post('/cases', submitData);
        if (response.data.conflictWarning) {
          toast.warning('Case created with conflict warnings!');
        } else {
          toast.success('Case created successfully');
        }
      }
      onSubmit();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{caseData ? 'Edit Case' : 'Add New Case'}</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          {/* Conflict Warning */}
          {conflictWarning && conflictWarning.length > 0 && (
            <div className="conflict-warning-box">
              <h4>Conflict of Interest Detected</h4>
              {conflictWarning.map((conflict, index) => (
                <div key={index} className="conflict-item">
                  <p className="conflict-message">{conflict.message}</p>
                  {conflict.cases && conflict.cases.length > 0 && (
                    <ul className="conflict-cases">
                      {conflict.cases.map((c, i) => (
                        <li key={i}>
                          <strong>{c.caseNumber}</strong>: {c.caseTitle} 
                          {c.clientName && ` - ${c.clientName}`}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
              <p className="conflict-note">Please review carefully before proceeding.</p>
            </div>
          )}

          {/* Auto Generate ID Toggle */}
          {!caseData && (
            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={autoGenerateId}
                  onChange={(e) => setAutoGenerateId(e.target.checked)}
                />
                <span>Auto-generate Case ID</span>
              </label>
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label>Court *</label>
              <input
                type="text"
                name="court"
                className="form-control"
                value={formData.court}
                onChange={handleChange}
                placeholder="e.g., Supreme Court"
                required
              />
            </div>
            <div className="form-group">
              <label>Case Type *</label>
              <select
                name="caseType"
                className="form-control"
                value={formData.caseType}
                onChange={handleChange}
                required
              >
                <option value="Criminal">Criminal</option>
                <option value="Civil">Civil</option>
                <option value="Family">Family</option>
                <option value="Corporate">Corporate</option>
                <option value="Property">Property</option>
                <option value="Tax">Tax</option>
                <option value="Labor">Labor</option>
                <option value="Constitutional">Constitutional</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Case Number * {autoGenerateId && !caseData && <span className="badge-info-small">Auto-Generated</span>}</label>
              <input
                type="text"
                name="caseNumber"
                className="form-control"
                value={formData.caseNumber}
                onChange={handleChange}
                readOnly={autoGenerateId && !caseData}
                required
              />
            </div>
            <div className="form-group">
              <label>Status *</label>
              <select
                name="status"
                className="form-control"
                value={formData.status}
                onChange={handleChange}
                required
              >
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Pending Review">Pending Review</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Client Name * {checkingConflict && <span className="checking-text">Checking...</span>}</label>
              <input
                type="text"
                name="clientName"
                className="form-control"
                value={formData.clientName}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Client Email</label>
              <input
                type="email"
                name="clientEmail"
                className="form-control"
                value={formData.clientEmail}
                onChange={handleChange}
                placeholder="client@example.com"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Client Phone</label>
              <input
                type="tel"
                name="clientPhone"
                className="form-control"
                value={formData.clientPhone}
                onChange={handleChange}
                placeholder="+1 234 567 8900"
              />
            </div>
            <div className="form-group">
              <label>Opposing Party {checkingConflict && <span className="checking-text">Checking...</span>}</label>
              <input
                type="text"
                name="opposingParty"
                className="form-control"
                value={formData.opposingParty}
                onChange={handleChange}
                placeholder="Name of opposing party"
              />
            </div>
          </div>

          <div className="form-group">
            <label>Case Title *</label>
            <input
              type="text"
              name="caseTitle"
              className="form-control"
              value={formData.caseTitle}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Judge</label>
              <input
                type="text"
                name="judge"
                className="form-control"
                value={formData.judge}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>Opposing Counsel</label>
              <input
                type="text"
                name="opposingCounsel"
                className="form-control"
                value={formData.opposingCounsel}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Filing Date *</label>
              <input
                type="date"
                name="filingDate"
                className="form-control"
                value={formData.filingDate}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Next Hearing Date</label>
              <input
                type="date"
                name="nextHearingDate"
                className="form-control"
                value={formData.nextHearingDate}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              className="form-control"
              value={formData.description}
              onChange={handleChange}
              rows="3"
            />
          </div>

          <div className="form-group">
            <label>Notes</label>
            <textarea
              name="notes"
              className="form-control"
              value={formData.notes}
              onChange={handleChange}
              rows="3"
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : (caseData ? 'Update Case' : 'Create Case')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CaseModal;
