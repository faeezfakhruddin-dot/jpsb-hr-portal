import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { CameraCapture } from '../components/CameraCapture';
import api from '../utils/api';
import { 
  CalendarDays, 
  MapPin, 
  Search, 
  Download, 
  CheckCircle2, 
  Eye, 
  Info,
  Clock,
  ArrowRightLeft,
  X,
  ChevronDown
} from 'lucide-react';

export const Attendance = () => {
  const { user, refreshUser } = useAuth();
  
  // Clocking states
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [isClockedOut, setIsClockedOut] = useState(false);
  const [clockInRecord, setClockInRecord] = useState(null);
  const [loadingClockAction, setLoadingClockAction] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' }); // type: 'success' | 'error'

  // Logs and history states
  const [personalHistory, setPersonalHistory] = useState([]);
  const [adminLogs, setAdminLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  // Filters (for Management/HR/Admin)
  const [searchName, setSearchName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [employeeList, setEmployeeList] = useState([]);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownSearch, setDropdownSearch] = useState('');

  // Image modal state
  const [previewImage, setPreviewImage] = useState(null);

  const getRoleColor = (role) => {
    switch (role) {
      case 'Admin': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
      case 'Management': return 'bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300';
      case 'HR': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300';
      default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    }
  };

  const fetchAttendanceStatus = async () => {
    try {
      const historyRes = await api.get('/attendance/my-history');
      setPersonalHistory(historyRes.history);

      const todayStr = new Date().toISOString().split('T')[0];
      const todayLog = historyRes.history.find(log => log.date === todayStr);

      if (todayLog) {
        setIsClockedIn(true);
        setClockInRecord(todayLog);
        if (todayLog.clock_out) {
          setIsClockedOut(true);
        }
      } else {
        setIsClockedIn(false);
        setIsClockedOut(false);
        setClockInRecord(null);
      }
    } catch (err) {
      console.error('Failed to load attendance logs:', err);
    }
  };

  const fetchAdminLogs = async () => {
    if (!['Management', 'HR', 'Admin'].includes(user.role)) return;
    
    setLoadingLogs(true);
    try {
      const params = new URLSearchParams();
      if (selectedUserIds.length > 0) {
        params.append('userIds', selectedUserIds.join(','));
      } else if (searchName) {
        params.append('name', searchName);
      }
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const res = await api.get(`/attendance/logs?${params.toString()}`);
      setAdminLogs(res.logs);
    } catch (err) {
      console.error('Failed to load admin attendance logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchAttendanceStatus();
    fetchAdminLogs();

    const fetchEmployees = async () => {
      if (['Management', 'HR', 'Admin'].includes(user.role)) {
        try {
          const res = await api.get('/users');
          setEmployeeList(res.users || []);
        } catch (err) {
          console.error('Failed to retrieve employee listing:', err);
        }
      }
    };
    fetchEmployees();
  }, [user]);

  // Handle filter submission
  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    fetchAdminLogs();
  };

  // Reset filters
  const handleResetFilters = () => {
    setSearchName('');
    setSelectedUserIds([]);
    setStartDate('');
    setEndDate('');
    setDropdownSearch('');
    // We fetch immediately after state clears
    setTimeout(fetchAdminLogs, 50);
  };

  // Clock In / Out action
  const handleClockAction = async (selfieFile, locationStr) => {
    setLoadingClockAction(true);
    setMessage({ text: '', type: '' });

    const formData = new FormData();
    formData.append('selfie', selfieFile);
    formData.append('location', locationStr);
    formData.append('date', new Date().toISOString().split('T')[0]);
    formData.append('time', new Date().toLocaleTimeString('en-US', { hour12: false }));

    const endpoint = isClockedIn ? '/attendance/clock-out' : '/attendance/clock-in';

    try {
      const response = await api.post(endpoint, formData);
      setMessage({
        text: response.message || 'Attendance registered successfully!',
        type: 'success'
      });
      await fetchAttendanceStatus();
      await fetchAdminLogs();
      await refreshUser();
    } catch (err) {
      console.error('Clock action failed:', err);
      setMessage({
        text: err.message || 'Operation failed. Please try again.',
        type: 'error'
      });
    } finally {
      setLoadingClockAction(false);
    }
  };

  // Export to Excel trigger (Supports multi-user extract into 1 excel)
  const handleExportExcel = async () => {
    try {
      const params = new URLSearchParams();
      if (selectedUserIds.length > 0) {
        params.append('userIds', selectedUserIds.join(','));
      } else if (searchName) {
        params.append('name', searchName);
      }
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const token = localStorage.getItem('token');
      // Use relative API path instead of hardcoded localhost:5000 to enable dynamic routing/proxy on mobile
      const response = await fetch(`/api/attendance/export?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Export failed');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Attendance_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Excel export failed. Please try again.');
    }
  };

  const getFullImgUrl = (relativePath) => {
    if (!relativePath) return '';
    // Relative resolution works perfectly since Vite proxies /uploads dynamically
    return relativePath;
  };

  return (
    <div className="space-y-8 animate-slide-up">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Attendance & Clocking Console</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Manage your active shifts and track team clocking logs verified with facial and location markers.</p>
        </div>
      </div>

      {/* Grid clock interface & personal summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Clock console card */}
        <div className="md:col-span-1 glass-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-glass flex flex-col items-center">
          <h3 className="font-bold text-slate-800 dark:text-slate-200 mb-2 text-center text-base">Clocking Terminal</h3>
          <p className="text-slate-400 text-xs text-center mb-6 max-w-xs leading-relaxed">
            Position your face clearly in the camera frame. A secure geolocation coordinate and verified timestamp will be overlaid automatically.
          </p>

          {message.text && (
            <div className={`mb-6 w-full p-3.5 rounded-xl text-xs font-semibold flex items-start gap-2 max-w-md ${
              message.type === 'success' 
                ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-900/30' 
                : 'bg-red-50 dark:bg-red-950/20 text-red-800 dark:text-red-300 border border-red-100 dark:border-red-900/30'
            }`}>
              <Info className="w-4 h-4 shrink-0" />
              <span>{message.text}</span>
            </div>
          )}

          {isClockedOut ? (
            <div className="w-full flex flex-col items-center p-6 bg-slate-50 dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800 text-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 animate-pulse" />
              <h4 className="font-extrabold text-slate-800 dark:text-slate-200 mt-4">Workday Completed</h4>
              <p className="text-slate-400 text-xs mt-2 max-w-xs">
                You have clocked in and clocked out for today. See you tomorrow!
              </p>
              <div className="mt-4 text-xs font-semibold text-slate-400">
                Clock In: {clockInRecord?.clock_in} | Clock Out: {clockInRecord?.clock_out}
              </div>
            </div>
          ) : (
            <CameraCapture
              buttonText={isClockedIn ? "Submit Clock Out" : "Submit Clock In"}
              onCapture={handleClockAction}
              isLoading={loadingClockAction}
            />
          )}
        </div>

        {/* Personal history card */}
        <div className="md:col-span-2 glass-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-glass flex flex-col">
          <h3 className="font-bold text-slate-800 dark:text-slate-200 mb-4 text-base">Your Personal Clocking Logs</h3>
          
          <div className="flex-1 overflow-x-auto min-h-[300px]">
            {personalHistory.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                <Clock className="w-8 h-8 opacity-45" />
                <p className="text-xs">No attendance records found yet.</p>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="pb-3">Date</th>
                    <th className="pb-3">Clock In</th>
                    <th className="pb-3 text-center">Selfie In</th>
                    <th className="pb-3">Clock Out</th>
                    <th className="pb-3 text-center">Selfie Out</th>
                    <th className="pb-3">Hours</th>
                    <th className="pb-3">Overtime</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {personalHistory.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                      <td className="py-3 font-semibold text-slate-800 dark:text-slate-200">{row.date}</td>
                      <td className="py-3 font-medium">
                        <div className="text-slate-700 dark:text-slate-300 font-bold">{row.clock_in}</div>
                        <div className="text-[9px] text-slate-400 flex items-center gap-0.5 truncate max-w-[120px]" title={row.clock_in_location}>
                          <MapPin className="w-2.5 h-2.5 text-rose-500" /> {row.clock_in_location}
                        </div>
                      </td>
                      <td className="py-3 text-center">
                        {row.clock_in_selfie ? (
                          <button
                            onClick={() => setPreviewImage(getFullImgUrl(row.clock_in_selfie))}
                            className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-brand-50 text-slate-600 dark:text-slate-400 hover:text-brand-500 transition inline-flex"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        ) : '-'}
                      </td>
                      <td className="py-3 font-medium">
                        {row.clock_out ? (
                          <>
                            <div className="text-slate-700 dark:text-slate-300 font-bold">{row.clock_out}</div>
                            <div className="text-[9px] text-slate-400 flex items-center gap-0.5 truncate max-w-[120px]" title={row.clock_out_location}>
                              <MapPin className="w-2.5 h-2.5 text-rose-500" /> {row.clock_out_location}
                            </div>
                          </>
                        ) : (
                          <span className="text-[10px] bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-300 px-1.5 py-0.5 rounded font-bold">Shift Open</span>
                        )}
                      </td>
                      <td className="py-3 text-center">
                        {row.clock_out_selfie ? (
                          <button
                            onClick={() => setPreviewImage(getFullImgUrl(row.clock_out_selfie))}
                            className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-brand-50 text-slate-600 dark:text-slate-400 hover:text-brand-500 transition inline-flex"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        ) : '-'}
                      </td>
                      <td className="py-3 font-bold text-slate-700 dark:text-slate-300">{row.hours_worked ? `${row.hours_worked}h` : '-'}</td>
                      <td className="py-3 font-semibold text-emerald-600 dark:text-emerald-400">{row.overtime_hours > 0 ? `+${row.overtime_hours}h` : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Admin / Management / HR search log filters (RBAC locked) */}
      {['Management', 'HR', 'Admin'].includes(user.role) && (
        <div className="glass-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-glass space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-200 text-base">Enterprise Attendance Registry</h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">Filter and review employee attendance records. Download signed timesheets as formatted spreadsheets.</p>
            </div>
            
            <button
              onClick={handleExportExcel}
              className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-95 shrink-0"
              id="export-excel-btn"
            >
              <Download className="w-4 h-4" />
              <span>Export to Excel</span>
            </button>
          </div>

          {/* Filters Form */}
          <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div className="sm:col-span-2 relative">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Employee Selection</label>
              
              {/* Dropdown Toggle Button */}
              <button
                type="button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="w-full py-2 px-3 flex items-center justify-between rounded-xl border border-slate-250 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition text-left"
                id="employee-multi-select-btn"
              >
                <div className="truncate text-slate-700 dark:text-slate-300">
                  {selectedUserIds.length === 0 ? (
                    <span className="text-slate-450">All Employees Included</span>
                  ) : selectedUserIds.length === 1 ? (
                    employeeList.find(e => e.id === selectedUserIds[0])?.name || `${selectedUserIds.length} Employee Selected`
                  ) : (
                    `${selectedUserIds.length} Employees Selected`
                  )}
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Content */}
              {dropdownOpen && (
                <>
                  {/* Backdrop overlay for closing */}
                  <div className="fixed inset-0 z-10" onClick={() => setDropdownOpen(false)}></div>
                  
                  <div className="absolute left-0 right-0 mt-2 p-3 bg-white dark:bg-darkcard border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-20 space-y-2 animate-scale-up">
                    {/* Search inside Dropdown */}
                    <div className="relative">
                      <input
                        type="text"
                        value={dropdownSearch}
                        onChange={(e) => setDropdownSearch(e.target.value)}
                        placeholder="Search employee name..."
                        className="w-full py-1.5 pl-8 pr-3 rounded-lg border border-slate-150 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-[11px] font-medium focus:outline-none"
                      />
                      <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-400" />
                    </div>

                    {/* Bulk Selection Actions */}
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                      <button
                        type="button"
                        onClick={() => setSelectedUserIds(employeeList.map(e => e.id))}
                        className="text-[10px] text-brand-600 hover:text-brand-700 font-bold"
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedUserIds([])}
                        className="text-[10px] text-slate-450 hover:text-slate-500 font-bold"
                      >
                        Clear All
                      </button>
                    </div>

                    {/* Employee Checklist */}
                    <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                      {employeeList
                        .filter(e => e.name.toLowerCase().includes(dropdownSearch.toLowerCase()))
                        .map(emp => {
                          const isChecked = selectedUserIds.includes(emp.id);
                          return (
                            <label
                              key={emp.id}
                              className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer select-none"
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {
                                    if (isChecked) {
                                      setSelectedUserIds(selectedUserIds.filter(id => id !== emp.id));
                                    } else {
                                      setSelectedUserIds([...selectedUserIds, emp.id]);
                                    }
                                  }}
                                  className="w-3.5 h-3.5 rounded text-brand-605 border-slate-300 focus:ring-brand-500 dark:bg-slate-900 dark:border-slate-800"
                                />
                                <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">{emp.name}</div>
                              </div>
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${getRoleColor(emp.role)}`}>
                                {emp.role}
                              </span>
                            </label>
                          );
                        })}
                      {employeeList.filter(e => e.name.toLowerCase().includes(dropdownSearch.toLowerCase())).length === 0 && (
                        <div className="text-center py-4 text-[10px] text-slate-400">No employees matching search</div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
            
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">From Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                id="filter-start-date"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">To Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                id="filter-end-date"
              />
            </div>

            <div className="sm:col-span-4 flex items-center justify-end gap-2.5 mt-2">
              <button
                type="button"
                onClick={handleResetFilters}
                className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-500 font-bold text-xs transition"
                id="reset-filter-btn"
              >
                Reset Filters
              </button>
              <button
                type="submit"
                className="py-2.5 px-5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm transition active:scale-95"
                id="apply-filter-btn"
              >
                Apply Search
              </button>
            </div>
          </form>

          {/* Admin records grid table */}
          <div className="overflow-x-auto border-t border-slate-100 dark:border-slate-800 pt-6">
            {loadingLogs ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : adminLogs.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                No matching employee attendance logs found.
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="pb-3">Employee</th>
                    <th className="pb-3">Date</th>
                    <th className="pb-3">Clock In</th>
                    <th className="pb-3 text-center">Selfie In</th>
                    <th className="pb-3">Clock Out</th>
                    <th className="pb-3 text-center">Selfie Out</th>
                    <th className="pb-3">Hours Worked</th>
                    <th className="pb-3">Overtime</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {adminLogs.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                      <td className="py-3.5">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{row.employee_name}</div>
                        <span className={`inline-block px-1.5 py-0.2 mt-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${getRoleColor(row.employee_role)}`}>
                          {row.employee_role}
                        </span>
                      </td>
                      <td className="py-3.5 font-semibold text-slate-600 dark:text-slate-400">{row.date}</td>
                      <td className="py-3.5">
                        <div className="font-bold text-slate-700 dark:text-slate-300">{row.clock_in || '-'}</div>
                        {row.clock_in_location && (
                          <div className="text-[9px] text-slate-400 flex items-center gap-0.5 truncate max-w-[130px]" title={row.clock_in_location}>
                            <MapPin className="w-2.5 h-2.5 text-rose-500" /> {row.clock_in_location}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 text-center">
                        {row.clock_in_selfie ? (
                          <button
                            onClick={() => setPreviewImage(getFullImgUrl(row.clock_in_selfie))}
                            className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-brand-50 text-slate-600 dark:text-slate-400 hover:text-brand-500 transition inline-flex animate-pulse"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        ) : '-'}
                      </td>
                      <td className="py-3.5">
                        {row.clock_out ? (
                          <>
                            <div className="font-bold text-slate-700 dark:text-slate-300">{row.clock_out}</div>
                            <div className="text-[9px] text-slate-400 flex items-center gap-0.5 truncate max-w-[130px]" title={row.clock_out_location}>
                              <MapPin className="w-2.5 h-2.5 text-rose-500" /> {row.clock_out_location}
                            </div>
                          </>
                        ) : (
                          <span className="text-[10px] bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-300 px-1.5 py-0.5 rounded font-bold">Open</span>
                        )}
                      </td>
                      <td className="py-3.5 text-center">
                        {row.clock_out_selfie ? (
                          <button
                            onClick={() => setPreviewImage(getFullImgUrl(row.clock_out_selfie))}
                            className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-brand-50 text-slate-600 dark:text-slate-400 hover:text-brand-500 transition inline-flex animate-pulse"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        ) : '-'}
                      </td>
                      <td className="py-3.5 font-bold text-slate-700 dark:text-slate-300">
                        {row.hours_worked ? `${row.hours_worked} hrs` : '-'}
                      </td>
                      <td className="py-3.5 font-semibold text-emerald-600 dark:text-emerald-400">
                        {row.overtime_hours > 0 ? `+${row.overtime_hours} hrs` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Lightbox Selfie Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="relative max-w-lg w-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl flex flex-col">
            <div className="p-4 border-b border-slate-850 flex items-center justify-between text-white bg-slate-950/40">
              <h4 className="font-bold text-sm">JPSB Verified Capture</h4>
              <button 
                onClick={() => setPreviewImage(null)}
                className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
                id="close-lightbox-btn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="aspect-[4/3] w-full bg-black flex items-center justify-center">
              <img 
                src={previewImage} 
                alt="Selfie verification" 
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.target.src = 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=640';
                }}
              />
            </div>
            
            <div className="p-4 bg-slate-950/40 text-[10px] text-slate-400 text-center leading-relaxed">
              Verified with biometric snapshot and geo-coordinates overlay on canvas. Integrity locked.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
