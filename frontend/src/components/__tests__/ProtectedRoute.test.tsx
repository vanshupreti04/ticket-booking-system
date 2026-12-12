import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import * as authModule from '../../context/AuthContext';
import ProtectedRoute from '../ProtectedRoute';

const renderAt = (user: { role: 'user' | 'admin' } | null, adminOnly = false) => {
  vi.spyOn(authModule, 'useAuth').mockReturnValue({ user, loading: false } as never);
  render(
    <MemoryRouter initialEntries={['/secret']}>
      <Routes>
        <Route path="/login" element={<p>login page</p>} />
        <Route path="/" element={<p>home page</p>} />
        <Route path="/secret" element={<ProtectedRoute adminOnly={adminOnly}><p>secret content</p></ProtectedRoute>} />
      </Routes>
    </MemoryRouter>,
  );
};

afterEach(() => vi.restoreAllMocks());

describe('ProtectedRoute', () => {
  it('sends anonymous visitors to login', () => {
    renderAt(null);
    expect(screen.getByText('login page')).toBeInTheDocument();
  });
  it('renders children for a signed-in user', () => {
    renderAt({ role: 'user' });
    expect(screen.getByText('secret content')).toBeInTheDocument();
  });
  it('keeps non-admins out of admin pages', () => {
    renderAt({ role: 'user' }, true);
    expect(screen.getByText('home page')).toBeInTheDocument();
  });
  it('lets admins into admin pages', () => {
    renderAt({ role: 'admin' }, true);
    expect(screen.getByText('secret content')).toBeInTheDocument();
  });
});
