import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import Navbar from '../components/Navbar';
import CaseModal from '../components/CaseModal';
import api from '../utils/api';
import './Cases.css';

const Cases = () => {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCase, setEditingCase] = useState(null);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [caseTypeFilter, setCaseTypeFilter] = useState('');

  useEffect(() => {
    fetchCases();
  }, []);

  const fetchCases = async () => {
    try {
      const response = await api.get('/cases');
      setCases(response.data.cases);
    } catch (error) {
      toast.error('Failed to load cases');
    } finally {
      setLoading(false);
    }
  };

  // Group cases by status
  const getCasesByStatus = (status) => {
    let filtered = cases.filter(c => c.status === status);

    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(c =>
        c.caseNumber.toLowerCase().includes(term) ||
        c.clientName.toLowerCase().includes(term) ||
        c.caseTitle.toLowerCase().includes(term) ||
        c.court.toLowerCase().includes(term)
      );
    }

    // Apply case type filter
    if (caseTypeFilter) {
      filtered = filtered.filter(c => c.caseType === caseTypeFilter);
    }

    return filtered;
  };

  const getStatusCounts = () => {
    return {
      'Open': cases.filter(c => c.status === 'Open').length,
      'In Progress': cases.filter(c => c.status === 'In Progress').length,
      'Pending Review': cases.filter(c => c.status === 'Pending Review').length,
      'Closed': cases.filter(c => c.status === 'Closed').length
    };
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this case?')) {
      return;
    }

    try {
      await api.delete(`/cases/${id}`);
      toast.success('Case deleted successfully');
      fetchCases();
    } catch (error) {
      toast.error('Failed to delete case');
    }
  };

  const handleEdit = (caseItem) => {
    setEditingCase(caseItem);
    setShowModal(true);
  };

  const handleModalClose = () => {
    setShowModal(false);
    setEditingCase(null);
  };

  const handleCaseSubmit = () => {
    fetchCases();
    handleModalClose();
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="container">
          <div className="loading">Loading cases...</div>
        </div>
      </>
    );
  }

  const statusCounts = getStatusCounts();
  const statuses = ['Open', 'In Progress', 'Pending Review', 'Closed'];

  return (
    <>
      <Navbar />
      <div className="container cases-page">
        <div className="cases-header">
          <h1>My Cases</h1>
          <button onClick={() => setShowModal(true)} className="btn btn-primary">
            + Add New Case
          </button>
        </div>

        {/* Filters */}
        <div className="card filters-card">
          <div className="filters-grid-simple">
            <div className="form-group">
              <label>🔍 Search</label>
              <input
                type="text"
                className="form-control"
                placeholder="Search by case number, client, title, court..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Case Type</label>
              <select
                className="form-control"
                value={caseTypeFilter}
                onChange={(e) => setCaseTypeFilter(e.target.value)}
              >
                <option value="">All Types</option>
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
          {(searchTerm || caseTypeFilter) && (
            <button
              className="btn btn-sm btn-outline mt-1"
              onClick={() => {
                setSearchTerm('');
                setCaseTypeFilter('');
              }}
            >
              Clear Filters
            </button>
          )}
        </div>

        {/* Kanban Board - Column Layout */}
        <div className="cases-kanban">
          {statuses.map((status) => {
            const statusCases = getCasesByStatus(status);
            const getStatusIcon = (status) => {
              if (status === 'Open') return '';
              if (status === 'In Progress') return '';
              if (status === 'Pending Review') return '';
              return '';
            };

            const getHealthIcon = (health) => {
              if (health === 'Ready') return '';
              if (health === 'Needs Attention') return '';
              return '';
            };

            return (
              <div key={status} className="kanban-column">
                <div className="column-header">
                  <div className="column-title">
                    <span className="column-icon">{getStatusIcon(status)}</span>
                    <span className="column-label">{status}</span>
                  </div>
                  <span className="column-count">{statusCases.length}</span>
                </div>
                
                <div className="column-body">
                  {statusCases.length > 0 ? (
                    statusCases.map((caseItem) => (
                      <Link 
                        to={`/cases/${caseItem._id}`} 
                        key={caseItem._id} 
                        className="case-card"
                      >
                        <div className="case-card-header">
                          <div className="case-number">
                            {caseItem.caseNumber}
                            {caseItem.hasConflict && (
                              <span className="conflict-badge" title="Conflict detected">!</span>
                            )}
                          </div>
                          <span className="badge badge-info badge-sm">{caseItem.caseType}</span>
                        </div>
                        
                        <h3 className="case-card-title">{caseItem.caseTitle}</h3>
                        <p className="case-card-client">{caseItem.clientName}</p>
                        
                        <div className="case-card-details">
                          <div className="detail-row">
                            <span className="detail-label">Court:</span>
                            <span className="detail-value">{caseItem.court}</span>
                          </div>
                          {caseItem.nextHearingDate && (
                            <div className="detail-row">
                              <span className="detail-label">Hearing:</span>
                              <span className="detail-value">{formatDate(caseItem.nextHearingDate)}</span>
                            </div>
                          )}
                        </div>
                        
                        <div className="case-card-footer">
                          <div className="health-status">
                            {getHealthIcon(caseItem.healthStatus)}
                            <span className="health-text">{caseItem.healthStatus}</span>
                          </div>
                          <div className="prep-score-compact">
                            <div 
                              className="prep-circle"
                              style={{
                                background: `conic-gradient(${
                                  caseItem.preparationScore >= 70 ? '#10b981' : 
                                  caseItem.preparationScore >= 40 ? '#f59e0b' : '#ef4444'
                                } ${caseItem.preparationScore * 3.6}deg, #e5e7eb 0deg)`
                              }}
                            >
                              <div className="prep-inner">{Math.round(caseItem.preparationScore)}%</div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="case-card-actions">
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              handleEdit(caseItem);
                            }}
                            className="btn btn-sm btn-outline"
                          >
                            Edit
                          </button>
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              handleDelete(caseItem._id);
                            }}
                            className="btn btn-sm btn-danger"
                          >
                            Delete
                          </button>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="empty-column">
                      <p>No {status.toLowerCase()} cases</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Case Modal */}
        {showModal && (
          <CaseModal
            caseData={editingCase}
            onClose={handleModalClose}
            onSubmit={handleCaseSubmit}
          />
        )}
      </div>
    </>
  );
};

export default Cases;
