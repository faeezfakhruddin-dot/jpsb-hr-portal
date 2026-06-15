import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { ShieldAlert, KeyRound, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';

export const ChangePasswordForce = () => {
  const { user, refreshUser, logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Please fill in all the required password fields.');
      setLoading(false);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New Password and Confirm Password do not match.');
      setLoading(false);
      return;
    }

    if (newPassword.length < 6) {
      setError('Your new password must be at least 6 characters long.');
      setLoading(false);
      return;
    }

    try {
      await api.post('/auth/change-password', JSON.stringify({
        currentPassword,
        newPassword
      }));

      setSuccess(true);
      
      // Auto transition after 2 seconds
      setTimeout(async () => {
        await refreshUser();
      }, 1800);
    } catch (err) {
      console.error('Password change failed:', err);
      setError(err.message || 'Failed to update password. Verify that your current password is correct.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-950 p-4 md:p-6 select-none relative overflow-hidden">
      {/* Background glowing decorations */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-brand-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-md w-full bg-slate-900/60 backdrop-blur-xl rounded-3xl border border-slate-800/80 shadow-2xl p-6 md:p-8 space-y-6 text-center z-10 animate-slide-up">
        {/* Header Branding */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-brand-500/20 mb-2">
            <Lock className="w-6 h-6 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="font-extrabold text-xl bg-clip-text text-transparent bg-gradient-to-r from-brand-400 to-indigo-300 tracking-tight">
              Security Standard Verification
            </h1>
            <p className="text-[10px] text-slate-500 font-bold tracking-wider uppercase mt-1">JPSB HR SECURITY GATEWAY</p>
          </div>
        </div>

        {success ? (
          <div className="p-6 rounded-2xl bg-emerald-950/20 border border-emerald-900/30 text-center space-y-4 animate-scale-up">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6 animate-bounce" />
            </div>
            <h2 className="font-bold text-slate-100 text-base">Password Updated Successfully</h2>
            <p className="text-slate-400 text-xs leading-relaxed">
              Your credentials are secured. Redirecting you to your JPSB HR portal workspace...
            </p>
            <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          </div>
        ) : (
          <>
            <div className="text-left space-y-2 p-4 bg-brand-950/10 border border-brand-900/20 rounded-2xl">
              <h2 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-brand-400" />
                First-Time Sign In Detected
              </h2>
              <p className="text-[11px] text-slate-400 leading-relaxed font-medium">
                Hello, <span className="text-brand-400 font-bold">{user.name}</span>. As a compliance standard, you must set a secure personal password on your first login before accessing your attendance workspace.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Temporary Current Password</label>
                <div className="relative">
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter assigned temporary password"
                    className="w-full py-2.5 pl-9 pr-4 rounded-xl border border-slate-800 bg-slate-950 text-xs font-semibold text-white focus:outline-none focus:border-brand-500 transition"
                    required
                  />
                  <KeyRound className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">New Secure Password</label>
                <div className="relative">
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Create at least 6 characters"
                    className="w-full py-2.5 pl-9 pr-4 rounded-xl border border-slate-800 bg-slate-950 text-xs font-semibold text-white focus:outline-none focus:border-brand-500 transition"
                    required
                  />
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Confirm New Password</label>
                <div className="relative">
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Retype your new password"
                    className="w-full py-2.5 pl-9 pr-4 rounded-xl border border-slate-800 bg-slate-950 text-xs font-semibold text-white focus:outline-none focus:border-brand-500 transition"
                    required
                  />
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                </div>
              </div>

              {error && (
                <div className="p-3.5 rounded-xl bg-rose-950/20 text-rose-400 text-xs font-semibold border border-rose-900/30 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition"
              >
                {loading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Securing Profile...</span>
                  </>
                ) : (
                  <span>Update Password & Enter Workspace</span>
                )}
              </button>
            </form>

            <div className="pt-2 border-t border-slate-800 flex justify-center">
              <button
                onClick={logout}
                className="text-[10px] text-slate-500 hover:text-slate-400 font-bold transition uppercase tracking-wider"
              >
                Cancel & Sign Out
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
