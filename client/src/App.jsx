import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Sidebar } from './components/Sidebar';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Attendance } from './pages/Attendance';
import { Leave } from './pages/Leave';
import { Overtime } from './pages/Overtime';
import { AdminPanel } from './pages/AdminPanel';
import { ChangePasswordForce } from './components/ChangePasswordForce';
import api from './utils/api';
import { ShieldCheck, RefreshCw, Menu, Bell } from 'lucide-react';

const AppContent = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Notification auditing states
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const res = await api.get('/auth/notifications');
      const list = res.notifications || [];
      
      // If there are new notifications, and it's not the initial mount, trigger native pop-up alert!
      if (list.length > 0 && notifications.length > 0 && list[0].id !== notifications[0].id) {
        const newNotifs = list.filter(n => !notifications.some(old => old.id === n.id));
        newNotifs.forEach(n => {
          if (Notification.permission === 'granted') {
            new Notification(`JPSB Portal: ${n.type} Simulation`, {
              body: n.message.replace(/\[SMS SIMULATION\]|\[WHATSAPP SIMULATION\]|\[EMAIL SIMULATION\]/g, '').trim(),
              icon: '/favicon.ico'
            });
          }
        });
        setUnreadCount(prev => prev + newNotifs.length);
      }
      setNotifications(list);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  useEffect(() => {
    if (!user) return;
    
    fetchNotifications();

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission();
      }
    }

    const interval = setInterval(fetchNotifications, 4000);
    return () => clearInterval(interval);
  }, [user, notifications]);

  // Loading Screen
  if (loading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-950 text-white select-none">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-brand-500/20 mb-2 animate-bounce">
            <span className="font-extrabold text-lg">J</span>
          </div>
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-brand-500" />
            <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase">Verifying security session...</span>
          </div>
        </div>
      </div>
    );
  }

  // Not Logged In - Render Auth Portal
  if (!user) {
    return <Login />;
  }

  // Force Password Change on first-time login
  if (user.needs_password_change) {
    return <ChangePasswordForce />;
  }

  // Active View Tab Mapper
  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard setActiveTab={setActiveTab} />;
      case 'attendance':
        return <Attendance />;
      case 'leave':
        return <Leave />;
      case 'overtime':
        return <Overtime />;
      case 'admin':
        return user.role === 'Admin' ? <AdminPanel /> : <Dashboard setActiveTab={setActiveTab} />;
      default:
        return <Dashboard setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-darkbg text-slate-800 dark:text-slate-200 transition-colors duration-300">
      {/* Dynamic Role-Aware Sidebar Drawer */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        sidebarOpen={sidebarOpen} 
        setSidebarOpen={setSidebarOpen} 
      />
      
      {/* Main Content Area - padded left only on desktop screens (md:pl-64) */}
      <main className="flex-1 min-h-screen pl-0 md:pl-64">
        {/* Top Header Strip */}
        <header className="h-16 px-6 md:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            {/* Hamburger Menu Toggle Button - only visible on mobile (md:hidden) */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 block md:hidden transition"
              title="Open Navigation"
              id="sidebar-toggle-btn"
            >
              <Menu className="w-4.5 h-4.5" />
            </button>

            <div className="flex items-center gap-2">
              <img src="/logo.png" alt="Jurukur Perkasa Logo" className="w-5 h-5 object-contain rounded-md" />
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider hidden sm:inline-block">JPSB HR PORTAL</span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline-block">/</span>
              <span className="text-xs font-bold text-brand-600 dark:text-brand-400 capitalize">{activeTab} panel</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Encryption lock badge */}
            <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-[10px] font-bold flex items-center gap-1.5 shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>TLS Audited Connection</span>
            </div>

            {/* Audited Notifications Dropdown Bell */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setUnreadCount(0);
                }}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-650 dark:text-slate-400 relative transition active:scale-95 flex items-center justify-center"
                title="Audited simulated dispatches"
                id="notifications-bell-btn"
              >
                <Bell className="w-4.5 h-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
                )}
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500"></span>
                )}
              </button>

              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setShowNotifications(false)}></div>
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-darkcard border border-slate-250 dark:border-slate-800 rounded-2xl shadow-xl z-40 p-4 space-y-3 animate-scale-up">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                      <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs">Simulated Notifications Inbox</h4>
                      <span className="text-[9px] bg-brand-50 text-brand-650 dark:bg-brand-950/20 dark:text-brand-300 font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider">
                        WhatsApp & Email
                      </span>
                    </div>

                    <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                      {notifications.length === 0 ? (
                        <div className="text-center py-8 text-[10px] text-slate-400">
                          No notifications audited yet. Submit leave or overtime to trigger simulations.
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div 
                            key={notif.id}
                            className="p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 space-y-1.5 text-left interactive-hover"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[8px] text-slate-400 font-bold uppercase">
                                {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              <span className={`text-[8px] font-extrabold px-1 py-0.2 rounded uppercase ${
                                notif.type === 'WhatsApp' 
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400' 
                                  : 'bg-blue-50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400'
                              }`}>
                                {notif.type}
                              </span>
                            </div>
                            <p className="text-[10.5px] text-slate-600 dark:text-slate-350 leading-relaxed font-semibold">
                              {notif.message.replace(/\[SMS SIMULATION\]|\[WHATSAPP SIMULATION\]|\[EMAIL SIMULATION\]/g, '').trim()}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                    
                    <div className="text-[9px] text-slate-450 dark:text-slate-500 font-bold text-center border-t border-slate-100 dark:border-slate-800 pt-2 leading-relaxed">
                      💡 Audited logs show exact simulated dispatches to your corporate contacts. Enabled by TLS Gateway.
                    </div>
                  </div>
                </>
              )}
            </div>
            
            {/* Visual Indicator of current User */}
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{user.name}</div>
              <div className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">{user.role} console</div>
            </div>
          </div>
        </header>

        {/* Primary Viewport container */}
        <div className="p-4 md:p-8 max-w-6xl mx-auto min-h-[calc(100vh-64px)] pb-16">
          {renderActiveView()}
        </div>
      </main>
    </div>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
