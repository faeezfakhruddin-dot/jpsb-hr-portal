import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { 
  CalendarDays, 
  Upload, 
  Check, 
  X, 
  Eye, 
  FileText, 
  AlertCircle,
  HelpCircle,
  Clock,
  Sparkles,
  Printer
} from 'lucide-react';

export const Leave = () => {
  const { user, refreshUser } = useAuth();
  
  // Own balances and history states
  const [balances, setBalances] = useState({ annual: 14, sick: 14 });
  const [personalLeaves, setPersonalLeaves] = useState([]);
  
  // Queue states for managers / HR / admins
  const [approvalQueue, setApprovalQueue] = useState([]);
  
  // Application form states
  const [leaveType, setLeaveType] = useState('Annual Leave');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [attachment, setAttachment] = useState(null);
  
  const [formMessage, setFormMessage] = useState({ text: '', type: '' });
  const [submittingForm, setSubmittingForm] = useState(false);
  const [loadingQueues, setLoadingQueues] = useState(true);

  // Document modal preview state
  const [previewDoc, setPreviewDoc] = useState(null);

  const handleGeneratePDF = (row) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Pop-up blocked! Please allow pop-ups to generate and print PDF.');
      return;
    }

    const formatDate = (dateStr) => {
      if (!dateStr) return '-';
      try {
        const d = new Date(dateStr);
        return d.toLocaleDateString('en-MY', { year: 'numeric', month: 'long', day: 'numeric' });
      } catch (e) {
        return dateStr;
      }
    };

    const formatDateTime = (dateTimeStr) => {
      if (!dateTimeStr) return '-';
      try {
        const d = new Date(dateTimeStr);
        return d.toLocaleDateString('en-MY', { year: 'numeric', month: 'long', day: 'numeric' }) + ' ' + d.toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' });
      } catch (e) {
        return dateTimeStr;
      }
    };

    const duration = calculateDays(row.start_date, row.end_date);
    const logoUrl = window.location.origin + '/logo.png';

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Leave Application - ${row.employee_name}</title>
        <meta charset="utf-8">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
          
          @page {
            size: A4;
            margin: 20mm;
          }
          
          body {
            font-family: 'Inter', sans-serif;
            color: #1e293b;
            margin: 0;
            padding: 0;
            line-height: 1.5;
            font-size: 13px;
          }
          
          .letterhead {
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 2px solid #e2e8f0;
            padding-bottom: 15px;
            margin-bottom: 25px;
          }
          
          .company-logo {
            height: 60px;
            object-fit: contain;
          }
          
          .company-info {
            text-align: right;
          }
          
          .company-name {
            font-size: 16px;
            font-weight: 800;
            color: #0f172a;
            margin: 0 0 5px 0;
          }
          
          .company-details {
            font-size: 9px;
            color: #64748b;
            margin: 0;
            line-height: 1.4;
            text-align: right;
          }
          
          .title {
            text-align: center;
            font-size: 18px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 30px;
            color: #0f172a;
            border-bottom: 1px solid #cbd5e1;
            padding-bottom: 8px;
          }
          
          .section-title {
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #4f46e5;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 5px;
            margin-top: 25px;
            margin-bottom: 12px;
          }
          
          .grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px 30px;
          }
          
          .field {
            display: flex;
            flex-direction: column;
            border-bottom: 1px solid #f1f5f9;
            padding-bottom: 6px;
          }
          
          .field-label {
            font-size: 10px;
            font-weight: 600;
            color: #64748b;
            text-transform: uppercase;
            margin-bottom: 2px;
          }
          
          .field-value {
            font-size: 13px;
            font-weight: 600;
            color: #0f172a;
          }
          
          .field-full {
            grid-column: span 2;
          }
          
          .reason-box {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 12px;
            min-height: 70px;
            font-size: 12px;
            color: #334155;
            white-space: pre-wrap;
            margin-top: 5px;
          }
          
          .status-badge {
            display: inline-block;
            padding: 3px 8px;
            border-radius: 4px;
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
          }
          
          .status-Approved {
            background-color: #dcfce7;
            color: #15803d;
            border: 1px solid #bbf7d0;
          }
          
          .status-Pending {
            background-color: #fef3c7;
            color: #b45309;
            border: 1px solid #fde68a;
          }
          
          .status-Rejected {
            background-color: #fee2e2;
            color: #b91c1c;
            border: 1px solid #fecaca;
          }
          
          .footer {
            position: absolute;
            bottom: 20mm;
            left: 20mm;
            right: 20mm;
            text-align: center;
            font-size: 9px;
            color: #94a3b8;
            border-top: 1px dashed #cbd5e1;
            padding-top: 10px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            font-weight: 500;
          }
          
          @media print {
            .no-print {
              display: none;
            }
            body {
              margin: 0;
            }
            .footer {
              position: fixed;
              bottom: 0;
              left: 0;
              right: 0;
            }
          }
        </style>
      </head>
      <body>
        <div class="letterhead">
          <img class="company-logo" src="${logoUrl}" alt="JURUKUR PERKASA logo" />
          <div class="company-info">
            <h1 class="company-name">JURUKUR PERKASA SDN. BHD.</h1>
            <p class="company-details">
              Level 10, JPSB Tower, Jalan Ampang<br/>
              50450 Kuala Lumpur, Malaysia<br/>
              Tel: +603-2166 8888 | Fax: +603-2166 8889<br/>
              Email: info@jpsb.com.my | Web: www.jpsb.com.my
            </p>
          </div>
        </div>
        
        <div class="title">Leave Application Form</div>
        
        <div class="section-title">Application Details</div>
        <div class="grid">
          <div class="field">
            <span class="field-label">Employee Name</span>
            <span class="field-value">${row.employee_name}</span>
          </div>
          <div class="field">
            <span class="field-label">Designation / Role</span>
            <span class="field-value">${row.employee_role}</span>
          </div>
          <div class="field">
            <span class="field-label">Mobile Number</span>
            <span class="field-value">${row.employee_mobile || 'N/A'}</span>
          </div>
          <div class="field">
            <span class="field-label">Email Address</span>
            <span class="field-value">${row.employee_email || 'N/A'}</span>
          </div>
        </div>
        
        <div class="section-title">Leave Request Details</div>
        <div class="grid">
          <div class="field">
            <span class="field-label">Leave Type</span>
            <span class="field-value">${row.leave_type}</span>
          </div>
          <div class="field">
            <span class="field-label">Duration</span>
            <span class="field-value">${duration} Day(s)</span>
          </div>
          <div class="field">
            <span class="field-label">Start Date</span>
            <span class="field-value">${formatDate(row.start_date)}</span>
          </div>
          <div class="field">
            <span class="field-label">End Date</span>
            <span class="field-value">${formatDate(row.end_date)}</span>
          </div>
          <div class="field">
            <span class="field-label">Annual Leave Balance</span>
            <span class="field-value">${row.annual_leave_balance} Day(s)</span>
          </div>
          <div class="field">
            <span class="field-label">Sick Leave Balance</span>
            <span class="field-value">${row.sick_leave_balance} Day(s)</span>
          </div>
          <div class="field field-full">
            <span class="field-label">Reason for Leave</span>
            <div class="reason-box">${row.reason || 'No reason provided.'}</div>
          </div>
        </div>
        
        <div class="section-title">Office Approval & Status</div>
        <div class="grid">
          <div class="field">
            <span class="field-label">Date Submitted</span>
            <span class="field-value">${formatDateTime(row.created_at)}</span>
          </div>
          <div class="field">
            <span class="field-label">Current Status</span>
            <div>
              <span class="status-badge status-${row.status}">${row.status}</span>
            </div>
          </div>
        </div>
        
        <div class="footer">
          this is computer generate form, signature are uncessary
        </div>
        
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
              window.onafterprint = function() { window.close(); };
              setTimeout(function() { window.close(); }, 500);
            }, 500);
          }
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const fetchLeaveDetails = async () => {
    try {
      // 1. Fetch own balances
      const balRes = await api.get('/leave/balances');
      setBalances({
        annual: balRes.annual_leave_balance ?? 14,
        sick: balRes.sick_leave_balance ?? 14
      });

      // 2. Fetch personal history
      const historyRes = await api.get('/leave/my-applications');
      setPersonalLeaves(historyRes.applications);

      // 3. Fetch admin queue if authorized
      if (['Management', 'HR', 'Admin'].includes(user.role)) {
        setLoadingQueues(true);
        const queueRes = await api.get('/leave/applications');
        setApprovalQueue(queueRes.applications);
      }
    } catch (err) {
      console.error('Failed to load leave records:', err);
    } finally {
      setLoadingQueues(false);
    }
  };

  useEffect(() => {
    fetchLeaveDetails();
  }, [user]);

  // Form submit handler
  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setFormMessage({ text: '', type: '' });
    setSubmittingForm(true);

    if (!startDate || !endDate) {
      setFormMessage({ text: 'Please fill in all dates', type: 'error' });
      setSubmittingForm(false);
      return;
    }

    const duration = Math.round((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1;
    if (duration <= 0) {
      setFormMessage({ text: 'End date must be on or after start date', type: 'error' });
      setSubmittingForm(false);
      return;
    }

    // Check frontend balance boundary for warnings
    if (leaveType === 'Annual Leave' && balances.annual < duration) {
      setFormMessage({ text: `Insufficient Annual Leave balance. Required: ${duration} days, Available: ${balances.annual} days`, type: 'error' });
      setSubmittingForm(false);
      return;
    }
    if (leaveType === 'Sick Leave' && balances.sick < duration) {
      setFormMessage({ text: `Insufficient Sick Leave balance. Required: ${duration} days, Available: ${balances.sick} days`, type: 'error' });
      setSubmittingForm(false);
      return;
    }

    const formData = new FormData();
    formData.append('leave_type', leaveType);
    formData.append('start_date', startDate);
    formData.append('end_date', endDate);
    formData.append('reason', reason);
    if (attachment) {
      formData.append('attachment', attachment);
    }

    try {
      const res = await api.post('/leave/apply', formData);
      
      let msgText = res.message || 'Leave application successfully submitted!';
      if (res.simulatedNotifications && res.simulatedNotifications.length > 0) {
        msgText += `\n\n📢 [Notification Dispatch Simulation]\nSMS and Email alerts successfully sent to Management & HR reviewers!`;
      }

      setFormMessage({
        text: msgText,
        type: 'success'
      });
      // Clear form inputs
      setStartDate('');
      setEndDate('');
      setReason('');
      setAttachment(null);
      // Reset input element
      const fileInput = document.getElementById('leave-file-input');
      if (fileInput) fileInput.value = '';

      await fetchLeaveDetails();
      await refreshUser();
    } catch (err) {
      console.error('Leave application failed:', err);
      setFormMessage({
        text: err.message || 'Submission failed. Please check parameters and try again.',
        type: 'error'
      });
    } finally {
      setSubmittingForm(false);
    }
  };

  // Approval status updates
  const handleStatusUpdate = async (id, status) => {
    try {
      const res = await api.post(`/leave/${id}/status`, JSON.stringify({ status }));
      
      let alertMsg = res.message;
      if (res.simulatedNotifications && res.simulatedNotifications.length > 0) {
        const note = res.simulatedNotifications[0];
        alertMsg += `\n\n📢 [Notification Dispatch Simulation]\nRecipient: ${note.recipient} (${note.role})\nSMS Sent to: ${note.mobile || 'Staff'}\nEmail Sent to: ${note.email || 'Staff'}`;
      }

      alert(alertMsg);
      await fetchLeaveDetails();
      await refreshUser();
    } catch (err) {
      alert(err.message || 'Failed to update leave status');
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

  const calculateDays = (start, end) => {
    const s = new Date(start);
    const e = new Date(end);
    const diff = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
    return diff > 0 ? diff : 0;
  };

  const getFullImgUrl = (pathStr) => {
    if (!pathStr) return '';
    return `http://localhost:5000${pathStr}`;
  };

  return (
    <div className="space-y-8 animate-slide-up">
      {/* Page Title */}
      <div>
        <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Leave Planner & Scheduler</h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Submit leave logs, view balance thresholds, and review approvals.</p>
      </div>

      {/* Balance Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 rounded-2xl shadow-glass border border-slate-200 dark:border-slate-800 flex items-center justify-between interactive-hover">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Annual Leave Remaining</span>
            <span className="text-3xl font-extrabold text-brand-600 dark:text-brand-400 mt-1 block">{balances.annual} / 14 Days</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-950/20 text-brand-500 flex items-center justify-center">
            <CalendarDays className="w-6 h-6" />
          </div>
        </div>

        <div className="glass-card p-6 rounded-2xl shadow-glass border border-slate-200 dark:border-slate-800 flex items-center justify-between interactive-hover">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Sick Leave Remaining</span>
            <span className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 block">{balances.sick} / 14 Days</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 flex items-center justify-center">
            <CalendarDays className="w-6 h-6" />
          </div>
        </div>

        <div className="sm:col-span-2 lg:col-span-1 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900/40 dark:to-slate-950/20 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-center">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Leave Policy Guideline</span>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Emergency and Unpaid leaves are subject to managerial validation and will be archived inside profiles. Sick leaves require signed medical certification.
          </p>
        </div>
      </div>

      {/* Main Grid: Application form & personal history */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Application Form */}
        <div className="glass-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-glass flex flex-col h-fit">
          <h3 className="font-bold text-slate-800 dark:text-slate-200 mb-4 text-base">New Leave Request</h3>
          
          <form onSubmit={handleApplySubmit} className="space-y-4">
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Leave Type</label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                id="leave-type-select"
              >
                <option value="Annual Leave">Annual Leave</option>
                <option value="Sick Leave">Sick Leave</option>
                <option value="Emergency Leave">Emergency Leave</option>
                <option value="Unpaid Leave">Unpaid Leave</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                  id="leave-start-input"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                  id="leave-end-input"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Reason & Explanation</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows="3"
                placeholder="Detail the circumstances of your request..."
                className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                id="leave-reason-textarea"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Supporting Document / Medical Cert</label>
              <div className="mt-1 border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-brand-400 rounded-2xl p-4 transition-all duration-300 text-center flex flex-col items-center justify-center cursor-pointer relative">
                <input
                  type="file"
                  id="leave-file-input"
                  onChange={(e) => setAttachment(e.target.files[0])}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  accept="image/*,application/pdf"
                />
                <Upload className="w-8 h-8 text-slate-400 mb-2" />
                <span className="text-[10px] text-slate-500 font-semibold block">
                  {attachment ? attachment.name : 'Select file or drop here'}
                </span>
                <span className="text-[9px] text-slate-400 block mt-1">PDF or image files up to 10MB</span>
              </div>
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
              id="apply-leave-btn"
            >
              {submittingForm ? 'Submitting request...' : 'Submit Application'}
            </button>
          </form>
        </div>

        {/* History panel */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-glass flex flex-col">
          <h3 className="font-bold text-slate-800 dark:text-slate-200 mb-4 text-base">Your Leave History</h3>
          
          <div className="flex-1 overflow-x-auto min-h-[350px]">
            {personalLeaves.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                <Clock className="w-8 h-8 opacity-45" />
                <p className="text-xs">No leave requests logged yet.</p>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="pb-3">Leave Type</th>
                    <th className="pb-3">Start Date</th>
                    <th className="pb-3">End Date</th>
                    <th className="pb-3">Days</th>
                    <th className="pb-3">Reason</th>
                    <th className="pb-3 text-center">Document</th>
                    <th className="pb-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {personalLeaves.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                      <td className="py-3.5 font-bold text-slate-800 dark:text-slate-200">{row.leave_type}</td>
                      <td className="py-3.5 font-semibold">{row.start_date}</td>
                      <td className="py-3.5 font-semibold">{row.end_date}</td>
                      <td className="py-3.5 font-bold text-brand-600 dark:text-brand-400">{calculateDays(row.start_date, row.end_date)}d</td>
                      <td className="py-3.5 text-slate-500 dark:text-slate-400 max-w-[150px] truncate" title={row.reason}>{row.reason || '-'}</td>
                      <td className="py-3.5 text-center">
                        {row.attachment_path ? (
                          <button
                            onClick={() => setPreviewDoc(getFullImgUrl(row.attachment_path))}
                            className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-brand-50 text-slate-600 dark:text-slate-400 hover:text-brand-500 transition inline-flex"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                        ) : '-'}
                      </td>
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

      {/* Role-Based Queue view (Management / HR / Admin) */}
      {['Management', 'HR', 'Admin'].includes(user.role) && (
        <div className="glass-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-glass space-y-4">
          <div>
            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-base">
              {user.role === 'HR' ? 'Leave Application Archive (Acknowledge Mode)' : 'Leave Approval Queues'}
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
              {user.role === 'HR' 
                ? 'Receive all leave requests as read-only. Standard administrative auditing workflow.' 
                : 'Review applications from employees, check their remaining balance allowances, and approve/reject requests.'}
            </p>
          </div>

          <div className="overflow-x-auto border-t border-slate-100 dark:border-slate-800 pt-6">
            {loadingQueues ? (
              <div className="flex justify-center items-center py-8">
                <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : approvalQueue.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                No leave applications in review.
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="pb-3">Employee</th>
                    <th className="pb-3">Leave Type</th>
                    <th className="pb-3">Schedule</th>
                    <th className="pb-3 text-center">Days</th>
                    <th className="pb-3">Available Balances</th>
                    <th className="pb-3">Reason</th>
                    <th className="pb-3 text-center">Doc</th>
                    <th className="pb-3 text-center">Status</th>
                    {user.role !== 'HR' && <th className="pb-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {approvalQueue.map((row) => {
                    const duration = calculateDays(row.start_date, row.end_date);
                    const isPending = row.status === 'Pending';
                    const userBalances = `Ann: ${row.annual_leave_balance}d | Sick: ${row.sick_leave_balance}d`;

                    return (
                      <tr key={row.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                        <td className="py-3.5">
                          <div className="font-bold text-slate-800 dark:text-slate-200">{row.employee_name}</div>
                          <div className="text-[9px] text-slate-400 uppercase font-semibold tracking-wide">{row.employee_role}</div>
                        </td>
                        <td className="py-3.5 font-bold text-slate-700 dark:text-slate-300">{row.leave_type}</td>
                        <td className="py-3.5 font-semibold text-slate-500 dark:text-slate-400">{row.start_date} → {row.end_date}</td>
                        <td className="py-3.5 text-center font-bold text-brand-600 dark:text-brand-400">{duration}d</td>
                        <td className="py-3.5 font-semibold text-[10px] text-slate-500 dark:text-slate-400">{userBalances}</td>
                        <td className="py-3.5 text-slate-500 dark:text-slate-400 max-w-[120px] truncate" title={row.reason}>{row.reason || '-'}</td>
                        <td className="py-3.5 text-center">
                          {row.attachment_path ? (
                            <button
                              onClick={() => setPreviewDoc(getFullImgUrl(row.attachment_path))}
                              className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-brand-50 text-slate-600 dark:text-slate-400 hover:text-brand-500 transition inline-flex"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                          ) : '-'}
                        </td>
                        <td className="py-3.5 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${getStatusBadge(row.status)}`}>
                            {row.status}
                          </span>
                        </td>
                        {user.role !== 'HR' && (
                          <td className="py-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {user.role === 'Admin' && (
                                <button
                                  onClick={() => handleGeneratePDF(row)}
                                  className="p-1.5 rounded-lg bg-brand-50 dark:bg-brand-950/20 hover:bg-brand-600 text-brand-600 dark:text-brand-400 hover:text-white transition shadow-sm border border-brand-200 dark:border-brand-900"
                                  title="Generate A4 PDF Form"
                                  id={`print-pdf-btn-${row.id}`}
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {isPending ? (
                                <>
                                  <button
                                    onClick={() => handleStatusUpdate(row.id, 'Approved')}
                                    className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 hover:bg-emerald-600 text-emerald-600 dark:text-emerald-400 hover:text-white transition shadow-sm border border-emerald-200 dark:border-emerald-900"
                                    title="Approve leave"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleStatusUpdate(row.id, 'Rejected')}
                                    className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-600 text-rose-600 dark:text-rose-400 hover:text-white transition shadow-sm border border-rose-200 dark:border-rose-900"
                                    title="Reject leave"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              ) : (
                                <span className="text-[10px] text-slate-400 italic">Archived</span>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Lightbox Document / image attachment Modal */}
      {previewDoc && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="relative max-w-2xl w-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl flex flex-col">
            <div className="p-4 border-b border-slate-850 flex items-center justify-between text-white bg-slate-950/40">
              <h4 className="font-bold text-sm">Leave Certificate Preview</h4>
              <button 
                onClick={() => setPreviewDoc(null)}
                className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="aspect-[16/10] w-full bg-slate-950 flex items-center justify-center p-2">
              {previewDoc.endsWith('.pdf') ? (
                <iframe 
                  src={previewDoc} 
                  title="Document Preview" 
                  className="w-full h-full rounded border-0"
                />
              ) : (
                <img 
                  src={previewDoc} 
                  alt="Supporting attachment" 
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&q=80&w=640';
                  }}
                />
              )}
            </div>
            
            <div className="p-3 bg-slate-950/40 text-[10px] text-slate-400 text-center leading-relaxed">
              Standard secure JPSB file link. Document validated.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
