import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import Navbar from '../components/Navbar';
import api from '../utils/api';
import './TodaysList.css';

const TodaysList = () => {
  const [priorityCases, setPriorityCases] = useState([]);
  const [allCases, setAllCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCase, setSelectedCase] = useState('');
  const [priorityLevel, setPriorityLevel] = useState('High');
  const [taskDescription, setTaskDescription] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [priorityRes, casesRes] = await Promise.all([
        api.get('/priority'),
        api.get('/cases')
      ]);
      setPriorityCases(priorityRes.data.priorityCases);
      // Filter out closed cases
      setAllCases(casesRes.data.cases.filter(c => c.status !== 'Closed'));
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToPriority = async (e) => {
    e.preventDefault();
    
    if (!selectedCase) {
      toast.error('Please select a case');
      return;
    }

    try {
      await api.post('/priority', {
        caseId: selectedCase,
        priorityLevel,
        taskDescription
      });
      toast.success('Case added to today\'s list');
      setShowAddModal(false);
      setSelectedCase('');
      setTaskDescription('');
      setPriorityLevel('High');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add case');
    }
  };

  const handleToggleComplete = async (id, completed) => {
    try {
      await api.put(`/priority/${id}`, { completed: !completed });
      toast.success(completed ? 'Marked as incomplete' : 'Marked as complete');
      fetchData();
    } catch (error) {
      toast.error('Failed to update');
    }
  };

  const handleRemove = async (id) => {
    if (!window.confirm('Remove this case from today\'s list?')) {
      return;
    }

    try {
      await api.delete(`/priority/${id}`);
      toast.success('Removed from today\'s list');
      fetchData();
    } catch (error) {
      toast.error('Failed to remove');
    }
  };

  const getPriorityColor = (level) => {
    switch(level) {
      case 'High': return 'priority-high';
      case 'Medium': return 'priority-medium';
      case 'Low': return 'priority-low';
      default: return '';
    }
  };

  const completedCount = priorityCases.filter(p => p.completed).length;
  const totalCount = priorityCases.length;

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="container">
          <div className="loading">Loading today's list...</div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="container todays-list">
        <div className="todays-header">
          <div>
            <h1>Today's Priority List</h1>
            <p className="todays-date">
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </p>
            {totalCount > 0 && (
              <div className="progress-info">
                <span>{completedCount} of {totalCount} tasks completed</span>
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${(completedCount / totalCount) * 100}%` }}
                  ></div>
                </div>
              </div>
            )}
          </div>
          <button onClick={() => setShowAddModal(true)} className="btn btn-primary">
            + Add to Today's List
          </button>
        </div>

        {priorityCases.length > 0 ? (
          <div className="priority-list">
            {priorityCases.map((item) => (
              <div key={item._id} className={`priority-card ${item.completed ? 'completed' : ''}`}>
                <div className="priority-left">
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => handleToggleComplete(item._id, item.completed)}
                    className="priority-checkbox"
                  />
                  <div className={`priority-indicator ${getPriorityColor(item.priorityLevel)}`}></div>
                  <div className="priority-info">
                    <Link 
                      to={`/cases/${item.case._id}`}
                      className={`priority-title ${item.completed ? 'strikethrough' : ''}`}
                    >
                      {item.case.caseTitle}
                    </Link>
                    <div className="priority-meta">
                      <span>{item.case.caseNumber}</span>
                      <span>•</span>
                      <span>{item.case.clientName}</span>
                      {item.taskDescription && (
                        <>
                          <span>•</span>
                          <span>{item.taskDescription}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="priority-right">
                  <span className={`badge badge-${item.priorityLevel.toLowerCase()}`}>
                    {item.priorityLevel}
                  </span>
                  <button 
                    onClick={() => handleRemove(item._id)}
                    className="btn-icon"
                    title="Remove from list"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card">
            <p className="empty-message">
              No tasks in today's priority list. Click "Add to Today's List" to get started!
            </p>
          </div>
        )}

        {/* Add Modal */}
        {showAddModal && (
          <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Add Case to Today's List</h2>
                <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
              </div>
              <form onSubmit={handleAddToPriority} className="modal-form">
                <div className="form-group">
                  <label>Select Case *</label>
                  <select
                    className="form-control"
                    value={selectedCase}
                    onChange={(e) => setSelectedCase(e.target.value)}
                    required
                  >
                    <option value="">Choose a case...</option>
                    {allCases.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.caseNumber} - {c.clientName} - {c.caseTitle}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority Level *</label>
                  <select
                    className="form-control"
                    value={priorityLevel}
                    onChange={(e) => setPriorityLevel(e.target.value)}
                    required
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Task Description (Optional)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={taskDescription}
                    onChange={(e) => setTaskDescription(e.target.value)}
                    placeholder="e.g., Prepare documents, File motion, etc."
                  />
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-outline" onClick={() => setShowAddModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Add to List
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default TodaysList;
