// frontend/src/pages/Profile.jsx
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user } = useAuth();
  return (
    <div className="layout">
      <Sidebar />
      <main className="main">
        <h1>Account Profile</h1>
        <div className="card">
          <p><strong>Name:</strong> {user?.name}</p>
          <p><strong>Email:</strong> {user?.email}</p>
          <p><strong>Member Since:</strong> {new Date(user?.createdAt).toLocaleDateString()}</p>
        </div>
      </main>
    </div>
  );
}