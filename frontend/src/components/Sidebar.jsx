// frontend/src/components/Sidebar.jsx
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  return (
    <aside className="sidebar">
      <div className="brand">TaskFlow</div>
      <nav>
        <Link className={pathname === '/' ? 'active' : ''} to="/">Dashboard</Link>
        <Link className={pathname === '/profile' ? 'active' : ''} to="/profile">Profile</Link>
      </nav>
      <div className="sidebar-footer">
        <div className="user-pill">{user?.name}</div>
        <button className="btn-secondary" onClick={logout}>Log Out</button>
      </div>
    </aside>
  );
}