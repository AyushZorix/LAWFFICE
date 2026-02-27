import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../utils/api';
import './Auth.css';

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);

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
      const response = await api.post('/auth/login', formData);
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('attorney', JSON.stringify(response.data.attorney));
      toast.success('Login successful!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split-container">
      <div className="auth-left">
        <img src="/lawyer.png" alt="" className="auth-background-blur" />
        <img src="/lawyer.png" alt="" className="auth-background-image" />
      </div>
      
      <div className="auth-right">
        <div className="auth-content">
          <div className="auth-main">
            <h2 className="auth-title">Welcome Back</h2>
            <p className="auth-subtitle">Login to manage your cases efficiently</p>
            
            <form onSubmit={handleSubmit} className="auth-form">
              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  name="email"
                  className="form-control"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="you@example.com"
                />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  name="password"
                  className="form-control"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  placeholder="Enter your password"
                />
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                {loading ? 'Logging in...' : 'Login to Dashboard'}
              </button>
            </form>
            
            <div className="auth-footer">
              <p>Don't have an account? <Link to="/register" className="auth-link">Create one now</Link></p>
            </div>
          </div>
          
          <div className="auth-features">
            <div className="feature-item">
              <span>Dashboard Analytics</span>
            </div>
            <div className="feature-item">
              <span>Hearing Reminders</span>
            </div>
            <div className="feature-item">
              <span>Case Management</span>
            </div>
            <div className="feature-item">
              <span>Time Tracking</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
