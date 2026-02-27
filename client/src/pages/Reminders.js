import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import Navbar from '../components/Navbar';
import api from '../utils/api';
import { formatDistanceToNow } from 'date-fns';
import './Reminders.css';

const Reminders = () => {
  const [reminders, setReminders] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReminders();
  }, []);

  const fetchReminders = async () => {
    try {
      const response = await api.get('/dashboard/reminders');
      setReminders(response.data);
    } catch (error) {
      toast.error('Failed to load reminders');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getUrgencyClass = (date) => {
    const now = new Date();
    const hearingDate = new Date(date);
    const diffDays = Math.ceil((hearingDate - now) / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) return 'urgent-today';
    if (diffDays === 1) return 'urgent-tomorrow';
    if (diffDays <= 3) return 'urgent-soon';
    return 'urgent-normal';
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="container">
          <div className="loading">Loading reminders...</div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="container reminders-page">
        <div className="reminders-header">
          <h1>🔔 Hearing Reminders</h1>
          <Link to="/cases" className="btn btn-primary">
            View All Cases
          </Link>
        </div>

        {/* Today's Hearings */}
        {reminders.todayHearings.length > 0 && (
          <div className="card urgent-section">
            <h2 className="card-title">TODAY's Hearings</h2>
            <div className="reminders-list">
              {reminders.todayHearings.map((hearing) => (
                <div key={hearing._id} className="reminder-card urgent-today">
                  <div className="reminder-date-badge">
                    <div className="badge-time">TODAY</div>
                    <div className="badge-date">{formatTime(hearing.nextHearingDate)}</div>
                  </div>
                  <div className="reminder-content">
                    <Link to={`/cases/${hearing._id}`} className="reminder-title">
                      {hearing.caseTitle}
                    </Link>
                    <div className="reminder-details">
                      <span>{hearing.caseNumber}</span>
                      <span>•</span>
                      <span>{hearing.clientName}</span>
                    </div>
                    <div className="reminder-location">
                      <span>{hearing.court}</span>
                      {hearing.judge && (
                        <>
                          <span>•</span>
                          <span>{hearing.judge}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="reminder-urgency">
                    <span className="badge badge-danger">URGENT</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tomorrow's Hearings */}
        {reminders.tomorrowHearings.length > 0 && (
          <div className="card">
            <h2 className="card-title">Tomorrow's Hearings</h2>
            <div className="reminders-list">
              {reminders.tomorrowHearings.map((hearing) => (
                <div key={hearing._id} className="reminder-card urgent-tomorrow">
                  <div className="reminder-date-badge">
                    <div className="badge-time">TOMORROW</div>
                    <div className="badge-date">{formatTime(hearing.nextHearingDate)}</div>
                  </div>
                  <div className="reminder-content">
                    <Link to={`/cases/${hearing._id}`} className="reminder-title">
                      {hearing.caseTitle}
                    </Link>
                    <div className="reminder-details">
                      <span>{hearing.caseNumber}</span>
                      <span>•</span>
                      <span>{hearing.clientName}</span>
                    </div>
                    <div className="reminder-location">
                      <span>{hearing.court}</span>
                      {hearing.judge && (
                        <>
                          <span>•</span>
                          <span>{hearing.judge}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="reminder-urgency">
                    <span className="badge badge-warning">Tomorrow</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* This Week's Hearings */}
        {reminders.thisWeekHearings.length > 0 && (
          <div className="card">
            <h2 className="card-title">This Week's Hearings</h2>
            <div className="reminders-list">
              {reminders.thisWeekHearings
                .filter(h => 
                  !reminders.todayHearings.find(t => t._id === h._id) &&
                  !reminders.tomorrowHearings.find(t => t._id === h._id)
                )
                .map((hearing) => (
                  <div key={hearing._id} className={`reminder-card ${getUrgencyClass(hearing.nextHearingDate)}`}>
                    <div className="reminder-date-badge">
                      <div className="badge-time">{formatDate(hearing.nextHearingDate)}</div>
                      <div className="badge-date">{formatTime(hearing.nextHearingDate)}</div>
                    </div>
                    <div className="reminder-content">
                      <Link to={`/cases/${hearing._id}`} className="reminder-title">
                        {hearing.caseTitle}
                      </Link>
                      <div className="reminder-details">
                        <span>📋 {hearing.caseNumber}</span>
                        <span>•</span>
                        <span>👤 {hearing.clientName}</span>
                      </div>
                      <div className="reminder-location">
                        <span>🏛️ {hearing.court}</span>
                        {hearing.judge && (
                          <>
                            <span>•</span>
                            <span>⚖️ {hearing.judge}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="reminder-time-remaining">
                      {formatDistanceToNow(new Date(hearing.nextHearingDate), { addSuffix: true })}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* All Upcoming Hearings */}
        {reminders.allUpcomingHearings.length > reminders.thisWeekHearings.length && (
          <div className="card">
            <h2 className="card-title">Other Upcoming Hearings</h2>
            <div className="reminders-list">
              {reminders.allUpcomingHearings
                .filter(h => !reminders.thisWeekHearings.find(t => t._id === h._id))
                .map((hearing) => (
                  <div key={hearing._id} className="reminder-card urgent-normal">
                    <div className="reminder-date-badge">
                      <div className="badge-time">{formatDate(hearing.nextHearingDate)}</div>
                      <div className="badge-date">{formatTime(hearing.nextHearingDate)}</div>
                    </div>
                    <div className="reminder-content">
                      <Link to={`/cases/${hearing._id}`} className="reminder-title">
                        {hearing.caseTitle}
                      </Link>
                      <div className="reminder-details">
                        <span>{hearing.caseNumber}</span>
                        <span>•</span>
                        <span>{hearing.clientName}</span>
                      </div>
                      <div className="reminder-location">
                        <span>{hearing.court}</span>
                        {hearing.judge && (
                          <>
                            <span>•</span>
                            <span>{hearing.judge}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="reminder-time-remaining">
                      {formatDistanceToNow(new Date(hearing.nextHearingDate), { addSuffix: true })}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* No Hearings */}
        {reminders.allUpcomingHearings.length === 0 && (
          <div className="card">
            <p className="empty-message">
              No upcoming hearings scheduled. All clear!
            </p>
          </div>
        )}
      </div>
    </>
  );
};

export default Reminders;
