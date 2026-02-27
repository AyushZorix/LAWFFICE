import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { toast } from 'react-toastify';
import Navbar from '../components/Navbar';
import api from '../utils/api';
import './Dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [attorneyName, setAttorneyName] = useState('');
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
    const attorney = JSON.parse(localStorage.getItem('attorney'));
    if (attorney) {
      setAttorneyName(attorney.name);
    }
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/dashboard/stats');
      setStats(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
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

  // Generate calendar data for specified month/year
  const generateCalendar = () => {
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const calendar = [];
    let week = [];
    
    // Add empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      week.push(null);
    }
    
    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      week.push(day);
      if (week.length === 7) {
        calendar.push(week);
        week = [];
      }
    }
    
    // Add empty cells to complete last week
    if (week.length > 0) {
      while (week.length < 7) {
        week.push(null);
      }
      calendar.push(week);
    }
    
    return calendar;
  };

  // Check if a date has a hearing and get hearing details
  const getHearingsOnDate = (day) => {
    if (!stats || !stats.allFutureHearings || !day) return [];
    
    const checkDate = new Date(currentYear, currentMonth, day);
    
    return stats.allFutureHearings.filter(hearing => {
      const hearingDate = new Date(hearing.nextHearingDate);
      return hearingDate.getDate() === checkDate.getDate() &&
             hearingDate.getMonth() === checkDate.getMonth() &&
             hearingDate.getFullYear() === checkDate.getFullYear();
    });
  };

  const hasHearingOnDate = (day) => {
    return getHearingsOnDate(day).length > 0;
  };

  // Get current viewing month name and year
  const getCurrentMonthName = () => {
    return new Date(currentYear, currentMonth).toLocaleString('en-US', { month: 'long', year: 'numeric' });
  };

  // Navigate to previous month
  const goToPreviousMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  // Navigate to next month
  const goToNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  // Go to today's month
  const goToToday = () => {
    setCurrentMonth(new Date().getMonth());
    setCurrentYear(new Date().getFullYear());
  };

  // Add case to priority list
  const handleAddToPriorityList = async (caseId, caseTitle) => {
    try {
      await api.post('/priority', {
        caseId: caseId,
        priorityLevel: 'High',
        taskDescription: `Prepare for hearing - ${caseTitle}`
      });
      toast.success('Added to Today\'s Priority List');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add to priority list');
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      'Open': { label: 'Open', class: 'status-open' },
      'In Progress': { label: 'In Progress', class: 'status-in-progress' },
      'Pending Review': { label: 'Pending Review', class: 'status-pending' },
      'Closed': { label: 'Closed', class: 'status-closed' }
    };
    const st = statusMap[status] || { label: status, class: 'status-default' };
    return <span className={`status-badge ${st.class}`}>{st.label}</span>;
  };

  const COLORS = ['#0D9488', '#14B8A6', '#2DD4BF', '#5EEAD4', '#99F6E4'];

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="dashboard-container">
          <div className="loading-spinner">Loading dashboard...</div>
        </div>
      </>
    );
  }

  // Prepare chart data
  const caseActivityData = stats.recentCases?.slice(0, 10).map((c, idx) => ({
    name: c.caseNumber?.substring(0, 12) || `Case ${idx + 1}`,
    prep: c.preparationScore || 0,
  })) || [];

  const healthData = stats.casesByHealth?.map(item => ({
    name: item._id,
    value: item.count
  })) || [];

  return (
    <>
      <Navbar />
      <div className="dashboard-container">
        {/* Top Bar */}
        <div className="dashboard-topbar">
          <h1 className="page-title">Dashboard</h1>
          <div className="topbar-actions">
            <button className="btn-primary-dash" onClick={() => navigate('/cases')}>
              + Add Case
            </button>
          </div>
        </div>

        {/* Urgent Cases Alert - PRIORITY */}
        {stats.urgentCases && stats.urgentCases.length > 0 && (
          <div className="urgent-alert-banner">
            <div className="urgent-header">
              <div className="urgent-title">
                <h2>Urgent Attention Required</h2>
              </div>
              <span className="urgent-count">{stats.urgentCases.length} {stats.urgentCases.length === 1 ? 'Case' : 'Cases'}</span>
            </div>
            <div className="urgent-cases-grid">
              {stats.urgentCases.map((caseItem) => (
                <Link to={`/cases/${caseItem._id}`} key={caseItem._id} className="urgent-case-card">
                  <div className="urgent-case-top">
                    <span className="urgent-case-number">{caseItem.caseNumber}</span>
                    <span className="urgent-badge">URGENT</span>
                  </div>
                  <h3 className="urgent-case-title">{caseItem.caseTitle}</h3>
                  <p className="urgent-case-client">{caseItem.clientName}</p>
                  <div className="urgent-case-footer">
                    <span className="prep-indicator">{Math.round(caseItem.preparationScore)}% Ready</span>
                    {caseItem.nextHearingDate && (
                      <span className="hearing-date">{formatDate(caseItem.nextHearingDate)}</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Main Content and Calendar Grid */}
        <div className="dashboard-grid">
          {/* Left Column - Main Content */}
          <div className="dashboard-main-content">
            {/* Quick Stats Cards */}
        <div className="quick-stats-grid">
          <div className="quick-stat-card primary">
            <div className="quick-stat-content">
              <div className="quick-stat-value">{stats.stats.activeCases}</div>
              <div className="quick-stat-label">Active Cases</div>
            </div>
          </div>
          <div className="quick-stat-card success">
            <div className="quick-stat-content">
              <div className="quick-stat-value">{stats.stats.closedCases}</div>
              <div className="quick-stat-label">Closed Cases</div>
            </div>
          </div>
          <div className="quick-stat-card info">
            <div className="quick-stat-content">
              <div className="quick-stat-value">{stats.stats.avgPreparationScore.toFixed(0)}%</div>
              <div className="quick-stat-label">Avg Preparation</div>
            </div>
          </div>
          <div className="quick-stat-card warning">
            <div className="quick-stat-content">
              <div className="quick-stat-value">{stats.stats.conflictCases}</div>
              <div className="quick-stat-label">Conflicts</div>
            </div>
          </div>
        </div>

        {/* Recent Activity Section */}
        <div className="activity-main-section">
          <div className="section-header">
            <h2 className="section-title">Recent Cases</h2>
            <button className="btn-text" onClick={() => navigate('/cases')}>View All →</button>
          </div>
          <div className="recent-cases-grid">
            {stats.recentCases.slice(0, 6).map((caseItem) => (
              <Link to={`/cases/${caseItem._id}`} key={caseItem._id} className="recent-case-card">
                <div className="case-card-header">
                  <span className="case-number">{caseItem.caseNumber}</span>
                  {getStatusBadge(caseItem.status)}
                </div>
                <h3 className="case-card-title">{caseItem.caseTitle}</h3>
                <p className="case-card-client">{caseItem.clientName}</p>
                <div className="case-card-footer">
                  <span className="case-type">{caseItem.caseType}</span>
                  <span className="case-prep">{Math.round(caseItem.preparationScore)}%</span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Case Health Distribution */}
        {healthData.length > 0 && (
          <div className="health-distribution-section">
            <div className="section-header">
              <h2 className="section-title">Case Health Distribution</h2>
            </div>
            <div className="health-chart-container">
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={healthData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    label
                  >
                    {healthData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
        </div>

        {/* Right Column - Calendar */}
        <div className="dashboard-sidebar">
            <div className="hearings-calendar-compact">
              <div className="calendar-header-section">
                <button className="calendar-nav-btn" onClick={goToPreviousMonth} title="Previous month">←</button>
                <h3 className="calendar-title">{getCurrentMonthName()}</h3>
                <button className="calendar-nav-btn" onClick={goToNextMonth} title="Next month">→</button>
              </div>
              <button className="btn-today" onClick={goToToday}>Today</button>
              <div className="calendar-weekdays">
                  <div className="calendar-weekday">Sun</div>
                  <div className="calendar-weekday">Mon</div>
                  <div className="calendar-weekday">Tue</div>
                  <div className="calendar-weekday">Wed</div>
                  <div className="calendar-weekday">Thu</div>
                  <div className="calendar-weekday">Fri</div>
                  <div className="calendar-weekday">Sat</div>
                </div>
                <div className="calendar-body">
                  {generateCalendar().map((week, weekIndex) => (
                    <div key={weekIndex} className="calendar-week">
                      {week.map((day, dayIndex) => {
                        const hearings = getHearingsOnDate(day);
                        const hasHearing = hearings.length > 0;
                        const today = new Date();
                        const isToday = day === today.getDate() && 
                                       currentMonth === today.getMonth() && 
                                       currentYear === today.getFullYear();
                        return (
                          <div
                            key={dayIndex}
                            className={`calendar-day ${
                              day === null ? 'empty' : ''
                            } ${
                              isToday ? 'today' : ''
                            } ${
                              hasHearing ? 'has-hearing' : ''
                            }`}
                            title={hasHearing ? hearings.map(h => `${h.caseTitle} - ${h.clientName}`).join('\n') : ''}
                          >
                            {day}
                            {hasHearing && hearings.length > 0 && (
                              <div className="hearing-tooltip">
                                {hearings.map((hearing, idx) => (
                                  <div key={idx} className="tooltip-hearing">
                                    <div className="tooltip-title">{hearing.caseTitle}</div>
                                    <div className="tooltip-client">Client: {hearing.clientName}</div>
                                    <div className="tooltip-court">Court: {hearing.court}</div>
                                    <div className="tooltip-prep">Prep: {Math.round(hearing.preparationScore)}%</div>
                                    <button 
                                      className="tooltip-add-btn"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleAddToPriorityList(hearing._id, hearing.caseTitle);
                                      }}
                                    >
                                      + Add to Today's List
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
                <div className="calendar-legend">
                  <div className="legend-item">
                    <div className="legend-dot hearing"></div>
                    <span>Hearing</span>
                  </div>
                  <div className="legend-item">
                    <div className="legend-dot today"></div>
                    <span>Today</span>
                  </div>
                </div>
                <div className="calendar-actions">
                  <button className="btn-calendar-action" onClick={() => navigate('/reminders')}>
                    View All Hearings
                  </button>
                </div>
              </div>
            </div>
        </div>
      </div>
    </>
  );
};

export default Dashboard;
