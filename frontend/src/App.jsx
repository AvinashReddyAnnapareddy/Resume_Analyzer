import React, { useState, useEffect, useRef } from 'react';
import { 
  UploadCloud, 
  FileText, 
  Sparkles, 
  History as HistoryIcon, 
  User, 
  LogOut, 
  CheckCircle, 
  AlertTriangle, 
  X, 
  ChevronRight, 
  Award, 
  BookOpen, 
  Trash2, 
  Lock, 
  Mail, 
  RefreshCw,
  Info
} from 'lucide-react';
import confetti from 'canvas-confetti';
import './App.css';

const API_BASE_URL = 'http://localhost:5000/api';

function App() {
  // Authentication State
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Application Navigation
  const [activeTab, setActiveTab] = useState('analyze'); // 'analyze', 'history', 'report'

  // Analysis Inputs
  const [resumeFile, setResumeFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  
  // App States
  const [analyzeLoading, setAnalyzeLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  
  // Results / History States
  const [currentReport, setCurrentReport] = useState(null);
  const [historyList, setHistoryList] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fileInputRef = useRef(null);

  // 1. Authenticate check on start
  useEffect(() => {
    if (token) {
      fetchCurrentUser();
    }
  }, [token]);

  const fetchCurrentUser = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else {
        // Token expired or invalid
        handleLogout();
      }
    } catch (err) {
      console.error('Error fetching current user:', err);
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!authEmail || !authPassword) {
      setAuthError('Please fill in all fields.');
      return;
    }

    setAuthError('');
    setAuthLoading(true);

    const endpoint = isRegistering ? 'register' : 'login';

    try {
      const response = await fetch(`${API_BASE_URL}/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail, password: authPassword })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }

      // Save token and user
      localStorage.setItem('token', data.token);
      setToken(data.token);
      setUser(data.user);
      
      // Clear forms
      setAuthEmail('');
      setAuthPassword('');
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
    setActiveTab('analyze');
    setCurrentReport(null);
    setHistoryList([]);
  };

  // 2. Handle Resume Drag & Drop
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      validateAndSetFile(file);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (file) => {
    if (file.type !== 'application/pdf') {
      alert('Only PDF resumes are accepted!');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('Resume file size must be less than 5MB!');
      return;
    }
    setResumeFile(file);
  };

  const removeFile = (e) => {
    e.stopPropagation();
    setResumeFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 3. Trigger Resume Analysis API
  const handleAnalyzeSubmit = async (e) => {
    e.preventDefault();
    if (!resumeFile) {
      setAnalysisError('Please upload a resume PDF.');
      return;
    }
    if (!jobDescription.trim()) {
      setAnalysisError('Please enter a target Job Description.');
      return;
    }

    setAnalysisError('');
    setAnalyzeLoading(true);

    const formData = new FormData();
    formData.append('resume', resumeFile);
    formData.append('jobDescription', jobDescription);

    try {
      const response = await fetch(`${API_BASE_URL}/analysis/analyze`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Analysis failed. Please try again.');
      }

      setCurrentReport(data);
      setActiveTab('report');

      // Trigger Confetti if ATS score is awesome (>= 75)!
      if (data.atsScore >= 75) {
        triggerSuccessConfetti();
      }
    } catch (err) {
      setAnalysisError(err.message);
    } finally {
      setAnalyzeLoading(false);
    }
  };

  const triggerSuccessConfetti = () => {
    const duration = 3 * 1000;
    const end = Date.now() + duration;

    (function frame() {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#8b5cf6', '#06b6d4', '#10b981']
      });
      confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#8b5cf6', '#06b6d4', '#10b981']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());
  };

  // 4. History Listing APIs
  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/analysis/history`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setHistoryList(data.history || []);
      } else {
        console.error('Failed to load history.');
      }
    } catch (err) {
      console.error('Error fetching history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history' && token) {
      fetchHistory();
    }
  }, [activeTab]);

  const loadPastReport = async (analysisId) => {
    setHistoryLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/analysis/history/${analysisId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setCurrentReport(data);
        setActiveTab('report');
      } else {
        alert(data.error || 'Failed to load report.');
      }
    } catch (err) {
      console.error('Error loading report:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const deleteHistoryItem = async (e, analysisId) => {
    e.stopPropagation(); // Avoid triggering open card click event
    if (!confirm('Are you sure you want to delete this analysis from your history?')) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/analysis/history/${analysisId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        // Refresh list
        setHistoryList(historyList.filter(item => item.analysis_id !== analysisId));
        if (currentReport && currentReport.analysisId === analysisId) {
          setCurrentReport(null);
        }
      } else {
        alert('Failed to delete history item.');
      }
    } catch (err) {
      console.error('Error deleting item:', err);
    }
  };

  // Helper: Get color by ATS score
  const getScoreColorClass = (score) => {
    if (score >= 75) return 'var(--success)';
    if (score >= 50) return 'var(--warning)';
    return 'var(--danger)';
  };

  const getScoreBadgeClass = (score) => {
    if (score >= 75) return 'badge-success';
    if (score >= 50) return 'badge-warning';
    return 'badge-danger';
  };

  return (
    <div>
      {/* Dynamic Nav Header */}
      <header className="navbar glass-card">
        <div className="logo-container">
          <Sparkles className="spin-slow" size={28} color="var(--primary)" />
          <span className="logo-text">AI Resume Analyzer</span>
        </div>
        
        {user && (
          <div className="nav-links">
            <button 
              id="nav-btn-analyze"
              className={`nav-btn ${activeTab === 'analyze' ? 'active' : ''}`}
              onClick={() => setActiveTab('analyze')}
            >
              Analyze
            </button>
            <button 
              id="nav-btn-history"
              className={`nav-btn ${activeTab === 'history' ? 'active' : ''}`}
              onClick={() => setActiveTab('history')}
            >
              History
            </button>
            {currentReport && (
              <button 
                id="nav-btn-report"
                className={`nav-btn ${activeTab === 'report' ? 'active' : ''}`}
                onClick={() => setActiveTab('report')}
              >
                Report
              </button>
            )}
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginLeft: '1rem', borderLeft: '1px solid rgba(255, 255, 255, 0.1)', paddingLeft: '1.2rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user.email.split('@')[0]}</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Premium User</span>
              </div>
              <button 
                id="logout-btn"
                className="btn btn-secondary" 
                style={{ padding: '0.4rem', borderRadius: '50%' }}
                onClick={handleLogout}
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="app-container">
        {/* ================= AUTHENTICATION VIEW ================= */}
        {!token ? (
          <div className="auth-container">
            <div className="glass-card auth-card">
              <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                <Sparkles size={40} color="var(--primary)" style={{ marginBottom: '1rem' }} />
                <h2>{isRegistering ? 'Create Premium Account' : 'Welcome Back'}</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
                  {isRegistering ? 'Start analyzing resumes with advanced AI' : 'Sign in to access your dashboard and history'}
                </p>
              </div>

              {authError && (
                <div className="badge badge-danger" style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <AlertTriangle size={16} />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleAuthSubmit}>
                <div className="form-group">
                  <label className="form-label" htmlFor="auth-email">Email Address</label>
                  <div style={{ position: 'relative' }}>
                    <Mail style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} size={18} />
                    <input 
                      id="auth-email"
                      type="email" 
                      className="form-input" 
                      style={{ paddingLeft: '2.8rem' }}
                      placeholder="name@domain.com"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      required 
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="auth-password">Password</label>
                  <div style={{ position: 'relative' }}>
                    <Lock style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} size={18} />
                    <input 
                      id="auth-password"
                      type="password" 
                      className="form-input" 
                      style={{ paddingLeft: '2.8rem' }}
                      placeholder="••••••••"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      required 
                    />
                  </div>
                </div>

                <button 
                  id="auth-submit-btn"
                  type="submit" 
                  className="btn btn-primary glowing-loader" 
                  style={{ width: '100%', marginTop: '1rem' }}
                  disabled={authLoading}
                >
                  {authLoading ? <RefreshCw className="spin-slow" size={20} /> : (isRegistering ? 'Get Started Free' : 'Sign In')}
                </button>
              </form>

              <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>
                  {isRegistering ? 'Already have an account? ' : 'New to AI Resume Analyzer? '}
                </span>
                <button 
                  id="auth-toggle-btn"
                  className="nav-btn" 
                  style={{ color: 'var(--secondary)', border: 'none', padding: 0, fontWeight: 600, background: 'none' }}
                  onClick={() => {
                    setIsRegistering(!isRegistering);
                    setAuthError('');
                  }}
                >
                  {isRegistering ? 'Sign In' : 'Create Account'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ================= MAIN DASHBOARD VIEW ================= */
          <div>
            {/* ================= TAB 1: ANALYZER INPUTS ================= */}
            {activeTab === 'analyze' && (
              <div className="analysis-container">
                <div className="app-header">
                  <h1 className="app-title-glow" style={{ fontSize: '2.5rem', fontWeight: 800 }}>Optimize Your Resume For ATS</h1>
                  <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
                    Upload your resume PDF and enter the job details to receive actionable AI insights within seconds.
                  </p>
                </div>

                {analysisError && (
                  <div className="badge badge-danger" style={{ padding: '1rem', borderRadius: '12px', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    <AlertTriangle size={20} />
                    <span>{analysisError}</span>
                  </div>
                )}

                <form onSubmit={handleAnalyzeSubmit} className="grid-2">
                  {/* Left Column: Upload Resume */}
                  <div className="glass-card" style={{ padding: '2rem' }}>
                    <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <FileText size={20} color="var(--primary)" />
                      1. Upload Resume
                    </h3>

                    <input 
                      type="file" 
                      accept=".pdf" 
                      ref={fileInputRef} 
                      style={{ display: 'none' }} 
                      onChange={handleFileSelect}
                    />

                    <div 
                      id="drop-zone"
                      className={`upload-zone ${isDragging ? 'dragover' : ''}`}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current.click()}
                    >
                      <div className="upload-icon-wrapper">
                        <UploadCloud size={32} />
                      </div>
                      
                      {!resumeFile ? (
                        <div>
                          <p style={{ fontWeight: 600, fontSize: '1.1rem', marginBottom: '0.5rem' }}>Drag and drop your PDF here</p>
                          <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>or click to browse from device (Max 5MB)</p>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          <p style={{ fontWeight: 600, fontSize: '1.1rem', color: 'var(--secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <CheckCircle size={18} color="var(--success)" />
                            {resumeFile.name}
                          </p>
                          <p style={{ color: 'var(--text-dim)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                            {(resumeFile.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                          <button 
                            id="remove-file-btn"
                            type="button" 
                            className="btn btn-secondary" 
                            style={{ marginTop: '1.5rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                            onClick={removeFile}
                          >
                            Remove File
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Job Description */}
                  <div className="glass-card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Sparkles size={20} color="var(--secondary)" />
                      2. Job Description
                    </h3>

                    <div className="form-group" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                      <label className="form-label" htmlFor="job-description-input">Target Job Role details, requirements, & descriptions:</label>
                      <textarea 
                        id="job-description-input"
                        className="form-input" 
                        style={{ flexGrow: 1, resize: 'none', minHeight: '180px' }}
                        placeholder="Paste the target job description or core skills listed on the job board here..."
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        required
                      ></textarea>
                    </div>

                    <button 
                      id="submit-analysis-btn"
                      type="submit" 
                      className={`btn btn-primary glowing-loader ${analyzeLoading ? 'glowing' : ''}`}
                      style={{ width: '100%', padding: '1rem' }}
                      disabled={analyzeLoading || !resumeFile || !jobDescription.trim()}
                    >
                      {analyzeLoading ? (
                        <>
                          <RefreshCw className="spin-slow" size={20} />
                          AI is analyzing your resume...
                        </>
                      ) : (
                        <>
                          <Sparkles size={18} />
                          Analyze ATS Match
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ================= TAB 2: ANALYSIS REPORT ================= */}
            {activeTab === 'report' && currentReport && (
              <div className="analysis-container">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <div>
                    <span className="badge badge-primary" style={{ marginBottom: '0.5rem' }}>Analysis Results</span>
                    <h2 style={{ fontSize: '2rem' }}>ATS Report: {currentReport.filename}</h2>
                  </div>
                  <button 
                    id="re-analyze-btn"
                    className="btn btn-secondary" 
                    onClick={() => setActiveTab('analyze')}
                  >
                    Analyze New Resume
                  </button>
                </div>

                {/* Score Header Panel */}
                <div className="glass-card" style={{ padding: '2.5rem' }}>
                  <div className="results-header-grid">
                    {/* SVG Radial Gauge */}
                    <div className="score-circle-wrapper">
                      <svg className="score-svg">
                        <circle className="score-circle-bg" cx="80" cy="80" r="70" />
                        <circle 
                          className="score-circle-value" 
                          cx="80" 
                          cy="80" 
                          r="70" 
                          stroke={getScoreColorClass(currentReport.atsScore)}
                          strokeDasharray={440}
                          strokeDashoffset={440 - (440 * currentReport.atsScore) / 100}
                        />
                      </svg>
                      <div className="score-text">
                        <div className="score-number" style={{ color: getScoreColorClass(currentReport.atsScore) }}>
                          {currentReport.atsScore}
                        </div>
                        <div className="score-label">Score</div>
                      </div>
                    </div>

                    {/* ATS Summary Verdict */}
                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                        <span className={`badge ${getScoreBadgeClass(currentReport.atsScore)}`} style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>
                          {currentReport.atsScore >= 75 ? 'Strong Match' : currentReport.atsScore >= 50 ? 'Moderate Match' : 'Action Required'}
                        </span>
                      </div>
                      <p style={{ fontSize: '1.1rem', lineHeight: '1.6', color: 'var(--text-muted)' }}>
                        {currentReport.atsScore >= 75 
                          ? '🎉 Excellent match! Your resume shows high alignment with the target job description. Only minor adjustments are needed to secure standard recruitment screens.'
                          : currentReport.atsScore >= 50
                            ? '📈 Good foundation, but there are key gaps. Integrating the missing keywords and resolving the structural improvement suggestions below will boost your visibility with the recruiter.'
                            : '⚠️ Low alignment. Your resume contains significant keyword and technical skill discrepancies. Follow the detailed optimization tips below to avoid automated ATS filtering.'
                        }
                      </p>
                    </div>
                  </div>
                </div>

                {/* Main 3 Sections Details */}
                <div className="grid-3">
                  {/* Missing Skills */}
                  <div className="glass-card" style={{ padding: '2rem' }}>
                    <h4 style={{ color: 'var(--danger)', marginBottom: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.15rem' }}>
                      <AlertTriangle size={18} />
                      Missing Skills
                    </h4>
                    {currentReport.missingSkills.length === 0 ? (
                      <p style={{ color: 'var(--text-dim)', fontSize: '0.95rem' }}>No critical skills missing!</p>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {currentReport.missingSkills.map((skill, index) => (
                          <span key={index} className="badge badge-danger" style={{ fontSize: '0.85rem' }}>
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Keyword Suggestions */}
                  <div className="glass-card" style={{ padding: '2rem' }}>
                    <h4 style={{ color: 'var(--secondary)', marginBottom: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.15rem' }}>
                      <Sparkles size={18} />
                      Keyword Suggestions
                    </h4>
                    {currentReport.keywordSuggestions.length === 0 ? (
                      <p style={{ color: 'var(--text-dim)', fontSize: '0.95rem' }}>No extra keywords suggested.</p>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {currentReport.keywordSuggestions.map((keyword, index) => (
                          <span key={index} className="badge badge-primary" style={{ fontSize: '0.85rem' }}>
                            {keyword}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Quick Verdict Stats Info */}
                  <div className="glass-card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                      <Award size={20} color="var(--primary)" />
                      <h4 style={{ fontSize: '1.15rem' }}>ATS Optimization Info</h4>
                    </div>
                    <ul className="custom-bullet-list" style={{ color: 'var(--text-muted)', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <li style={{ display: 'flex', gap: '0.5rem' }}>
                        <CheckCircle size={14} color="var(--success)" style={{ marginTop: '3px', flexShrink: 0 }} />
                        <span>Analyzed: {new Date(currentReport.analyzedAt || Date.now()).toLocaleDateString()}</span>
                      </li>
                      <li style={{ display: 'flex', gap: '0.5rem' }}>
                        <CheckCircle size={14} color="var(--success)" style={{ marginTop: '3px', flexShrink: 0 }} />
                        <span>Format: Digital PDF text parsed</span>
                      </li>
                      <li style={{ display: 'flex', gap: '0.5rem' }}>
                        <CheckCircle size={14} color="var(--success)" style={{ marginTop: '3px', flexShrink: 0 }} />
                        <span>Core engine: Google Gemini-1.5-Flash</span>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Improvement Tips */}
                <div className="glass-card" style={{ padding: '2rem' }}>
                  <h4 style={{ color: 'var(--text-main)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.25rem' }}>
                    <BookOpen size={20} color="var(--primary)" />
                    Detailed Actionable Improvement Tips
                  </h4>

                  {currentReport.improvementTips.length === 0 ? (
                    <p style={{ color: 'var(--text-dim)' }}>No improvements suggested. Your resume is extremely clean!</p>
                  ) : (
                    <ul className="custom-bullet-list" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {currentReport.improvementTips.map((tip, index) => (
                        <li key={index} className="result-list-item glass-card" style={{ padding: '1.2rem 1.5rem', margin: 0, borderLeft: '4px solid var(--primary)', background: 'rgba(255, 255, 255, 0.01)' }}>
                          <ChevronRight size={18} color="var(--primary)" className="result-list-icon" />
                          <span style={{ fontSize: '0.98rem', color: 'var(--text-main)' }}>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Job Description Comparison Review */}
                {currentReport.jobDescription && (
                  <div className="glass-card" style={{ padding: '2rem' }}>
                    <h4 style={{ color: 'var(--text-muted)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Info size={18} />
                      Parsed Job Description Details
                    </h4>
                    <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', lineHeight: '1.5', whiteSpace: 'pre-wrap', background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px' }}>
                      {currentReport.jobDescription}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ================= TAB 3: ANALYSIS HISTORY ================= */}
            {activeTab === 'history' && (
              <div className="analysis-container">
                <div className="app-header" style={{ marginBottom: '2rem' }}>
                  <h2>Your Optimization History</h2>
                  <p style={{ color: 'var(--text-muted)' }}>Review or reload your past resume analysis scores and reports</p>
                </div>

                {historyLoading ? (
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
                    <RefreshCw className="spin-slow" size={40} color="var(--primary)" />
                  </div>
                ) : historyList.length === 0 ? (
                  <div className="glass-card" style={{ padding: '3rem', textAlign: 'center' }}>
                    <HistoryIcon size={48} color="var(--text-dim)" style={{ marginBottom: '1rem' }} />
                    <h3>No reports found</h3>
                    <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 1.5rem' }}>
                      You haven't analyzed any resumes yet. Drop in your first file!
                    </p>
                    <button className="btn btn-primary" onClick={() => setActiveTab('analyze')}>
                      Upload Resume Now
                    </button>
                  </div>
                ) : (
                  <div className="history-grid">
                    {historyList.map((item) => (
                      <div 
                        key={item.analysis_id} 
                        className="glass-card interactive history-card"
                        onClick={() => loadPastReport(item.analysis_id)}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="history-info">
                          <h4 style={{ fontSize: '1.1rem', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <FileText size={18} color="var(--primary)" />
                            {item.filename}
                          </h4>
                          <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>
                            Target Job: {item.job_description_snippet}...
                          </p>
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                            Analyzed on {new Date(item.analyzed_at).toLocaleDateString()} at {new Date(item.analyzed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                          <div style={{ textAlign: 'right' }}>
                            <span className={`badge ${getScoreBadgeClass(item.ats_score)}`} style={{ fontSize: '1.1rem', padding: '0.4rem 0.8rem', fontWeight: 'bold' }}>
                              {item.ats_score}
                            </span>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '2px', textTransform: 'uppercase' }}>ATS Score</div>
                          </div>
                          
                          <button 
                            id={`delete-history-btn-${item.analysis_id}`}
                            className="btn btn-secondary"
                            style={{ padding: '0.5rem', color: 'var(--danger)' }}
                            onClick={(e) => deleteHistoryItem(e, item.analysis_id)}
                            title="Delete Record"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
