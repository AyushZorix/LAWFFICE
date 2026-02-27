import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import './Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const attorney = JSON.parse(localStorage.getItem('attorney') || '{}');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('attorney');
    navigate('/login');
  };

  const isActive = (path) => {
    return location.pathname === path ? 'active' : '';
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-brand">
          <Link to="/dashboard">Lawffice</Link>
        </div>
        <div className="navbar-menu">
          <Link to="/dashboard" className={`nav-link ${isActive('/dashboard')}`}>
            Dashboard
          </Link>
          <Link to="/cases" className={`nav-link ${isActive('/cases')}`}>
            Cases
          </Link>
          <Link to="/todays-list" className={`nav-link ${isActive('/todays-list')}`}>
            Today's List
          </Link>
          <Link to="/reminders" className={`nav-link ${isActive('/reminders')}`}>
            Reminders
          </Link>
        </div>
        <div className="navbar-user">
          <span className="user-name">{attorney.name}</span>
          <button onClick={handleLogout} className="btn btn-sm btn-outline">
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
