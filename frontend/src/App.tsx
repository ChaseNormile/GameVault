import { Bookmark, Compass, Gamepad2, LayoutDashboard, LibraryBig, LogIn, LogOut, Settings, TrendingUp } from 'lucide-react';
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { api, ApiError, errorMessage, write } from './api';
import { Editor, type EditorMode } from './Editor';
import { AuthForm } from './pages/Auth';
import { Discover, GameDetail } from './pages/Discover';
import { Collection, CopyDetail, Wishlist } from './pages/Library';
import type { Profile } from './types';
import { Failure, Heading, Skeleton } from './ui';

const Dashboard = lazy(() => import('./pages/Dashboard').then((module) => ({ default: module.Dashboard })));

const links = [
  { to: '/', text: 'Dashboard', icon: LayoutDashboard }, { to: '/collection', text: 'My Collection', icon: LibraryBig },
  { to: '/discover', text: 'Discover Games', icon: Compass }, { to: '/wishlist', text: 'Wishlist', icon: Bookmark },
  { to: '/analytics', text: 'Analytics', icon: TrendingUp }, { to: '/settings', text: 'Settings', icon: Settings },
];

function Workspace() {
  const [profile, setProfile] = useState<Profile | null>();
  const [sessionError, setSessionError] = useState('');
  const [sessionRetry, setSessionRetry] = useState(0);
  const [editor, setEditor] = useState<EditorMode>();
  const [revision, setRevision] = useState(0);
  const [toast, setToast] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname + location.search;

  useEffect(() => {
    const controller = new AbortController();
    api<Profile>('/auth/me', { signal: controller.signal })
      .then((user) => { if (!controller.signal.aborted) { setProfile(user); setSessionError(''); } })
      .catch((failure: unknown) => {
        if (controller.signal.aborted) return;
        if (failure instanceof ApiError && failure.status === 401) { setProfile(null); setSessionError(''); }
        else setSessionError(errorMessage(failure));
      });
    function expire() { setProfile(null); setEditor(undefined); }
    window.addEventListener('vault-session-expired', expire);
    return () => { controller.abort(); window.removeEventListener('vault-session-expired', expire); };
  }, [sessionRetry]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function refresh(message: string) {
    setRevision((value) => value + 1);
    if (message) setToast(message);
  }

  function authenticate(user: Profile) {
    setProfile(user);
    setToast('');
  }

  function open(mode: EditorMode) {
    setEditor(mode);
    if (!profile) navigate('/login', { state: { from: currentPath } });
  }

  async function logout() {
    setSigningOut(true);
    try {
      await write('/auth/logout', 'POST');
      setProfile(null);
      setEditor(undefined);
      setToast('Signed out.');
      navigate('/login', { replace: true });
    } catch (failure) {
      setToast(errorMessage(failure));
    } finally {
      setSigningOut(false);
    }
  }

  function protect(content: ReactNode) {
    if (profile) return content;
    if (sessionError) return <Failure message={sessionError} retry={() => setSessionRetry((value) => value + 1)} />;
    if (profile === undefined) return <Skeleton />;
    return <Navigate to="/login" state={{ from: currentPath }} replace />;
  }

  const authPage = ['/login', '/register'].includes(location.pathname);
  const libraryProps = { revision, open, refresh };

  return <div className={authPage ? 'shell auth-shell' : 'shell'}>
    <a className="skip-link" href="#main">Skip to content</a>
    <aside className="sidebar">
      <Link to={profile ? '/' : '/discover'} className="brand"><span className="brand-icon"><Gamepad2 size={22} /></span><span>Game<span>Vault</span></span></Link>
      <nav className="main-nav" aria-label="Main navigation">
        {links.map(({ to, text, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'}>
          <Icon size={19} aria-hidden="true" /><span>{text}</span>
        </NavLink>)}
      </nav>
      <div className="account-nav">
        {profile ? <><span className="avatar" aria-hidden="true">{profile.email.charAt(0).toUpperCase()}</span><span className="ellipsis" title={profile.email}>{profile.email}</span>
          <button className="icon-button" aria-label="Sign out" disabled={signingOut} onClick={() => void logout()}><LogOut size={18} /></button></>
          : <Link to="/login" state={{ from: currentPath }}><LogIn size={18} /> Sign in</Link>}
      </div>
    </aside>
    <main id="main" className="workspace" tabIndex={-1}>
      <Suspense fallback={<Skeleton />}><Routes>
        <Route path="/" element={protect(<Dashboard revision={revision} refresh={() => refresh('')} add={() => open({ kind: 'copy' })} />)} />
        <Route path="/collection" element={protect(<Collection {...libraryProps} />)} />
        <Route path="/collection/:id" element={protect(<CopyDetail {...libraryProps} />)} />
        <Route path="/discover" element={<Discover open={open} />} />
        <Route path="/discover/:id" element={<GameDetail open={open} />} />
        <Route path="/wishlist" element={protect(<Wishlist {...libraryProps} />)} />
        <Route path="/analytics" element={protect(<Dashboard analytics revision={revision} refresh={() => refresh('')} add={() => open({ kind: 'copy' })} />)} />
        <Route path="/settings" element={protect(<><Heading title="Settings" description="Manage your GameVault session." />
          <section className="panel settings"><h2>Account</h2><p>{profile?.email}</p><button className="secondary" disabled={signingOut} onClick={() => void logout()}><LogOut size={17} /> Sign out</button></section></>)} />
        <Route path="/login" element={<AuthForm key="login" register={false} authenticate={authenticate} />} />
        <Route path="/register" element={<AuthForm key="register" register authenticate={authenticate} />} />
        <Route path="*" element={<Heading title="Page not found" description="This page does not exist." actions={<Link className="primary" to="/">Go to dashboard</Link>} />} />
      </Routes></Suspense>
    </main>
    {editor && profile && !authPage && <Editor mode={editor} close={() => setEditor(undefined)}
      saved={(message) => { setEditor(undefined); refresh(message); }} />}
    {toast && <div className="toast" role="status">{toast}</div>}
  </div>;
}

export default function App() {
  return <BrowserRouter><Workspace /></BrowserRouter>;
}
