import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { 
  Timer, 
  PlusCircle, 
  Check, 
  X, 
  Clock, 
  AlertCircle,
  TrendingUp,
  FileText
} from 'lucide-react';

export const Overtime = () => {
  const { user } = useAuth();
  
  // Own logs and stats states
  const [personalLogs, setPersonalLogs] = useState([]);
  
  // Queue state for managers / admins
  const [approvalQueue, setApprovalQueue] = useState([]);
  
  // Form states
  const [date, setDate] = useState('');
  const [hours, setHours] = useState('');
  const [notes, setNotes] = useState('');
  
  const [formMessage, setFormMessage] = useState({ text: '', type: '' });
  const [submittingForm, setSubmittingForm] = useState(false);
  const [loadingQueues, setLoadingQueues] = useState(true);

  const fetchOvertimeDetails = async () => {
    try {
      // 1. Fetch own logs
      const ownLogsRes = await api.get('/overtime/my-logs');
      setPersonalLogs(ownLogsRes.logs);

      // 2. Fetch admin queue if authorized
      if (['Management', 'HR', 'Admin'].includes(user.role)) {
        setLoadingQueues(true);
        const queueRes = await api.get('/overtime/logs');
        setApprovalQueue(queueRes.logs);
      }
    } catch (err) {
      console.error('Failed to load overtime logs:', err);
    } finally {
      setLoadingQueues(false);
    }
  };

  useEffect(() => {
    fetchOvertimeDetails();
  }, [user]);

  // Form submit handler
  const handleLogSubmit = async (e) => {
    e.preventDefault();
    setFormMessage({ text: '', type: '' });
    setSubmittingForm(true);

    if (!date || !hours) {
      setFormMessage({ text: 'Please fill in both Date and Hours fields', type: 'error' });
      setSubmittingForm(false);
      return;
    }

    const parsedHours = parseFloat(hours);
    if (isNaN(parsedHours) || parsedHours <= 0) {
      setFormMessage({ text: 'Hours must be a valid positive number', type: 'error' });
      setSubmittingForm(false);
      return;
    }

    try {
      const res = await api.post('/overtime/log', JSON.stringify({
        date,
        hours: parsedHours,
        notes
      }));
      
      let msgText = res.message || 'Overtime successfully logged!';
      if (res.simulatedNotifications && res.simulatedNotifications.length > 0) {
        msgText += `\n\n📢 [Notification Dispatch Simulation]\nSMS and Email alerts successfully sent to Management & HR reviewers!`;
      }

      setFormMessage({
        text: msgText,
        type: 'success'
      });
      // Clear form
      setDate('');
      setHours('');
      setNotes('');

      await fetchOvertimeDetails();
    } catch (err) {
      console.error('Overtime log failed:', err);
      setFormMessage({
        text: err.message || 'Failed to log overtime. Verify if a record already exists for this date.',
        type: 'error'
      });
    } finally {
      setSubmittingForm(false);
    }
  };

  // Approval status updates
  const handleStatusUpdate = async (id, status) => {
    try {
      const res = await api.post(`/overtime/${id}/status`, JSON.stringify({ status }));
      
      let alertMsg = res.message;
      if (res.simulatedNotifications && res.simulatedNotifications.length > 0) {
        const note = res.simulatedNotifications[0];
        alertMsg += `\n\n📢 [Notification Dispatch Simulation]\nRecipient: ${note.recipient} (${note.role})\nSMS Sent to: ${note.mobile || 'Staff'}\nEmail Sent to: ${note.email || 'Staff'}`;
      }

      alert(alertMsg);
      await fetchOvertimeDetails();
    } catch (err) {
      alert(err.message || 'Failed to update overtime status');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Approved':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-300 border border-emerald-250';
      case 'Rejected':
        return 'bg-rose-100 text-rose-800 dark:bg-rose-950/20 dark:text-rose-300 border border-rose-250';
      default:
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/20 dark:text-amber-300 border border-amber-250 animate-pulse';
    }
  };

  const totalApprovedHours = personalLogs
    .filter(log => log.status === 'Approved')
    .reduce((sum, log) => sum + log.hours, 0);

  return (
    <div className="space-y-8 animate-slide-up">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Overtime Log System</h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Log your additional working hours and track their verification pipeline.</p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-2xl shadow-glass border border-slate-200 dark:border-slate-800 flex items-center justify-between interactive-hover">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Approved Overtime</span>
            <span className="text-3xl font-extrabold text-brand-600 dark:text-brand-400 mt-1 block">{totalApprovedHours} Hours</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-950/20 text-brand-500 flex items-center justify-center">
            <Timer className="w-6 h-6" />
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl shadow-glass border border-slate-200 dark:border-slate-800 flex items-center justify-between interactive-hover">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Pending Logs in Review</span>
            <span className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 mt-1 block">
              {personalLogs.filter(log => log.status === 'Pending').length} Logs
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/20 text-amber-500 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="sm:col-span-2 lg:col-span-1 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900/40 dark:to-slate-950/20 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-center">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Overtime Compensation Policy</span>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Approved overtime automatically updates timesheets. Please ensure logs represent valid operational schedules with clear reasoning notes.
          </p>
        </div>
      </div>

      {/* Grid: Log form & history timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Logger Form */}
        <div className="glass-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-glass flex flex-col h-fit">
          <h3 className="font-bold text-slate-800 dark:text-slate-200 mb-4 text-base">Log Working Overtime</h3>
          
          <form onSubmit={handleLogSubmit} className="space-y-4">
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Work Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                id="ot-date-input"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Hours Worked</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="24"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                placeholder="e.g. 2.5, 4.0"
                className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                id="ot-hours-input"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Work Description & Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows="3"
                placeholder="Outline what features/tasks were developed or completed during these hours..."
                className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                id="ot-notes-textarea"
              />
            </div>

            {formMessage.text && (
              <div className={`p-3 rounded-xl text-xs font-semibold flex items-start gap-2 ${
                formMessage.type === 'success' 
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' 
                  : 'bg-red-50 text-red-800 border border-red-100'
              }`}>
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formMessage.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submittingForm}
              className={`w-full py-3 rounded-xl text-xs font-bold text-white shadow shadow-brand-500/20 active:scale-95 transition-all duration-300 ${
                submittingForm ? 'bg-slate-400 dark:bg-slate-700' : 'bg-brand-600 hover:bg-brand-700'
              }`}
              id="submit-ot-btn"
            >
              {submittingForm ? 'Logging overtime...' : 'Submit Overtime'}
            </button>
          </form>
        </div>

        {/* History timeline */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-glass flex flex-col">
          <h3 className="font-bold text-slate-800 dark:text-slate-200 mb-4 text-base">Your Overtime History</h3>
          
          <div className="flex-1 overflow-x-auto min-h-[350px]">
            {personalLogs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                <Clock className="w-8 h-8 opacity-45" />
                <p className="text-xs">No overtime records logged yet.</p>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="pb-3">Date</th>
                    <th className="pb-3 font-bold text-brand-600 dark:text-brand-400">Overtime Hours</th>
                    <th className="pb-3">Tasks / Description</th>
                    <th className="pb-3">Submitted At</th>
                    <th className="pb-3 text-right">Verification Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {personalLogs.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                      <td className="py-3.5 font-bold text-slate-800 dark:text-slate-200">{row.date}</td>
                      <td className="py-3.5 font-extrabold text-brand-600 dark:text-brand-400">+{row.hours} hrs</td>
                      <td className="py-3.5 text-slate-500 dark:text-slate-400 max-w-[200px] truncate" title={row.notes}>{row.notes || '-'}</td>
                      <td className="py-3.5 font-semibold text-slate-400">{new Date(row.created_at).toLocaleDateString()}</td>
                      <td className="py-3.5 text-right">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadge(row.status)}`}>
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Role-Based Queue view (Management / Admin) */}
      {['Management', 'Admin'].includes(user.role) && (
        <div className="glass-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-glass space-y-4">
          <div>
            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-base">Overtime Approvals Panel</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
              Review and audit overtime hours logged by employees. Approvals will instantly update employee timesheets and monthly reports.
            </p>
          </div>

          <div className="overflow-x-auto border-t border-slate-100 dark:border-slate-800 pt-6">
            {loadingQueues ? (
              <div className="flex justify-center items-center py-8">
                <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : approvalQueue.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                No overtime applications pending review.
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="pb-3">Employee</th>
                    <th className="pb-3">Work Date</th>
                    <th className="pb-3 font-bold text-brand-600 dark:text-brand-400">Hours</th>
                    <th className="pb-3">Task Details</th>
                    <th className="pb-3">Submitted</th>
                    <th className="pb-3 text-center">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {approvalQueue.map((row) => {
                    const isPending = row.status === 'Pending';
                    return (
                      <tr key={row.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                        <td className="py-3.5">
                          <div className="font-bold text-slate-800 dark:text-slate-200">{row.employee_name}</div>
                          <div className="text-[9px] text-slate-400 uppercase font-semibold tracking-wide">{row.employee_role}</div>
                        </td>
                        <td className="py-3.5 font-bold text-slate-700 dark:text-slate-300">{row.date}</td>
                        <td className="py-3.5 font-extrabold text-brand-600 dark:text-brand-400">+{row.hours} hrs</td>
                        <td className="py-3.5 text-slate-500 dark:text-slate-400 max-w-[200px] truncate" title={row.notes}>{row.notes || '-'}</td>
                        <td className="py-3.5 font-semibold text-slate-400">{new Date(row.created_at).toLocaleDateString()}</td>
                        <td className="py-3.5 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadge(row.status)}`}>
                            {row.status}
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          {isPending ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleStatusUpdate(row.id, 'Approved')}
                                className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 hover:bg-emerald-600 text-emerald-600 dark:text-emerald-400 hover:text-white transition shadow-sm border border-emerald-200 dark:border-emerald-900"
                                title="Approve Overtime"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleStatusUpdate(row.id, 'Rejected')}
                                className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-600 text-rose-600 dark:text-rose-400 hover:text-white transition shadow-sm border border-rose-200 dark:border-rose-900"
                                title="Reject Overtime"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">Archived</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
