import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Clock, 
  CalendarDays, 
  Users, 
  LogOut, 
  Sun, 
  Moon, 
  Sparkles,
  Timer
} from 'lucide-react';

export const Sidebar = ({ activeTab, setActiveTab, sidebarOpen, setSidebarOpen }) => {
  const { user, logout } = useAuth();
  
  // Touch swipe states to close sidebar
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  const [darkMode, setDarkMode] = useState(
    localStorage.getItem('theme') === 'dark' || 
    (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
  );

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const handleTouchStart = (e) => {
    setTouchStart(e.targetTouches[0].clientX);
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    const diff = touchStart - touchEnd;
    if (diff > 50) { // Dragged left by more than 50px
      setSidebarOpen(false); // Swipe to minimize
    }
  };

  if (!user) return null;

  // Define sidebar links based on user roles
  const menuItems = [
    { 
      id: 'dashboard', 
      label: 'Dashboard', 
      icon: LayoutDashboard, 
      roles: ['Admin', 'Management', 'HR', 'Staff'] 
    },
    { 
      id: 'attendance', 
      label: 'Attendance & Clocking', 
      icon: Clock, 
      roles: ['Admin', 'Management', 'HR', 'Staff'] 
    },
    { 
      id: 'leave', 
      label: 'Leave Management', 
      icon: CalendarDays, 
      roles: ['Admin', 'Management', 'HR', 'Staff'] 
    },
    { 
      id: 'overtime', 
      label: 'Log Overtime', 
      icon: Timer, 
      roles: ['Admin', 'Management', 'HR', 'Staff'] 
    },
    { 
      id: 'admin', 
      label: 'Admin Panel', 
      icon: Users, 
      roles: ['Admin'] 
    }
  ];

  const filteredItems = menuItems.filter(item => item.roles.includes(user.role));

  const getRoleColor = (role) => {
    switch (role) {
      case 'Admin': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 border border-purple-200 dark:border-purple-800';
      case 'Management': return 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300 border border-sky-200 dark:border-sky-850';
      case 'HR': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800';
      default: return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700';
    }
  };

  return (
    <>
      {/* Backdrop overlay for mobile when drawer is active */}
      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)}
          className="md:hidden fixed inset-0 bg-slate-950/60 z-30 backdrop-blur-sm transition-opacity duration-300"
          id="sidebar-backdrop"
        />
      )}

      {/* Swipe-sensitive Side Menu Container */}
      <aside 
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`fixed top-0 bottom-0 left-0 w-64 z-40 bg-white dark:bg-darkcard border-r border-slate-200 dark:border-slate-800 flex flex-col h-screen transition-transform duration-300 ease-out md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } glass-card shadow-glass`}
      >
        {/* Brand Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="Jurukur Perkasa Logo" className="w-8 h-8 object-contain rounded-lg" />
            <div>
              <h1 className="font-bold text-lg bg-clip-text text-transparent bg-gradient-to-r from-brand-600 to-indigo-500 dark:from-brand-400 dark:to-indigo-300 tracking-tight flex items-center gap-1 select-none">
                JPSB HR <Sparkles className="w-3.5 h-3.5 text-brand-500 animate-pulse" />
              </h1>
              <p className="text-[9px] text-slate-400 dark:text-slate-500 font-semibold tracking-wider uppercase text-left">HR PORTAL</p>
            </div>
          </div>
          
          {/* Dark/Light mode toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition"
            title="Toggle display mode"
            id="theme-toggle-btn"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400 animate-spin-slow" /> : <Moon className="w-4 h-4 text-slate-500" />}
          </button>
        </div>

        {/* Nav Menu */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto mt-4">
          {filteredItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false); // Auto close sidebar drawer on mobile after selection
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-brand-500 text-white shadow-md shadow-brand-500/10'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
                id={`nav-${item.id}`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-900'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User profile footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl flex items-center gap-3 mb-3 border border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-400 to-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-sm select-none">
              {user.name ? user.name[0] : 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{user.name}</h2>
              <span className={`inline-block px-1.5 py-0.5 mt-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${getRoleColor(user.role)}`}>
                {user.role}
              </span>
            </div>
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-600 dark:hover:text-red-400 text-slate-600 dark:text-slate-400 font-semibold text-xs transition"
            id="logout-btn"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};
