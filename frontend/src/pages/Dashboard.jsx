// frontend/src/pages/Dashboard.jsx
import { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import api from '../services/api';

const emptyForm = { title: '', description: '', priority: 'medium', dueDate: '' };

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ type: '', text: '' });

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tasks');
      setTasks(data);
    } catch {
      setNotice({ type: 'error', text: 'Failed to load tasks' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTasks(); }, []);

  const saveTask = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/tasks/${editingId}`, form);
        setNotice({ type: 'success', text: 'Task updated' });
      } else {
        await api.post('/tasks', form);
        setNotice({ type: 'success', text: 'Task created' });
      }
      setForm(emptyForm);
      setEditingId(null);
      fetchTasks();
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Save failed' });
    }
  };

  const toggleStatus = async (task) => {
    const next = task.status === 'completed' ? 'pending' : 'completed';
    await api.patch(`/tasks/${task._id}/status`, { status: next });
    fetchTasks();
  };

  const removeTask = async (id) => {
    await api.delete(`/tasks/${id}`);
    setNotice({ type: 'success', text: 'Task deleted' });
    fetchTasks();
  };

  const startEdit = (task) => {
    setEditingId(task._id);
    setForm({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : ''
    });
  };

  const filtered = tasks.filter((t) => {
    const matchStatus = filter === 'all' || t.status === filter;
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const completedCount = tasks.filter((t) => t.status === 'completed').length;

  return (
    <div className="layout">
      <Sidebar />
      <main className="main">
        <h1>Task Dashboard</h1>
        {notice.text && <div className={`alert ${notice.type}`}>{notice.text}</div>}

        <div className="stats-grid">
          <div className="stat-card"><span>Total</span><strong>{tasks.length}</strong></div>
          <div className="stat-card"><span>Completed</span><strong>{completedCount}</strong></div>
          <div className="stat-card"><span>Pending</span><strong>{tasks.length - completedCount}</strong></div>
        </div>

        <form className="card task-form" onSubmit={saveTask}>
          <h3>{editingId ? 'Edit Task' : 'Create Task'}</h3>
          <div className="form-row">
            <input required placeholder="Task title" value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <input type="date" value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </div>
          <textarea placeholder="Description" value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="form-actions">
            <button className="btn-primary">{editingId ? 'Update Task' : 'Add Task'}</button>
            {editingId && (
              <button type="button" className="btn-secondary" onClick={() => { setEditingId(null); setForm(emptyForm); }}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="toolbar">
          <input placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="filter-group">
            {['all', 'pending', 'completed'].map((s) => (
              <button key={s} className={filter === s ? 'btn-primary' : 'btn-secondary'} onClick={() => setFilter(s)}>
                {s.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {loading ? <p>Loading tasks...</p> : (
          <div className="task-list">
            {filtered.map((task) => (
              <div key={task._id} className={`card task-item ${task.status}`}>
                <div>
                  <h4>{task.title} <span className={`badge ${task.priority}`}>{task.priority}</span></h4>
                  <p className="muted">{task.description}</p>
                </div>
                <div className="task-actions">
                  <button className="btn-secondary" onClick={() => toggleStatus(task)}>
                    {task.status === 'completed' ? 'Mark Pending' : 'Complete'}
                  </button>
                  <button className="btn-secondary" onClick={() => startEdit(task)}>Edit</button>
                  <button className="btn-danger" onClick={() => removeTask(task._id)}>Delete</button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && <p className="muted">No tasks match your filter.</p>}
          </div>
        )}
      </main>
    </div>
  );
}