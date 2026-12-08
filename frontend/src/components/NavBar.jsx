import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <NavLink to={isAuthenticated ? '/my-parcels' : '/login'} className="navbar-brand">
        <span>📦</span> SwiftParcel
      </NavLink>

      <div className="navbar-links">
        {isAuthenticated ? (
          <>
            <NavLink to="/book" className="nav-link">
              Book Parcel
            </NavLink>
            <NavLink to="/my-parcels" className="nav-link">
              My Parcels
            </NavLink>
            {user?.role === 'agent' && (
              <NavLink to="/agent" className="nav-link">
                Agent Panel
              </NavLink>
            )}
            <span className="user-badge">
              {user?.name} ({user?.role})
            </span>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <NavLink to="/login" className="nav-link">
            Login / Register
          </NavLink>
        )}
      </div>
    </nav>
  );
}
