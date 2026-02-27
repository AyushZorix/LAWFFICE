import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import Navbar from '../components/Navbar';
import CaseModal from '../components/CaseModal';
import api from '../utils/api';
import './CaseDetail.css';

const CaseDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [caseData, setCaseData] = useState(null);
  const [notes, setNotes] = useState([]);
  const [timeLogs, setTimeLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [newTask, setNewTask] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  useEffect(() => {
    fetchCase();
  }, [id]);

  const fetchCase = async () => {
    try {
      const response = await api.get(`/cases/${id}`);
      setCaseData(response.data.case);
      setNotes(response.data.notes || []);
      setTimeLogs(response.data.timeLogs || []);
    } catch (error) {
      toast.error('Failed to load case details');
      navigate('/cases');
    } finally {
      setLoading(false);
    }
  };

  const handleChecklistUpdate = async (updatedChecklist) => {
    try {
      await api.put(`/cases/${id}/checklist`, { checklist: updatedChecklist });
      setCaseData(prev => ({ ...prev, checklist: updatedChecklist }));
      fetchCase(); // Re-fetch to get updated scores
    } catch (error) {
      toast.error('Failed to update checklist');
    }
  };

  const toggleChecklistItem = (index) => {
    const updated = [...caseData.checklist];
    updated[index].completed = !updated[index].completed;
    handleChecklistUpdate(updated);
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTask.trim()) return;

    setAddingTask(true);
    try {
      const updatedChecklist = [...caseData.checklist, { task: newTask, completed: false }];
      await api.put(`/cases/${id}/checklist`, { checklist: updatedChecklist });
      setCaseData(prev => ({ ...prev, checklist: updatedChecklist }));
      setNewTask('');
      toast.success('Task added');
      fetchCase(); // Re-fetch to get updated scores
    } catch (error) {
      toast.error('Failed to add task');
    } finally {
      setAddingTask(false);
    }
  };

  const calculateDaysSinceFiling = () => {
    if (!caseData?.filingDate) return 0;
    const filedDate = new Date(caseData.filingDate);
    const today = new Date();
    const diffTime = Math.abs(today - filedDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const calculateDaysUntilHearing = () => {
    if (!caseData?.nextHearingDate) return null;
    const hearingDate = new Date(caseData.nextHearingDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    hearingDate.setHours(0, 0, 0, 0);
    const diffTime = hearingDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    setAddingNote(true);
    try {
      const response = await api.post(`/cases/${id}/notes`, { note: newNote });
      setNotes([response.data.note, ...notes]);
      setNewNote('');
      toast.success('Note added');
    } catch (error) {
      toast.error('Failed to add note');
    } finally {
      setAddingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    if (!window.confirm('Delete this note?')) return;

    try {
      await api.delete(`/cases/${id}/notes/${noteId}`);
      setNotes(notes.filter(n => n._id !== noteId));
      toast.success('Note deleted');
    } catch (error) {
      toast.error('Failed to delete note');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this case?')) {
      return;
    }

    try {
      await api.delete(`/cases/${id}`);
      toast.success('Case deleted successfully');
      navigate('/cases');
    } catch (error) {
      toast.error('Failed to delete case');
    }
  };

  const handleEditSubmit = () => {
    fetchCase();
    setShowEditModal(false);
  };

  const formatDate = (date) => {
    if (!date) return 'Not set';
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatDateTime = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const getHealthIcon = (health) => {
    if (health === 'Ready') return '';
    if (health === 'Needs Attention') return '';
    return '';
  };

  const getStatusBadgeClass = (status) => {
    switch(status) {
      case 'Open': return 'badge-primary';
      case 'In Progress': return 'badge-success';
      case 'Pending Review': return 'badge-warning';
      case 'Closed': return 'badge-secondary';
      default: return 'badge-secondary';
    }
  };

  const getDeadlineRiskBadge = (date) => {
    if (!date) return null;
    
    const now = new Date();
    const hearing = new Date(date);
    const hoursUntil = (hearing - now) / (1000 * 60 * 60);
    
    if (hoursUntil <= 24) return <span className="badge badge-danger">Urgent! (≤24h)</span>;
    if (hoursUntil <= 168) return <span className="badge badge-warning">This Week</span>;
    return <span className="badge badge-success">Safe</span>;
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="container">
          <div className="loading">Loading case details...</div>
        </div>
      </>
    );
  }

  if (!caseData) {
    return null;
  }

  return (
    <>
      <Navbar />
      <div className="container case-detail">
        <div className="case-detail-header">
          <div>
            <Link to="/cases" className="back-link">← Back to Cases</Link>
            <h1>{caseData.caseTitle}</h1>
            <div className="case-meta">
              <span className="case-number">Case #{caseData.caseNumber}</span>
              <span className={`badge ${getStatusBadgeClass(caseData.status)}`}>
                {caseData.status}
              </span>
              <span className="badge badge-info">{caseData.caseType}</span>
              <span className="health-badge">
                {getHealthIcon(caseData.healthStatus)} {caseData.healthStatus}
              </span>
              {caseData.hasConflict && (
                <span className="badge badge-warning" title={caseData.conflictDetails}>
                  Conflict
                </span>
              )}
            </div>
          </div>
          <div className="case-actions">
            <button onClick={() => setShowEditModal(true)} className="btn btn-primary">
              Edit Case
            </button>
            <button onClick={handleDelete} className="btn btn-danger">
              Delete Case
            </button>
          </div>
        </div>

        {/* Conflict Warning */}
        {caseData.hasConflict && (
          <div className="alert alert-warning">
            <h4>Conflict of Interest Detected</h4>
            <p>This case has potential conflicts. Please review the case details carefully.</p>
          </div>
        )}

        <div className="case-detail-grid">
          {/* Preparation Score Card */}
          <div className="card">
            <h2 className="card-title">Preparation Status</h2>
            <div className="prep-score-large">
              <div className="score-circle" style={{
                background: `conic-gradient(
                  ${caseData.preparationScore >= 70 ? '#10b981' : 
                    caseData.preparationScore >= 40 ? '#f59e0b' : '#ef4444'} ${caseData.preparationScore * 3.6}deg,
                  #e5e7eb 0deg
                )`
              }}>
                <div className="score-inner">
                  <span className="score-value">{Math.round(caseData.preparationScore)}%</span>
                  <span className="score-label">Ready</span>
                </div>
              </div>
              <p className="score-description">
                {caseData.checklist.filter(i => i.completed).length} of {caseData.checklist.length} tasks completed
              </p>
            </div>
          </div>

          {/* Time Tracker Card */}
          <div className="card">
            <h2 className="card-title">Case Timeline</h2>
            <div className="time-tracker">
              <div className="timeline-item">
                <span className="time-label">Days Since Filing:</span>
                <span className="time-value">{calculateDaysSinceFiling()} days</span>
              </div>
              {caseData.nextHearingDate && (
                <div className="timeline-item timeline-hearing">
                  <span className="time-label">Days Until Next Hearing:</span>
                  <span className="time-value time-value-hearing">
                    {calculateDaysUntilHearing() === 0 ? 'Today' : 
                     calculateDaysUntilHearing() === 1 ? 'Tomorrow' :
                     calculateDaysUntilHearing() < 0 ? 'Overdue' :
                     `${calculateDaysUntilHearing()} days`}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Client Information */}
          <div className="card">
            <h2 className="card-title">Client Information</h2>
            <div className="detail-row">
              <span className="detail-label">Client Name:</span>
              <span className="detail-value">{caseData.clientName}</span>
            </div>
            {caseData.clientEmail && (
              <div className="detail-row">
                <span className="detail-label">Email:</span>
                <span className="detail-value">{caseData.clientEmail}</span>
              </div>
            )}
            {caseData.clientPhone && (
              <div className="detail-row">
                <span className="detail-label">Phone:</span>
                <span className="detail-value">{caseData.clientPhone}</span>
              </div>
            )}
            {caseData.opposingParty && (
              <div className="detail-row">
                <span className="detail-label">Opposing Party:</span>
                <span className="detail-value">{caseData.opposingParty}</span>
              </div>
            )}
          </div>

          {/* Court Information */}
          <div className="card">
            <h2 className="card-title">Court Information</h2>
            <div className="detail-row">
              <span className="detail-label">Court:</span>
              <span className="detail-value">{caseData.court}</span>
            </div>
            {caseData.judge && (
              <div className="detail-row">
                <span className="detail-label">Judge:</span>
                <span className="detail-value">{caseData.judge}</span>
              </div>
            )}
            {caseData.opposingCounsel && (
              <div className="detail-row">
                <span className="detail-label">Opposing Counsel:</span>
                <span className="detail-value">{caseData.opposingCounsel}</span>
              </div>
            )}
          </div>

          {/* Important Dates */}
          <div className="card-wide dates-section">
            <h2 className="card-title">Important Dates</h2>
            <div className="dates-grid">
              <div className="date-item">
                <span className="detail-label">Filing Date:</span>
                <span className="detail-value">{formatDate(caseData.filingDate)}</span>
              </div>
              <div className="date-item">
                <span className="detail-label">Next Hearing:</span>
                <span className="detail-value highlight">
                  {caseData.nextHearingDate ? formatDate(caseData.nextHearingDate) : 'Not scheduled'}
                </span>
              </div>
              {caseData.nextHearingDate && (
                <div className="date-item">
                  <span className="detail-label">Deadline Risk:</span>
                  <span className="detail-value">
                    {getDeadlineRiskBadge(caseData.nextHearingDate)}
                  </span>
                </div>
              )}
              <div className="date-item">
                <span className="detail-label">Created:</span>
                <span className="detail-value">{formatDate(caseData.createdAt)}</span>
              </div>
              <div className="date-item">
                <span className="detail-label">Last Updated:</span>
                <span className="detail-value">{formatDate(caseData.updatedAt)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Case Preparation Checklist */}
        <div className="card">
          <h2 className="card-title">Case Preparation Checklist ({caseData.caseType})</h2>
          <form onSubmit={handleAddTask} className="add-task-form">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="Add a new task..."
              className="task-input"
            />
            <button type="submit" disabled={addingTask} className="btn btn-primary btn-sm">
              {addingTask ? 'Adding...' : 'Add Task'}
            </button>
          </form>
          <div className="checklist">
            {caseData.checklist && caseData.checklist.length > 0 ? (
              caseData.checklist.map((item, index) => (
                <div key={item._id || index} className="checklist-item">
                  <label className="checkbox-container">
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={() => toggleChecklistItem(index)}
                    />
                    <span className={item.completed ? 'completed' : ''}>{item.task}</span>
                  </label>
                  {item.completedAt && (
                    <span className="completed-date">
                      ✓ {formatDateTime(item.completedAt)}
                    </span>
                  )}
                </div>
              ))
            ) : (
              <p className="empty-message">No checklist items</p>
            )}
          </div>
        </div>

        {/* Quick Case Notes */}
        <div className="card">
          <h2 className="card-title">Quick Case Notes</h2>
          <form onSubmit={handleAddNote} className="note-form">
            <textarea
              className="form-control"
              placeholder="Add a quick note about this case..."
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              rows="3"
            />
            <button type="submit" className="btn btn-primary" disabled={addingNote || !newNote.trim()}>
              {addingNote ? 'Adding...' : 'Add Note'}
            </button>
          </form>
          
          <div className="notes-list">
            {notes.length > 0 ? (
              notes.map((note) => (
                <div key={note._id} className="note-item">
                  <div className="note-header">
                    <span className="note-date">{formatDateTime(note.createdAt)}</span>
                    <button
                      onClick={() => handleDeleteNote(note._id)}
                      className="btn-icon-delete"
                      title="Delete note"
                    >
                      Delete
                    </button>
                  </div>
                  <p className="note-content">{note.note}</p>
                </div>
              ))
            ) : (
              <p className="empty-message">No notes yet</p>
            )}
          </div>
        </div>

        {/* Time Logs History */}
        {timeLogs.length > 0 && (
          <div className="card">
            <h2 className="card-title">⏰ Time Log History</h2>
            <div className="time-logs">
              {timeLogs.map((log) => (
                <div key={log._id} className="time-log-item">
                  <div className="log-info">
                    <span className="log-date">{formatDateTime(log.startTime)}</span>
                    {log.endTime && (
                      <span className="log-duration">{formatDuration(log.duration)}</span>
                    )}
                  </div>
                  {log.description && (
                    <p className="log-description">{log.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Description */}
        {caseData.description && (
          <div className="card">
            <h2 className="card-title">Case Description</h2>
            <p className="case-description">{caseData.description}</p>
          </div>
        )}

        {/* Notes */}
        {caseData.notes && (
          <div className="card">
            <h2 className="card-title">Additional Notes</h2>
            <p className="case-notes">{caseData.notes}</p>
          </div>
        )}

        {showEditModal && (
          <CaseModal
            caseData={caseData}
            onClose={() => setShowEditModal(false)}
            onSubmit={handleEditSubmit}
          />
        )}
      </div>
    </>
  );
};

export default CaseDetail;
