import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-semibold transition-colors ${isActive ? 'bg-ink text-white' : 'text-ink-soft hover:bg-white'}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link to="/" className="font-display text-2xl font-extrabold tracking-tight text-ink">
          Stubbed
        </Link>
        {user && (
          <nav className="flex flex-wrap items-center gap-1" aria-label="Main">
            <NavLink to="/" end className={linkClass}>Events</NavLink>
            <NavLink to="/bookings" className={linkClass}>My bookings</NavLink>
            {user.role === 'admin' && <NavLink to="/admin" className={linkClass}>Manage events</NavLink>}
            <span className="mx-2 hidden text-sm text-ink-soft sm:inline">{user.name}</span>
            <button
              className="btn-ghost !py-1.5"
              onClick={() => {
                logout();
                navigate('/login');
              }}
            >
              Log out
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
