import { ChevronLeft, ChevronRight, Gamepad2, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const money = (amount: number | null) => amount === null ? '—' : usd.format(amount);
export const label = (value: string) => value.charAt(0) + value.slice(1).toLowerCase().replaceAll('_', ' ');
export const shortDate = (value: string) => new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(value));
export const gameDate = (seconds: number | null) => seconds
  ? new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(seconds * 1000)
  : 'Release date unavailable';

export function Cover({ url, name, className = '' }: { url: string | null; name: string; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const artwork = url?.startsWith('https://images.igdb.com/') ? url.replace('/t_thumb/', '/t_cover_big/') : null;
  return artwork && artwork !== failed
    ? <img className={`cover ${className}`} src={artwork} alt="" loading="lazy" onError={() => setFailed(artwork)} />
    : <div className={`cover cover-placeholder ${className}`} aria-hidden="true"><Gamepad2 /><span>{name.slice(0, 1)}</span></div>;
}

export function Heading({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return <header className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{actions && <div className="actions">{actions}</div>}</header>;
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="empty"><div className="empty-icon"><Gamepad2 size={22} /></div><h3>{title}</h3><p>{children}</p>{action}</div>;
}

export function Failure({ message, retry }: { message: string; retry?: () => void }) {
  return <div role="alert" className="failure"><span>{message}</span>{retry && <button className="secondary" onClick={retry}>Retry</button>}</div>;
}

export function Skeleton({ count = 3 }: { count?: number }) {
  return <div className="skeletons" role="status" aria-label="Loading">{Array.from({ length: count }, (_, i) => <div className="skeleton" key={i} />)}</div>;
}

export function Pager({ page, next, change }: { page: number; next: boolean; change: (page: number) => void }) {
  if (page === 0 && !next) return null;
  return <nav className="pager" aria-label="Pagination">
    <button className="secondary icon-button" aria-label="Previous page" disabled={page === 0} onClick={() => change(page - 1)}><ChevronLeft size={18} /></button>
    <span>Page {page + 1}</span>
    <button className="secondary icon-button" aria-label="Next page" disabled={!next} onClick={() => change(page + 1)}><ChevronRight size={18} /></button>
  </nav>;
}

export function Modal({ title, children, close, locked = false }: { title: string; children: ReactNode; close: () => void; locked?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={(event) => { event.preventDefault(); if (!locked) close(); }}>
    <div className="dialog-header"><h2 id="dialog-title">{title}</h2>
      <button type="button" className="secondary icon-button" aria-label="Close dialog" disabled={locked} onClick={close}><X size={18} /></button>
    </div>
    {children}
  </dialog>;
}
