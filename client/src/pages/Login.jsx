import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Sparkles, ShieldCheck, User, Lock, AlertCircle, RefreshCw, Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import api from '../utils/api';

export const Login = () => {
  const { login } = useAuth();
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Forgot Password state hooks
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [forgotInput, setForgotInput] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (!username.trim() || !password.trim()) {
      setError('Please provide both username and password');
      setIsLoading(false);
      return;
    }

    try {
      await login(username, password);
    } catch (err) {
      console.error('Login action failed:', err);
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  // Quick Demo account login triggers
  const handleQuickLogin = (demoRole) => {
    setError('');
    let demoUser = '';
    let demoPass = '';
    
    switch (demoRole) {
      case 'Admin':
        demoUser = 'admin';
        demoPass = 'admin123';
        break;
      case 'Management':
        demoUser = 'manager';
        demoPass = 'manager123';
        break;
      case 'HR':
        demoUser = 'hr';
        demoPass = 'hr123';
        break;
      case 'Staff':
        demoUser = 'staff';
        demoPass = 'staff123';
        break;
    }

    setUsername(demoUser);
    setPassword(demoPass);
    
    // Auto-submit login immediately
    setIsLoading(true);
    setTimeout(async () => {
      try {
        await login(demoUser, demoPass);
      } catch (err) {
        console.error('Demo login failed:', err);
        setError('Demo account initialization failed. Try manual entry.');
      } finally {
        setIsLoading(false);
      }
    }, 400);
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess(null);
    setForgotLoading(true);

    if (!forgotInput.trim()) {
      setForgotError('Please enter your username or email address.');
      setForgotLoading(false);
      return;
    }

    try {
      const data = await api.post('/auth/forgot-password', {
        usernameOrEmail: forgotInput
      });
      setForgotSuccess(data);
    } catch (err) {
      console.error('Forgot password submission failed:', err);
      setForgotError(err.message || 'Failed to submit password reset request.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-tr from-slate-950 via-slate-900 to-indigo-950 relative overflow-hidden select-none">
      {/* Dynamic blurred background bubbles */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 rounded-full bg-brand-500/10 blur-3xl"></div>
      <div className="absolute bottom-1/3 right-1/4 w-80 h-80 rounded-full bg-indigo-500/10 blur-3xl"></div>

      <div className="w-full max-w-md bg-slate-900/85 backdrop-blur-md rounded-3xl border border-slate-800 shadow-2xl p-8 relative z-10 animate-slide-up flex flex-col items-center">
        {/* Sparkle emblem header */}
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-brand-500/20 mb-6">
          <Sparkles className="w-7 h-7 text-white" />
        </div>
        
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-1.5 select-none font-sans">
          JPSB HR PORTAL
        </h1>
        <p className="text-slate-400 text-xs mt-1 text-center font-medium">Enterprise Human Resource & Attendance Suite</p>

        {/* Toggle between Normal Login and Forgot Password Mode */}
        <div className="w-full mt-8">
          {isForgotMode ? (
            forgotSuccess ? (
              <div className="w-full space-y-4 animate-scale-up">
                <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-900/30 text-center space-y-2">
                  <div className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-5 h-5 animate-bounce" />
                  </div>
                  <h3 className="font-bold text-slate-100 text-xs">Simulated Dispatch Successful</h3>
                  <p className="text-slate-400 text-[10.5px] leading-relaxed">
                    A simulated email was sent to <span className="text-emerald-400 font-bold">{forgotSuccess.email || 'your email'}</span>. Use the generated temporary password below to log in:
                  </p>
                </div>

                {/* Simulated Email Client Container */}
                <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/50 shadow-inner">
                  {/* Email Header */}
                  <div className="p-3 bg-slate-900 border-b border-slate-850 text-[10px] space-y-1 text-left">
                    <div className="flex justify-between text-slate-400 font-medium">
                      <span>From: <strong className="text-slate-350">JPSB HR Security Gateway &lt;no-reply@jpsb.com.my&gt;</strong></span>
                    </div>
                    <div className="text-slate-400 font-medium">
                      To: <strong className="text-slate-300">{forgotSuccess.email}</strong>
                    </div>
                    <div className="text-slate-200 font-bold mt-1">
                      Subject: Password Reset Request for JPSB HR Portal
                    </div>
                  </div>

                  {/* Email Body */}
                  <div className="p-4 text-left font-mono text-[10px] leading-relaxed text-slate-300 whitespace-pre-wrap select-text border-t border-slate-850 bg-slate-950/40">
                    {forgotSuccess.previewMessage.replace('[EMAIL SIMULATION] ', '')}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      setUsername(forgotInput);
                      setPassword(forgotSuccess.tempPassword);
                      setIsForgotMode(false);
                      setForgotSuccess(null);
                      setForgotInput('');
                    }}
                    className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-lg flex items-center justify-center gap-1.5 active:scale-95 transition"
                  >
                    <span>Use Temporary Password & Log In</span>
                  </button>
                  
                  <button
                    onClick={() => {
                      setIsForgotMode(false);
                      setForgotSuccess(null);
                      setForgotInput('');
                    }}
                    className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-850 border border-slate-850 text-slate-400 hover:text-slate-300 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Login</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="w-full space-y-4">
                <div className="text-left space-y-1 bg-brand-950/10 border border-brand-900/20 p-3.5 rounded-2xl text-[10.5px]">
                  <p className="text-slate-300 font-bold">Forgot your password?</p>
                  <p className="text-slate-450 leading-relaxed font-medium">
                    Enter your Username or Registered Email. The gateway will simulate sending a temporary login credential to your email address.
                  </p>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Username or Email Address</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={forgotInput}
                      onChange={(e) => setForgotInput(e.target.value)}
                      placeholder="e.g. staff or staff@jpsb.com.my"
                      className="w-full py-3 pl-10 pr-4 rounded-xl border border-slate-850 bg-slate-950 text-slate-200 text-xs font-semibold focus:outline-none focus:border-brand-500 transition-all duration-300 focus:shadow-[0_0_12px_rgba(99,115,255,0.15)]"
                      disabled={forgotLoading}
                      required
                    />
                    <Mail className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-500" />
                  </div>
                </div>

                {forgotError && (
                  <div className="p-3.5 rounded-xl bg-rose-950/20 text-rose-350 text-xs font-semibold border border-rose-900/40 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{forgotError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full py-3.5 rounded-xl font-extrabold text-white text-xs bg-brand-600 hover:bg-brand-700 active:scale-95 shadow-md shadow-brand-500/10 transition flex items-center justify-center gap-2"
                >
                  {forgotLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Locating profile & generating reset...
                    </>
                  ) : (
                    'Send Temporary Password'
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsForgotMode(false);
                    setForgotError('');
                    setForgotInput('');
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-850 border border-slate-850 text-slate-400 hover:text-slate-300 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Return to Login</span>
                </button>
              </form>
            )
          ) : (
            <form onSubmit={handleSubmit} className="w-full space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Username / Login ID</label>
                <div className="relative">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. admin or staff"
                    className="w-full py-3 pl-10 pr-4 rounded-xl border border-slate-850 bg-slate-950 text-slate-200 text-xs font-semibold focus:outline-none focus:border-brand-500 transition-all duration-300 focus:shadow-[0_0_12px_rgba(99,115,255,0.15)]"
                    id="login-username-input"
                    disabled={isLoading}
                    required
                  />
                  <User className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-500" />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Account Password</label>
                <div className="relative">
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full py-3 pl-10 pr-4 rounded-xl border border-slate-850 bg-slate-950 text-slate-200 text-xs font-semibold focus:outline-none focus:border-brand-500 transition-all duration-300 focus:shadow-[0_0_12px_rgba(99,115,255,0.15)]"
                    id="login-password-input"
                    disabled={isLoading}
                    required
                  />
                  <Lock className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-500" />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setIsForgotMode(true);
                  }}
                  className="text-[10px] text-brand-400 hover:text-brand-300 font-bold hover:underline transition focus:outline-none"
                  id="forgot-password-link"
                >
                  Forgot Password?
                </button>
              </div>

              {error && (
                <div className="p-3.5 rounded-xl bg-rose-950/20 text-rose-350 text-xs font-semibold border border-rose-900/40 flex items-start gap-2 animate-pulse">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-xl font-extrabold text-white text-xs bg-brand-600 hover:bg-brand-700 active:scale-95 shadow-md shadow-brand-500/10 transition-all duration-300 flex items-center justify-center gap-2"
                id="login-submit-btn"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Verifying credentials...
                  </>
                ) : (
                  'Sign In to Dashboard'
                )}
              </button>
            </form>
          )}
        </div>

        {/* Demo Console */}
        {!isForgotMode && (
          <>
            {/* Demo login console divider */}
            <div className="w-full flex items-center gap-3 my-8">
              <div className="h-px bg-slate-800 flex-1"></div>
              <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Quick Demo Logins</span>
              <div className="h-px bg-slate-800 flex-1"></div>
            </div>

            <div className="w-full grid grid-cols-2 gap-2.5">
              <button
                onClick={() => handleQuickLogin('Admin')}
                disabled={isLoading}
                className="py-2.5 px-3 rounded-xl bg-slate-950 hover:bg-slate-850 border border-slate-850 hover:border-purple-800 text-purple-400 font-bold text-[10px] flex items-center justify-center gap-1 transition-all active:scale-95"
                id="demo-admin-btn"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
              
              <button
                onClick={() => handleQuickLogin('Management')}
                disabled={isLoading}
                className="py-2.5 px-3 rounded-xl bg-slate-950 hover:bg-slate-850 border border-slate-850 hover:border-sky-850 text-sky-400 font-bold text-[10px] flex items-center justify-center gap-1 transition-all active:scale-95"
                id="demo-manager-btn"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Management</span>
              </button>

              <button
                onClick={() => handleQuickLogin('HR')}
                disabled={isLoading}
                className="py-2.5 px-3 rounded-xl bg-slate-950 hover:bg-slate-850 border border-slate-850 hover:border-emerald-800 text-emerald-400 font-bold text-[10px] flex items-center justify-center gap-1 transition-all active:scale-95"
                id="demo-hr-btn"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>HR</span>
              </button>

              <button
                onClick={() => handleQuickLogin('Staff')}
                disabled={isLoading}
                className="py-2.5 px-3 rounded-xl bg-slate-950 hover:bg-slate-850 border border-slate-850 hover:border-slate-700 text-slate-400 font-bold text-[10px] flex items-center justify-center gap-1 transition-all active:scale-95"
                id="demo-staff-btn"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Staff</span>
              </button>
            </div>
          </>
        )}

        <div className="mt-8 text-[9px] text-slate-500 font-medium text-center">
          JPSB HR PORTAL security assertion active. TLS cryptographed endpoint links.
        </div>
      </div>
    </div>
  );
};
