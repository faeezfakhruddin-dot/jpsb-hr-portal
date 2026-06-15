import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { 
  Users, 
  UserPlus, 
  Edit, 
  Trash2, 
  ShieldAlert, 
  X, 
  Info,
  CalendarCheck,
  Search,
  DollarSign
} from 'lucide-react';

export const AdminPanel = () => {
  const { user: currentUser } = useAuth();
  
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null); // If null, we are in CREATE mode

  // Form states
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    role: 'Staff',
    annual_leave_balance: '14',
    sick_leave_balance: '14',
    sick_claim_balance: '1000',
    date_start_of_work: '2026-01-01',
    email: '',
    mobile: ''
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await api.get('/users');
      setUsers(data.users);
    } catch (err) {
      console.error('Failed to load user list:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const openCreateModal = () => {
    setEditingUser(null);
    setFormData({
      username: '',
      password: '',
      name: '',
      role: 'Staff',
      annual_leave_balance: '14',
      sick_leave_balance: '14',
      sick_claim_balance: '1000',
      date_start_of_work: new Date().toISOString().split('T')[0],
      email: '',
      mobile: ''
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (userToEdit) => {
    setEditingUser(userToEdit);
    setFormData({
      username: userToEdit.username,
      password: '', // Blank represents no password change
      name: userToEdit.name,
      role: userToEdit.role,
      annual_leave_balance: String(userToEdit.annual_leave_balance ?? 14),
      sick_leave_balance: String(userToEdit.sick_leave_balance ?? 14),
      sick_claim_balance: String(userToEdit.sick_claim_balance ?? 1000),
      date_start_of_work: userToEdit.date_start_of_work || '2026-01-01',
      email: userToEdit.email || '',
      mobile: userToEdit.mobile || ''
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    // Basic validation
    if (!formData.username.trim() || !formData.name.trim()) {
      setFormError('Username and Name are required fields');
      setSaving(false);
      return;
    }

    if (!editingUser && !formData.password) {
      setFormError('Password is required for new accounts');
      setSaving(false);
      return;
    }

    try {
      const payload = {
        username: formData.username,
        name: formData.name,
        role: formData.role,
        annual_leave_balance: parseInt(formData.annual_leave_balance) || 0,
        sick_leave_balance: parseInt(formData.sick_leave_balance) || 0,
        sick_claim_balance: parseFloat(formData.sick_claim_balance) || 0,
        date_start_of_work: formData.date_start_of_work,
        email: formData.email,
        mobile: formData.mobile
      };

      if (formData.password) {
        payload.password = formData.password;
      }

      if (editingUser) {
        // UPDATE
        await api.put(`/users/${editingUser.id}`, JSON.stringify(payload));
      } else {
        // CREATE
        await api.post('/users', JSON.stringify(payload));
      }

      setModalOpen(false);
      await fetchUsers();
    } catch (err) {
      console.error('Save failed:', err);
      setFormError(err.message || 'An error occurred during save.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = async (userId, userName) => {
    if (userId === currentUser.id) {
      alert('You cannot delete your own admin session.');
      return;
    }

    if (window.confirm(`Are you absolutely sure you want to delete ${userName}'s account? This action will permanently remove all their associated attendance and leave history.`)) {
      try {
        await api.delete(`/users/${userId}`);
        await fetchUsers();
      } catch (err) {
        console.error('Delete failed:', err);
        alert(err.message || 'Delete operation failed.');
      }
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRoleColor = (role) => {
    switch (role) {
      case 'Admin': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
      case 'Management': return 'bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300';
      case 'HR': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300';
      default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    }
  };

  return (
    <div className="space-y-8 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Admin System Console</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Manage corporate accounts, roles, access credentials, and adjust leave allowances.</p>
        </div>
        
        <button
          onClick={openCreateModal}
          className="py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow transition-all duration-300"
          id="add-employee-btn"
        >
          <UserPlus className="w-4 h-4" />
          Add Employee Account
        </button>
      </div>

      {/* Search and Table Card */}
      <div className="glass-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-glass space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="relative w-full max-w-sm">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, role or username..."
              className="w-full py-2 pl-9 pr-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
              id="admin-search-input"
            />
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          </div>
          
          <div className="text-[10px] text-slate-400 font-bold hidden md:block">
            Showing {filteredUsers.length} of {users.length} Employees
          </div>
        </div>

        {/* User Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs">
              No matching employee accounts found.
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                  <th className="pb-3">Employee</th>
                  <th className="pb-3">Username</th>
                  <th className="pb-3 text-center">Role Badge</th>
                  <th className="pb-3 text-center">Annual Leave</th>
                  <th className="pb-3 text-center">Sick Leave</th>
                  <th className="pb-3 text-center">Sick Claim Bal</th>
                  <th className="pb-3">Start of Work</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {filteredUsers.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                    <td className="py-4">
                      <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        {row.name}
                        {row.needs_password_change === 1 && (
                          <span className="inline-block px-1 py-0.2 rounded bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-300 border border-amber-200 dark:border-amber-900/20 text-[8px] font-extrabold tracking-wider uppercase">
                            First Login Pending
                          </span>
                        )}
                      </div>
                      <div className="text-[9px] text-slate-400 font-medium">
                        UID: {row.id} | {row.email || 'no-email@jpsb.com'} | {row.mobile || 'no-mobile'}
                      </div>
                    </td>
                    <td className="py-4 font-semibold text-slate-600 dark:text-slate-400">@{row.username}</td>
                    <td className="py-4 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${getRoleColor(row.role)}`}>
                        {row.role}
                      </span>
                    </td>
                    <td className="py-4 text-center font-bold text-slate-850 dark:text-slate-200">{row.annual_leave_balance} Days</td>
                    <td className="py-4 text-center font-bold text-slate-850 dark:text-slate-200">{row.sick_leave_balance} Days</td>
                    <td className="py-4 text-center font-bold text-emerald-600 dark:text-emerald-400">${row.sick_claim_balance ?? 1000}</td>
                    <td className="py-4 font-semibold text-slate-500 dark:text-slate-400">{row.date_start_of_work || '2026-01-01'}</td>
                    <td className="py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(row)}
                          className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 hover:bg-brand-50 text-slate-600 dark:text-slate-400 hover:text-brand-500 border border-slate-200 dark:border-slate-800 transition"
                          title="Edit user details"
                          id={`edit-user-btn-${row.id}`}
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(row.id, row.name)}
                          disabled={row.id === currentUser.id}
                          className={`p-1.5 rounded-lg border transition ${
                            row.id === currentUser.id
                              ? 'bg-slate-100 border-slate-100 text-slate-300 dark:bg-slate-900 dark:border-slate-900 cursor-not-allowed'
                              : 'bg-red-50 dark:bg-red-950/20 border-red-150 hover:bg-red-650 hover:text-white text-red-600 dark:text-red-400'
                          }`}
                          title={row.id === currentUser.id ? 'Self-deletion restricted' : 'Delete user account'}
                          id={`delete-user-btn-${row.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* CRUD User Dialog Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="relative max-w-md w-full bg-white dark:bg-darkcard rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col animate-slide-up">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h4 className="font-bold text-slate-800 dark:text-slate-200 text-base">
                {editingUser ? `Edit Account: ${editingUser.name}` : 'Create New Employee Account'}
              </h4>
              <button 
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
                id="close-crud-modal-btn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleFormSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Employee Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g. John Doe"
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                  id="form-name-input"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Username (Login ID)</label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  placeholder="e.g. johndoe"
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                  id="form-username-input"
                  disabled={!!editingUser}
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                  {editingUser ? 'Reset Password (Leave blank to keep current)' : 'Account Password'}
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder={editingUser ? 'Enter new password...' : 'Enter secure password...'}
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                  id="form-password-input"
                  required={!editingUser}
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Role Designation</label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                  id="form-role-select"
                >
                  <option value="Staff">Staff (Standard Employee)</option>
                  <option value="Management">Management (Approver)</option>
                  <option value="HR">HR (Auditor)</option>
                  <option value="Admin">Admin (Full System Owner)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Annual Leave Days</label>
                  <input
                    type="number"
                    name="annual_leave_balance"
                    min="0"
                    max="365"
                    value={formData.annual_leave_balance}
                    onChange={handleInputChange}
                    className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                    id="form-annual-bal"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Sick Leave Days</label>
                  <input
                    type="number"
                    name="sick_leave_balance"
                    min="0"
                    max="365"
                    value={formData.sick_leave_balance}
                    onChange={handleInputChange}
                    className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                    id="form-sick-bal"
                    required
                  />
                </div>
              </div>

              {/* Added sections for Sick Claim Balance & Date Start of Work */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Sick Claim Balance ($)</label>
                  <input
                    type="number"
                    name="sick_claim_balance"
                    min="0"
                    value={formData.sick_claim_balance}
                    onChange={handleInputChange}
                    className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                    id="form-sick-claim"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Date Start of Work</label>
                  <input
                    type="date"
                    name="date_start_of_work"
                    value={formData.date_start_of_work}
                    onChange={handleInputChange}
                    className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                    id="form-start-date"
                    required
                  />
                </div>
              </div>
 
              {/* Added sections for Email & Mobile Number */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Email Address</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="e.g. employee@jpsb.com"
                    className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                    id="form-email-input"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Mobile Number</label>
                  <input
                    type="text"
                    name="mobile"
                    value={formData.mobile}
                    onChange={handleInputChange}
                    placeholder="e.g. +6012-3456789"
                    className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold focus:outline-none focus:border-brand-500 transition"
                    id="form-mobile-input"
                    required
                  />
                </div>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-800 text-xs font-semibold border border-rose-100 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-500 font-bold text-xs transition"
                  id="cancel-save-btn"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="py-2.5 px-5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow transition active:scale-95"
                  id="submit-save-btn"
                >
                  {saving ? 'Saving changes...' : 'Save Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
