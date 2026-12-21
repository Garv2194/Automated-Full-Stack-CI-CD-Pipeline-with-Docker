import { useCallback, useEffect, useMemo, useState } from 'react';
import './index.css';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'token';

// Match apiStatus values to the status enum in backend/src/models/Task.js
const STATUS_COLUMNS = [
  { id: 'todo', label: 'To-do', apiStatus: 'pending' },
  { id: 'in-progress', label: 'In progress', apiStatus: 'in-progress' },
  { id: 'review', label: 'Review', apiStatus: 'review' },
  { id: 'done', label: 'Done', apiStatus: 'completed' },
];

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: 'overview' },
  { id: 'tasks', label: 'Tasks', icon: 'tasks' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar' },
  { id: 'reports', label: 'Reports', icon: 'reports' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getColumnApiStatus(columnId) {
  const match = STATUS_COLUMNS.find((col) => col.id === columnId);
  return match ? match.apiStatus : 'pending';
}

function normalizeStatus(value) {
  const clean = String(value || '').trim().toLowerCase();
  if (clean === 'completed' || clean === 'done') return 'done';
  if (clean === 'review' || clean === 'in-review') return 'review';
  if (clean === 'in-progress' || clean === 'in_progress' || clean === 'in progress') {
    return 'in-progress';
  }
  return 'todo';
}

function normalizePriority(value) {
  const clean = String(value || '').trim().toLowerCase();
  if (clean === 'high') return 'high';
  if (clean === 'low') return 'low';
  return 'medium';
}

function getInitials(name) {
  if (!name) return 'U';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatFullDate(date) {
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatShortDate(value) {
  if (!value) return 'Today';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Today';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function toLocalDayKey(value) {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getMondayIndex(date) {
  const jsDay = date.getDay();
  return jsDay === 0 ? 6 : jsDay - 1;
}

async function apiRequest(path, options = {}, token = '') {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    const errMessage = data?.message || data?.error || `Request failed (${res.status})`;
    const err = new Error(errMessage);
    err.status = res.status;
    throw err;
  }

  return data;
}

function Icon({ name, size = 18 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };

  switch (name) {
    case 'logo':
      return (
        <svg {...common} strokeWidth={2.4}>
          <path d="M5 7l7 5 7-5" />
          <path d="M5 13l7 5 7-5" />
        </svg>
      );
    case 'overview':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="2" />
          <rect x="14" y="3" width="7" height="7" rx="2" />
          <rect x="3" y="14" width="7" height="7" rx="2" />
          <rect x="14" y="14" width="7" height="7" rx="2" />
        </svg>
      );
    case 'tasks':
      return (
        <svg {...common}>
          <path d="M9 6h11M9 12h11M9 18h11" />
          <path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
      );
    case 'reports':
      return (
        <svg {...common}>
          <path d="M4 20h16" />
          <rect x="6" y="11" width="3" height="6" rx="1" />
          <rect x="11" y="6" width="3" height="11" rx="1" />
          <rect x="16" y="13" width="3" height="4" rx="1" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.4 1z" />
        </svg>
      );
    case 'search':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...common}>
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'more':
      return (
        <svg {...common}>
          <circle cx="12" cy="5" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="12" cy="19" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <path d="M5 13l4 4L19 7" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case 'alert':
      return (
        <svg {...common}>
          <path d="M12 3L2 20h20L12 3z" />
          <path d="M12 10v4M12 17h.01" />
        </svg>
      );
    case 'layers':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="14" rx="3" />
          <path d="M8 10h8M8 14h5" />
        </svg>
      );
    case 'chevronRight':
      return (
        <svg {...common}>
          <path d="M9 6l6 6-6 6" />
        </svg>
      );
    case 'chevronLeft':
      return (
        <svg {...common}>
          <path d="M15 6l-6 6 6 6" />
        </svg>
      );
    case 'logout':
      return (
        <svg {...common}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5M21 12H9" />
        </svg>
      );
    case 'close':
      return (
        <svg {...common}>
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...common}>
          <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );
    case 'refresh':
      return (
        <svg {...common}>
          <path d="M21 12a9 9 0 1 1-2.6-6.4L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
      );
    default:
      return null;
  }
}

function AuthView({ onSuccess }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login' ? { email, password } : { name, email, password };
      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const authToken = data?.token || data?.accessToken;
      if (!authToken) throw new Error('Token missing from server response.');
      onSuccess(authToken, data?.user || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark">
            <Icon name="logo" size={20} />
          </span>
          <span className="brand-name">TaskFlow</span>
        </div>

        <h1 className="auth-title">
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </h1>
        <p className="auth-sub">
          {mode === 'login'
            ? 'Sign in to manage your tasks and track progress.'
            : 'Set up your workspace in seconds.'}
        </p>

        {error && (
          <div className="toast error" style={{ marginBottom: 14 }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="field">
              <label htmlFor="auth-name">Full name</label>
              <input
                id="auth-name"
                type="text"
                placeholder="Garv Mall"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <button
            type="submit"
            className="primary-btn"
            style={{ width: '100%', justifyContent: 'center', marginTop: 6 }}
            disabled={submitting}
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign in'
                : 'Create account'}
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'login' ? 'New here?' : 'Already have an account?'}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError('');
            }}
          >
            {mode === 'login' ? 'Create account' : 'Sign in'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [health, setHealth] = useState({ status: 'checking', database: 'checking' });
  const [loading, setLoading] = useState(false);

  const [activeNav, setActiveNav] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const [chartMode, setChartMode] = useState('week');
  const [heatmapWeeks, setHeatmapWeeks] = useState(12);
  const [hoveredBar, setHoveredBar] = useState(null);
  const [hoveredCell, setHoveredCell] = useState(null);

  const [openMenuId, setOpenMenuId] = useState(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [toast, setToast] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTargetColumn, setModalTargetColumn] = useState('todo');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPriority, setNewPriority] = useState('medium');
  const [creating, setCreating] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState(null);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setUser(null);
    setTasks([]);
    setShowUserMenu(false);
    setOpenMenuId(null);
  }, []);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
  }, []);

  const loadDashboard = useCallback(
    async (activeToken) => {
      if (!activeToken) return;
      setLoading(true);
      try {
        const [profileRes, tasksRes, healthRes] = await Promise.all([
          apiRequest('/auth/profile', {}, activeToken),
          apiRequest('/tasks', {}, activeToken),
          apiRequest('/health').catch(() => ({
            status: 'unreachable',
            database: 'unknown',
          })),
        ]);
        const profileData = profileRes?.user || profileRes || null;
        setUser(profileData);
        setTasks(Array.isArray(tasksRes) ? tasksRes : tasksRes?.tasks || []);
        setHealth(healthRes || { status: 'unknown', database: 'unknown' });
      } catch (err) {
        if (err.status === 401) {
          handleLogout();
        } else {
          showToast('error', err.message);
        }
      } finally {
        setLoading(false);
      }
    },
    [handleLogout, showToast]
  );

  useEffect(() => {
    if (token) {
      loadDashboard(token);
    }
  }, [token, loadDashboard]);

  useEffect(() => {
    function handleWindowClick() {
      setOpenMenuId(null);
      setShowUserMenu(false);
    }
    window.addEventListener('click', handleWindowClick);
    return () => window.removeEventListener('click', handleWindowClick);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleAuthSuccess = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    if (nextUser) setUser(nextUser);
    setToken(nextToken);
  }, []);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchesPriority =
        priorityFilter === 'all' || normalizePriority(task.priority) === priorityFilter;
      if (!matchesPriority) return false;
      if (!q) return true;
      const title = String(task.title || '').toLowerCase();
      const desc = String(task.description || '').toLowerCase();
      return title.includes(q) || desc.includes(q);
    });
  }, [tasks, searchQuery, priorityFilter]);

  const summary = useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    let review = 0;
    let todo = 0;
    let highActive = 0;
    let highCount = 0;
    let mediumCount = 0;
    let lowCount = 0;

    tasks.forEach((task) => {
      const st = normalizeStatus(task.status);
      const pr = normalizePriority(task.priority);
      if (st === 'done') completed += 1;
      else if (st === 'in-progress') inProgress += 1;
      else if (st === 'review') review += 1;
      else todo += 1;

      if (pr === 'high') {
        highCount += 1;
        if (st !== 'done') highActive += 1;
      } else if (pr === 'medium') {
        mediumCount += 1;
      } else {
        lowCount += 1;
      }
    });

    return {
      total: tasks.length,
      completed,
      inProgress,
      review,
      todo,
      highActive,
      highCount,
      mediumCount,
      lowCount,
    };
  }, [tasks]);

  const barChartData = useMemo(() => {
    if (chartMode === 'priority') {
      const groups = [
        { key: 'high', label: 'High', total: 0, done: 0 },
        { key: 'medium', label: 'Medium', total: 0, done: 0 },
        { key: 'low', label: 'Low', total: 0, done: 0 },
      ];
      tasks.forEach((task) => {
        const pr = normalizePriority(task.priority);
        const target = groups.find((g) => g.key === pr);
        if (target) {
          target.total += 1;
          if (normalizeStatus(task.status) === 'done') target.done += 1;
        }
      });
      return groups;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const mondayOffset = getMondayIndex(today);
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - mondayOffset);

    const dayMap = new Map();
    const days = DAY_LABELS.map((label, idx) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + idx);
      const key = toLocalDayKey(d);
      const item = { key, label, total: 0, done: 0 };
      dayMap.set(key, item);
      return item;
    });

    tasks.forEach((task) => {
      const key = toLocalDayKey(task.createdAt || task.updatedAt);
      const target = dayMap.get(key);
      if (target) {
        target.total += 1;
        if (normalizeStatus(task.status) === 'done') target.done += 1;
      }
    });

    return days;
  }, [tasks, chartMode]);

  const maxBarValue = useMemo(() => {
    const maxFound = barChartData.reduce((acc, item) => Math.max(acc, item.total), 0);
    return Math.max(4, Math.ceil(maxFound / 4) * 4);
  }, [barChartData]);

  const heatmapColumns = useMemo(() => {
    const countsByDay = new Map();
    tasks.forEach((task) => {
      const key = toLocalDayKey(task.updatedAt || task.createdAt);
      if (!key) return;
      countsByDay.set(key, (countsByDay.get(key) || 0) + 1);
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endSundayOffset = 6 - getMondayIndex(today);
    const endDate = new Date(today);
    endDate.setDate(today.getDate() + endSundayOffset);

    const startDate = new Date(endDate);
    startDate.setDate(endDate.getDate() - (heatmapWeeks * 7 - 1));

    const columns = [];
    for (let w = 0; w < heatmapWeeks; w += 1) {
      const cells = [];
      for (let d = 0; d < 7; d += 1) {
        const current = new Date(startDate);
        current.setDate(startDate.getDate() + w * 7 + d);
        const key = toLocalDayKey(current);
        const count = countsByDay.get(key) || 0;
        let level = 0;
        if (count >= 4) level = 3;
        else if (count >= 2) level = 2;
        else if (count >= 1) level = 1;

        cells.push({
          key,
          label: current.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
          count,
          level,
        });
      }
      columns.push({ id: `w-${w}`, cells });
    }
    return columns;
  }, [tasks, heatmapWeeks]);

  const groupedByColumn = useMemo(() => {
    const map = new Map();
    STATUS_COLUMNS.forEach((col) => map.set(col.id, []));
    filteredTasks.forEach((task) => {
      const colId = normalizeStatus(task.status);
      const list = map.get(colId);
      if (list) list.push(task);
    });
    return map;
  }, [filteredTasks]);

  const groupedByDate = useMemo(() => {
    const map = new Map();
    filteredTasks.forEach((task) => {
      const key = toLocalDayKey(task.createdAt || task.updatedAt) || 'undated';
      const existing = map.get(key) || {
        key,
        label: task.createdAt
          ? formatFullDate(new Date(task.createdAt))
          : 'Recent tasks',
        items: [],
      };
      existing.items.push(task);
      map.set(key, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.key.localeCompare(a.key));
  }, [filteredTasks]);

  function openCreateModal(columnId = 'todo') {
    setModalTargetColumn(columnId);
    setNewTitle('');
    setNewDesc('');
    setNewPriority('medium');
    setModalOpen(true);
  }

  async function handleCreateTask(e) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      let created = await apiRequest(
        '/tasks',
        {
          method: 'POST',
          body: JSON.stringify({
            title: newTitle.trim(),
            description: newDesc.trim(),
            priority: newPriority,
          }),
        },
        token
      );

      if (modalTargetColumn !== 'todo' && created?._id) {
        try {
          created = await apiRequest(
            `/tasks/${created._id}/status`,
            {
              method: 'PATCH',
              body: JSON.stringify({ status: getColumnApiStatus(modalTargetColumn) }),
            },
            token
          );
        } catch (statusErr) {
          showToast(
            'error',
            `Task created, but moving to "${modalTargetColumn}" failed: ${statusErr.message}`
          );
        }
      } else {
        showToast('success', 'Task created.');
      }

      setTasks((prev) => [created, ...prev]);
      setModalOpen(false);
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setCreating(false);
    }
  }

  async function handleStatusChange(taskId, targetColumnId) {
    setOpenMenuId(null);
    setBusyTaskId(taskId);
    try {
      const updated = await apiRequest(
        `/tasks/${taskId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: getColumnApiStatus(targetColumnId) }),
        },
        token
      );
      setTasks((prev) => prev.map((t) => (t._id === taskId ? updated : t)));
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setBusyTaskId(null);
    }
  }

  async function handleDeleteTask(taskId) {
    setOpenMenuId(null);
    setBusyTaskId(taskId);
    try {
      await apiRequest(`/tasks/${taskId}`, { method: 'DELETE' }, token);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      showToast('success', 'Task deleted.');
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setBusyTaskId(null);
    }
  }

  if (!token) {
    return <AuthView onSuccess={handleAuthSuccess} />;
  }

  const displayName = user?.name || 'there';
  const firstName = String(displayName).trim().split(/\s+/)[0];
  const apiHealthy = health?.status === 'ok' && health?.database === 'connected';

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-top">
          <div className="brand">
            <span className="brand-mark">
              <Icon name="logo" size={20} />
            </span>
            {!sidebarCollapsed && <span className="brand-name">TaskFlow</span>}
          </div>
          <button
            type="button"
            className="collapse-btn"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setSidebarCollapsed((prev) => !prev)}
          >
            <Icon name={sidebarCollapsed ? 'chevronRight' : 'chevronLeft'} size={14} />
          </button>
        </div>

        <nav className="nav-list" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${activeNav === item.id ? 'active' : ''}`}
              onClick={() => setActiveNav(item.id)}
              title={item.label}
            >
              <Icon name={item.icon} size={18} />
              {!sidebarCollapsed && <span>{item.label}</span>}
            </button>
          ))}
        </nav>

        {!sidebarCollapsed && (
          <>
            <div className="sidebar-divider" />
            <div className="sidebar-section-head">
              <span className="sidebar-section-title">Priority filters</span>
              {priorityFilter !== 'all' && (
                <button
                  type="button"
                  className="clear-filter-btn"
                  onClick={() => setPriorityFilter('all')}
                >
                  Reset
                </button>
              )}
            </div>

            <div className="filter-list">
              {[
                { id: 'all', name: 'All tasks', sub: 'Full workspace', count: summary.total },
                { id: 'high', name: 'High priority', sub: 'Urgent items', count: summary.highCount },
                { id: 'medium', name: 'Medium priority', sub: 'Standard work', count: summary.mediumCount },
                { id: 'low', name: 'Low priority', sub: 'Backlog items', count: summary.lowCount },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`filter-row ${priorityFilter === item.id ? 'active' : ''}`}
                  onClick={() => setPriorityFilter(item.id)}
                >
                  <span className={`filter-avatar ${item.id}`}>
                    {item.id === 'all' ? 'All' : item.id[0].toUpperCase()}
                  </span>
                  <span className="filter-meta">
                    <span className="filter-name">{item.name}</span>
                    <span className="filter-sub">{item.sub}</span>
                  </span>
                  <span className="filter-count">{item.count}</span>
                </button>
              ))}
            </div>

            <div className="status-card">
              <div className="status-card-title">
                <Icon name="shield" size={18} />
                <span>{apiHealthy ? 'Pipeline Ready' : 'Check Backend'}</span>
              </div>
              <p className="status-card-text">
                API: {health?.status || 'unknown'} · DB: {health?.database || 'unknown'}
              </p>
              <button
                type="button"
                className="status-card-btn"
                onClick={() => loadDashboard(token)}
                disabled={loading}
              >
                <Icon name="refresh" size={14} />
                <span>{loading ? 'Refreshing...' : 'Sync workspace'}</span>
              </button>
            </div>
          </>
        )}
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="search-wrap">
            <span className="search-icon">
              <Icon name="search" size={16} />
            </span>
            <input
              type="text"
              className="search-input"
              placeholder="Search tasks by title or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="icon-btn"
              title="Refresh data"
              onClick={() => loadDashboard(token)}
            >
              <Icon name="bell" size={17} />
            </button>

            <button
              type="button"
              className="user-pill"
              onClick={(e) => {
                e.stopPropagation();
                setShowUserMenu((prev) => !prev);
              }}
            >
              <span className="user-avatar">{getInitials(displayName)}</span>
              <span className="user-pill-name">{firstName}</span>
            </button>

            {showUserMenu && (
              <div
                className="dropdown-menu"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="dropdown-header">
                  <strong>{displayName}</strong>
                  <span>{user?.email || 'Authenticated user'}</span>
                </div>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    setActiveNav('settings');
                    setShowUserMenu(false);
                  }}
                >
                  <Icon name="settings" size={15} />
                  <span>Account & Health</span>
                </button>
                <button
                  type="button"
                  className="dropdown-item danger"
                  onClick={handleLogout}
                >
                  <Icon name="logout" size={15} />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </header>

        {toast && (
          <div className={`toast ${toast.type}`} role="status">
            <span>{toast.message}</span>
            <button
              type="button"
              className="toast-close"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        )}

        <section className="page-header">
          <div>
            <h1 className="page-title">
              {getGreeting()}, {firstName}!
            </h1>
            <p className="page-subtitle">
              {activeNav === 'overview' && "Here's what's happening with your tasks today."}
              {activeNav === 'tasks' && 'Browse, filter, and update statuses in one clean table.'}
              {activeNav === 'calendar' && 'Your tasks organized chronologically by date created.'}
              {activeNav === 'reports' && 'Live completion and priority distribution from MongoDB.'}
              {activeNav === 'settings' && 'Your account details and live backend health status.'}
            </p>
          </div>

          <div className="page-actions">
            <span className="date-text">{formatFullDate(new Date())}</span>
            <button
              type="button"
              className="primary-btn"
              onClick={() => openCreateModal('todo')}
            >
              <Icon name="plus" size={16} />
              <span>Create new task</span>
            </button>
          </div>
        </section>

        {activeNav === 'overview' && (
          <>
            <section className="bento-row">
              <div className="panel-card">
                <div className="panel-head">
                  <h2 className="panel-title">Project progress</h2>
                  <select
                    className="panel-select"
                    value={chartMode}
                    onChange={(e) => setChartMode(e.target.value)}
                    aria-label="Progress chart mode"
                  >
                    <option value="week">This week</option>
                    <option value="priority">By priority</option>
                  </select>
                </div>

                <div className="chart-body">
                  <div className="chart-yaxis">
                    <span>{maxBarValue}</span>
                    <span>{Math.round(maxBarValue * 0.75)}</span>
                    <span>{Math.round(maxBarValue * 0.5)}</span>
                    <span>{Math.round(maxBarValue * 0.25)}</span>
                    <span>0</span>
                  </div>

                  <div
                    className="chart-bars"
                    style={{
                      gridTemplateColumns: `repeat(${barChartData.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {barChartData.map((bar) => {
                      const trackPct = (bar.total / maxBarValue) * 100;
                      const donePct = bar.total > 0 ? (bar.done / bar.total) * 100 : 0;
                      const isHovered = hoveredBar === bar.label;

                      return (
                        <div
                          key={bar.label}
                          className="bar-col"
                          onMouseEnter={() => setHoveredBar(bar.label)}
                          onMouseLeave={() => setHoveredBar(null)}
                        >
                          {isHovered && (
                            <div className="bar-tooltip">
                              <div className="tooltip-line">
                                <span className="tooltip-key">
                                  <span
                                    className="tooltip-dot"
                                    style={{ background: '#bfdbfe' }}
                                  />
                                  Total
                                </span>
                                <strong>{bar.total}</strong>
                              </div>
                              <div className="tooltip-line">
                                <span className="tooltip-key">
                                  <span
                                    className="tooltip-dot"
                                    style={{ background: '#2563eb' }}
                                  />
                                  Done
                                </span>
                                <strong>{bar.done}</strong>
                              </div>
                            </div>
                          )}

                          <div
                            className={`bar-track ${bar.total === 0 ? 'empty' : ''}`}
                            style={{ height: `${Math.max(trackPct, 10)}%` }}
                          >
                            {bar.done > 0 && (
                              <div className="bar-fill" style={{ height: `${donePct}%` }} />
                            )}
                          </div>
                          <span className="bar-label">{bar.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="panel-card">
                <div className="panel-head">
                  <h2 className="panel-title">Activity summary</h2>
                  <select
                    className="panel-select"
                    value={heatmapWeeks}
                    onChange={(e) => setHeatmapWeeks(Number(e.target.value))}
                    aria-label="Heatmap range"
                  >
                    <option value={12}>Last 12 weeks</option>
                    <option value={4}>Last 4 weeks</option>
                  </select>
                </div>

                <div className="heatmap-wrap">
                  <div className="heatmap-days">
                    {DAY_LABELS.map((day) => (
                      <span key={day}>{day}</span>
                    ))}
                  </div>
                  <div className="heatmap-grid-outer">
                    <div
                      className="heatmap-cols"
                      style={{
                        gridTemplateColumns: `repeat(${heatmapColumns.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {heatmapColumns.map((col) => (
                        <div key={col.id} className="heatmap-col">
                          {col.cells.map((cell) => (
                            <button
                              key={cell.key}
                              type="button"
                              className={`heat-cell ${cell.level > 0 ? `lvl-${cell.level}` : ''}`}
                              aria-label={`${cell.label}: ${cell.count} tasks`}
                              onMouseEnter={() => setHoveredCell(cell)}
                              onMouseLeave={() => setHoveredCell(null)}
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                    <div className="heatmap-xaxis">
                      <span>{heatmapWeeks}w ago</span>
                      <span>This week</span>
                    </div>
                  </div>
                </div>

                <div className="heatmap-hint">
                  {hoveredCell
                    ? `${hoveredCell.label}: ${hoveredCell.count} task${hoveredCell.count === 1 ? '' : 's'}`
                    : 'Hover any square to inspect daily task activity.'}
                </div>
              </div>

              <div className="panel-card">
                <div className="panel-head">
                  <h2 className="panel-title">Task summary</h2>
                  <Icon name="more" size={16} />
                </div>

                <div className="kpi-grid">
                  <div className="kpi-tile">
                    <span className="kpi-icon blue">
                      <Icon name="layers" size={18} />
                    </span>
                    <div>
                      <div className="kpi-value">{summary.total}</div>
                      <div className="kpi-label">Total tasks</div>
                    </div>
                  </div>

                  <div className="kpi-tile">
                    <span className="kpi-icon green">
                      <Icon name="check" size={18} />
                    </span>
                    <div>
                      <div className="kpi-value">{summary.completed}</div>
                      <div className="kpi-label">Completed</div>
                    </div>
                  </div>

                  <div className="kpi-tile">
                    <span className="kpi-icon amber">
                      <Icon name="clock" size={18} />
                    </span>
                    <div>
                      <div className="kpi-value">{summary.inProgress}</div>
                      <div className="kpi-label">In progress</div>
                    </div>
                  </div>

                  <div className="kpi-tile">
                    <span className="kpi-icon red">
                      <Icon name="alert" size={18} />
                    </span>
                    <div>
                      <div className="kpi-value">{summary.highActive}</div>
                      <div className="kpi-label">High active</div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="kanban-grid">
              {STATUS_COLUMNS.map((col) => {
                const colTasks = groupedByColumn.get(col.id) || [];
                return (
                  <div key={col.id} className="kanban-col">
                    <div className="kanban-col-head">
                      <div className="kanban-col-title-wrap">
                        <h3 className="kanban-col-title">{col.label}</h3>
                        <span className="kanban-col-count">{colTasks.length}</span>
                      </div>
                      <button
                        type="button"
                        className="col-add-btn"
                        aria-label={`Add task to ${col.label}`}
                        onClick={() => openCreateModal(col.id)}
                      >
                        <Icon name="plus" size={16} />
                      </button>
                    </div>

                    {colTasks.length === 0 ? (
                      <div className="empty-col">No tasks in {col.label.toLowerCase()}</div>
                    ) : (
                      colTasks.map((task) => {
                        const pr = normalizePriority(task.priority);
                        const isBusy = busyTaskId === task._id;
                        return (
                          <article
                            key={task._id}
                            className="task-card"
                            style={{ opacity: isBusy ? 0.6 : 1 }}
                          >
                            <div className="task-card-top">
                              <span className={`priority-pill ${pr}`}>{pr}</span>
                              <button
                                type="button"
                                className="menu-trigger"
                                aria-label="Task actions"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuId(openMenuId === task._id ? null : task._id);
                                }}
                              >
                                <Icon name="more" size={16} />
                              </button>
                            </div>

                            {openMenuId === task._id && (
                              <div
                                className="task-menu"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {STATUS_COLUMNS.filter((c) => c.id !== col.id).map((target) => (
                                  <button
                                    key={target.id}
                                    type="button"
                                    className="dropdown-item"
                                    onClick={() => handleStatusChange(task._id, target.id)}
                                  >
                                    Move to {target.label}
                                  </button>
                                ))}
                                <button
                                  type="button"
                                  className="dropdown-item danger"
                                  onClick={() => handleDeleteTask(task._id)}
                                >
                                  <Icon name="trash" size={14} />
                                  <span>Delete task</span>
                                </button>
                              </div>
                            )}

                            <h4 className="task-title">{task.title}</h4>
                            <p className="task-desc">
                              {task.description || 'No description provided.'}
                            </p>

                            <div className="task-card-foot">
                              <span className="task-owner-chip" title={displayName}>
                                {getInitials(displayName)}
                              </span>
                              <span className="task-date">
                                <Icon name="calendar" size={13} />
                                <span>{formatShortDate(task.createdAt)}</span>
                              </span>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                );
              })}
            </section>
          </>
        )}

        {activeNav === 'tasks' && (
          <section className="panel-card">
            <div className="panel-head">
              <h2 className="panel-title">All tasks ({filteredTasks.length})</h2>
            </div>
            <div className="table-wrap">
              <table className="tasks-table">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filteredTasks.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No matching tasks found.
                      </td>
                    </tr>
                  ) : (
                    filteredTasks.map((task) => {
                      const pr = normalizePriority(task.priority);
                      const colId = normalizeStatus(task.status);
                      return (
                        <tr key={task._id}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{task.title}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {task.description || 'No description'}
                            </div>
                          </td>
                          <td>
                            <span className={`priority-pill ${pr}`}>{pr}</span>
                          </td>
                          <td>
                            <select
                              className="inline-select"
                              value={colId}
                              onChange={(e) => handleStatusChange(task._id, e.target.value)}
                            >
                              {STATUS_COLUMNS.map((col) => (
                                <option key={col.id} value={col.id}>
                                  {col.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td style={{ color: 'var(--text-muted)' }}>
                            {formatShortDate(task.createdAt)}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="icon-btn"
                              aria-label="Delete task"
                              onClick={() => handleDeleteTask(task._id)}
                            >
                              <Icon name="trash" size={15} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeNav === 'calendar' && (
          <section className="panel-card">
            {groupedByDate.length === 0 ? (
              <div className="empty-col">Create tasks to see them grouped by date.</div>
            ) : (
              groupedByDate.map((group) => (
                <div key={group.key} className="calendar-group">
                  <h3 className="calendar-group-date">{group.label}</h3>
                  <div className="calendar-items">
                    {group.items.map((task) => {
                      const pr = normalizePriority(task.priority);
                      return (
                        <article key={task._id} className="task-card">
                          <div className="task-card-top">
                            <span className={`priority-pill ${pr}`}>{pr}</span>
                            <span className="task-date">{normalizeStatus(task.status)}</span>
                          </div>
                          <h4 className="task-title">{task.title}</h4>
                          <p className="task-desc">
                            {task.description || 'No description provided.'}
                          </p>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {activeNav === 'reports' && (
          <section className="two-col-grid">
            <div className="panel-card">
              <div className="panel-head">
                <h2 className="panel-title">Completion rate</h2>
              </div>
              {[
                {
                  label: 'Completed',
                  value: summary.completed,
                  cls: 'done',
                },
                {
                  label: 'In progress',
                  value: summary.inProgress,
                  cls: 'medium',
                },
                {
                  label: 'To-do & Review',
                  value: summary.todo + summary.review,
                  cls: 'low',
                },
              ].map((row) => {
                const pct = summary.total ? Math.round((row.value / summary.total) * 100) : 0;
                return (
                  <div key={row.label} className="progress-row">
                    <div className="progress-row-head">
                      <span>{row.label}</span>
                      <span>
                        {row.value} ({pct}%)
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className={`progress-fill ${row.cls}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="panel-card">
              <div className="panel-head">
                <h2 className="panel-title">Priority breakdown</h2>
              </div>
              {[
                { label: 'High priority', value: summary.highCount, cls: 'high' },
                { label: 'Medium priority', value: summary.mediumCount, cls: 'medium' },
                { label: 'Low priority', value: summary.lowCount, cls: 'low' },
              ].map((row) => {
                const pct = summary.total ? Math.round((row.value / summary.total) * 100) : 0;
                return (
                  <div key={row.label} className="progress-row">
                    <div className="progress-row-head">
                      <span>{row.label}</span>
                      <span>
                        {row.value} ({pct}%)
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className={`progress-fill ${row.cls}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {activeNav === 'settings' && (
          <section className="two-col-grid">
            <div className="panel-card">
              <div className="panel-head">
                <h2 className="panel-title">Account profile</h2>
              </div>
              <div className="detail-row">
                <span style={{ color: 'var(--text-muted)' }}>Name</span>
                <strong>{displayName}</strong>
              </div>
              <div className="detail-row">
                <span style={{ color: 'var(--text-muted)' }}>Email</span>
                <strong>{user?.email || '—'}</strong>
              </div>
              <div className="detail-row">
                <span style={{ color: 'var(--text-muted)' }}>Session</span>
                <button type="button" className="secondary-btn" onClick={handleLogout}>
                  Sign out
                </button>
              </div>
            </div>

            <div className="panel-card">
              <div className="panel-head">
                <h2 className="panel-title">System diagnostics</h2>
              </div>
              <div className="detail-row">
                <span style={{ color: 'var(--text-muted)' }}>API server</span>
                <span className={`status-badge ${health?.status === 'ok' ? 'ok' : 'down'}`}>
                  {health?.status || 'unknown'}
                </span>
              </div>
              <div className="detail-row">
                <span style={{ color: 'var(--text-muted)' }}>MongoDB</span>
                <span
                  className={`status-badge ${
                    health?.database === 'connected' ? 'ok' : 'down'
                  }`}
                >
                  {health?.database || 'unknown'}
                </span>
              </div>
              <div className="detail-row">
                <span style={{ color: 'var(--text-muted)' }}>API base URL</span>
                <strong>{API_BASE}</strong>
              </div>
            </div>
          </section>
        )}
      </main>

      {modalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2 className="modal-title">Create new task</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
              >
                <Icon name="close" size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateTask}>
              <div className="field">
                <label htmlFor="task-title">Title</label>
                <input
                  id="task-title"
                  type="text"
                  placeholder="Ship new dashboard UI"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="task-desc">Description</label>
                <textarea
                  id="task-desc"
                  rows={3}
                  placeholder="Short note about what needs to get done..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="task-priority">Priority</label>
                  <select
                    id="task-priority"
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value)}
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="task-column">Column</label>
                  <select
                    id="task-column"
                    value={modalTargetColumn}
                    onChange={(e) => setModalTargetColumn(e.target.value)}
                  >
                    {STATUS_COLUMNS.map((col) => (
                      <option key={col.id} value={col.id}>
                        {col.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="modal-foot">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-btn" disabled={creating}>
                  {creating ? 'Creating...' : 'Create task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}