import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { 
  CalendarDays, 
  Clock, 
  Timer, 
  Bell, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  UserCheck,
  TrendingUp,
  FileSpreadsheet
} from 'lucide-react';

export const Dashboard = ({ setActiveTab }) => {
  const { user } = useAuth();
  
  const [stats, setStats] = useState({
    annualLeave: 14,
    sickLeave: 14,
    clockInTime: null,
    clockOutTime: null,
    overtimeHours: 0,
  });
  const [pendingLeaveCount, setPendingLeaveCount] = useState(0);
  const [pendingOvertimeCount, setPendingOvertimeCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch own leave balances
      const balances = await api.get('/leave/balances');
      
      // 2. Fetch personal history for today's clock status
      const historyRes = await api.get('/attendance/my-history');
      const todayStr = new Date().toISOString().split('T')[0];
      const todayLog = historyRes.history.find(log => log.date === todayStr);

      // 3. Fetch overtime hours approved
      const otRes = await api.get('/overtime/my-logs');
      const approvedOtHours = otRes.logs
        .filter(l => l.status === 'Approved')
        .reduce((sum, l) => sum + l.hours, 0);

      setStats({
        annualLeave: balances.annual_leave_balance ?? 14,
        sickLeave: balances.sick_leave_balance ?? 14,
        clockInTime: todayLog ? todayLog.clock_in : null,
        clockOutTime: todayLog ? todayLog.clock_out : null,
        overtimeHours: approvedOtHours,
      });

      // 4. Fetch pending requests if Management, HR, or Admin
      if (['Management', 'HR', 'Admin'].includes(user.role)) {
        const leaveApplications = await api.get('/leave/applications');
        const pendingLeaves = leaveApplications.applications.filter(app => app.status === 'Pending');
        setPendingLeaveCount(pendingLeaves.length);

        const overtimeLogs = await api.get('/overtime/logs');
        const pendingOts = overtimeLogs.logs.filter(log => log.status === 'Pending');
        setPendingOvertimeCount(pendingOts.length);
      }
    } catch (err) {
      console.error('Failed to load dashboard statistics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const getGreeting = () => {
    const hrs = new Date().getHours();
    if (hrs < 12) return 'Good Morning';
    if (hrs < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-semibold text-slate-500">Syncing dashboard analytics...</p>
        </div>
      </div>
    );
  }

  const isClockedIn = !!stats.clockInTime;
  const isClockedOut = !!stats.clockOutTime;

  return (
    <div className="space-y-8 animate-slide-up">
      {/* Welcome Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-brand-600 via-brand-500 to-indigo-600 p-8 text-white shadow-lg shadow-brand-500/10">
        <div className="relative z-10 space-y-2">
          <span className="px-3 py-1 bg-white/10 backdrop-blur rounded-full text-xs font-bold uppercase tracking-wider">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight mt-3">
            {getGreeting()}, {user.name}!
          </h2>
          <p className="text-white/80 max-w-xl text-sm font-medium leading-relaxed">
            Welcome to your JPSB HR PORTAL dashboard. Securely clock your attendance, manage leave schedules, and log working parameters on the fly.
          </p>
        </div>
        {/* Background shapes */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-white/5 skew-x-12 transform origin-top-right"></div>
        <div className="absolute right-10 bottom-[-20%] w-48 h-48 rounded-full bg-indigo-500/20 blur-2xl"></div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Annual Leave Card */}
        <div className="glass-card p-6 rounded-2xl shadow-glass border border-slate-200 dark:border-slate-800 flex items-center gap-4 interactive-hover">
          <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 flex items-center justify-center shadow-sm">
            <CalendarDays className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Annual Leave</span>
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">{stats.annualLeave} Days</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Available balance</span>
          </div>
        </div>

        {/* Sick Leave Card */}
        <div className="glass-card p-6 rounded-2xl shadow-glass border border-slate-200 dark:border-slate-800 flex items-center gap-4 interactive-hover">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-sm">
            <CalendarDays className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Sick Leave</span>
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">{stats.sickLeave} Days</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Available balance</span>
          </div>
        </div>

        {/* Overtime Card */}
        <div className="glass-card p-6 rounded-2xl shadow-glass border border-slate-200 dark:border-slate-800 flex items-center gap-4 interactive-hover">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-sm">
            <Timer className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Approved Overtime</span>
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">{stats.overtimeHours} Hrs</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Total logged & approved</span>
          </div>
        </div>

        {/* Attendance Status Card */}
        <div className="glass-card p-6 rounded-2xl shadow-glass border border-slate-200 dark:border-slate-800 flex items-center gap-4 interactive-hover">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-sm ${
            isClockedOut 
              ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600' 
              : isClockedIn 
                ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-600' 
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600'
          }`}>
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Today's Status</span>
            <span className="text-lg font-bold truncate block">
              {isClockedOut 
                ? 'Clocked Out' 
                : isClockedIn 
                  ? `Clocked In (${stats.clockInTime.substring(0, 5)})` 
                  : 'Not Clocked In'}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              {isClockedOut 
                ? 'Day completed' 
                : isClockedIn 
                  ? 'Shift active' 
                  : 'Action required'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Body Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Clocking Console Widget */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl shadow-glass border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 dark:text-slate-200 text-lg flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-brand-500" /> Today's Attendance Overview
              </h3>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                isClockedOut 
                  ? 'bg-amber-100 text-amber-800' 
                  : isClockedIn 
                    ? 'bg-teal-100 text-teal-800 status-pulse' 
                    : 'bg-rose-100 text-rose-800'
              }`}>
                {isClockedOut ? 'Completed' : isClockedIn ? 'Active' : 'Unrecorded'}
              </span>
            </div>
            
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 leading-relaxed">
              Every clock-in and clock-out event utilizes browser location services and camera capturing to assert secure validation constraints onto the timesheet.
            </p>

            <div className="grid grid-cols-2 gap-4 border-t border-b border-slate-100 dark:border-slate-800 py-6 mb-6">
              <div className="text-center border-r border-slate-100 dark:border-slate-800">
                <span className="text-xs text-slate-400 font-semibold block">Clock In</span>
                <span className="text-xl font-extrabold text-slate-700 dark:text-slate-300 mt-1 block">
                  {stats.clockInTime ? stats.clockInTime : '-- : --'}
                </span>
              </div>
              <div className="text-center">
                <span className="text-xs text-slate-400 font-semibold block">Clock Out</span>
                <span className="text-xl font-extrabold text-slate-700 dark:text-slate-300 mt-1 block">
                  {stats.clockOutTime ? stats.clockOutTime : '-- : --'}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => setActiveTab('attendance')}
            className="w-full py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-500 rounded-xl text-brand-600 dark:text-brand-400 font-bold text-sm flex items-center justify-center gap-2 hover:bg-brand-50 dark:hover:bg-brand-950/20 transition-all duration-300"
            id="go-to-clock-btn"
          >
            Go to Clock Console
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Action / Notification Side Card */}
        <div className="glass-card p-6 rounded-2xl shadow-glass border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-lg flex items-center gap-2">
              <Bell className="w-5 h-5 text-brand-500" /> Notifications & Approvals
            </h3>

            {['Management', 'HR', 'Admin'].includes(user.role) ? (
              <div className="space-y-3">
                {pendingLeaveCount > 0 ? (
                  <div className="p-3.5 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 rounded-xl flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold text-rose-800 dark:text-rose-300">Pending Leave Applications</h4>
                      <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">
                        You have <span className="font-bold">{pendingLeaveCount}</span> leave requests waiting for your review.
                      </p>
                      <button
                        onClick={() => setActiveTab('leave')}
                        className="text-[11px] font-bold text-rose-700 dark:text-rose-300 hover:underline mt-1.5 flex items-center gap-1"
                        id="review-leaves-dash-btn"
                      >
                        Review applications <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ) : null}

                {pendingOvertimeCount > 0 && ['Management', 'Admin'].includes(user.role) ? (
                  <div className="p-3.5 bg-brand-50 dark:bg-brand-950/20 border border-brand-100 dark:border-brand-900/40 rounded-xl flex items-start gap-3">
                    <Timer className="w-5 h-5 text-brand-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold text-brand-800 dark:text-brand-300">Pending Overtime Logs</h4>
                      <p className="text-[11px] text-brand-600 dark:text-brand-400 mt-0.5">
                        There are <span className="font-bold">{pendingOvertimeCount}</span> overtime entries waiting for approval.
                      </p>
                      <button
                        onClick={() => setActiveTab('overtime')}
                        className="text-[11px] font-bold text-brand-700 dark:text-brand-300 hover:underline mt-1.5 flex items-center gap-1"
                        id="review-ot-dash-btn"
                      >
                        Review overtime <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ) : null}

                {pendingLeaveCount === 0 && pendingOvertimeCount === 0 ? (
                  <div className="p-4 bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-100 dark:border-emerald-900/30 rounded-xl flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold text-emerald-800 dark:text-emerald-300">All caught up!</h4>
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                        There are no pending leaves or overtime records requiring your action.
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              // Staff-only view notifications
              <div className="space-y-3">
                <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-brand-500 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Welcome to JPSB HR PORTAL</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                      Need a day off? Head over to the Leave tab to apply for annual, sick, emergency, or unpaid leave.
                    </p>
                  </div>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl flex items-start gap-3">
                  <TrendingUp className="w-5 h-5 text-indigo-500 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Log your Overtime</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                      Logged overtime is submitted to management and automatically syncs to your monthly attendance reports.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 p-4 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
            <span className="text-[10px] text-slate-400 font-semibold block uppercase tracking-wider">JPSB HR PORTAL Security Integrity</span>
            <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
              Stamps are embedded dynamically onto captures, locking coordinates and verification parameters inside timestamps.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
