import { ArrowLeft, ArrowRight, Grid2X2, List, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { errorMessage, useDebounced, useRequest, write } from '../api';
import type { EditorMode } from '../Editor';
import { completions, type Copy, type Entry, type PageResult, type Price, type Wish } from '../types';
import { Cover, Empty, Failure, Heading, label, Modal, money, Pager, shortDate, Skeleton } from '../ui';

type LibraryProps = { open: (mode: EditorMode) => void; revision: number; refresh: (message: string) => void };

function EntryIdentity({ entry, href }: { entry: Entry; href?: string }) {
  return <div className="entry-identity"><Cover url={entry.coverUrl} name={entry.title} /><div>
    {href ? <Link className="game-title" to={href}>{entry.title}</Link> : <h3>{entry.title}</h3>}
    <p>{entry.platform} · {entry.edition}</p>
  </div></div>;
}

function PriceLabel({ copy }: { copy: Copy }) {
  return <span className="price-label">{money(copy.marketValue)}{copy.priceSource === 'DEMO' && <small>Demo only</small>}</span>;
}

function RemoveDialog({ entry, path, close, removed }: { entry: Entry; path: string; close: () => void; removed: () => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function remove() {
    setPending(true);
    setError('');
    try {
      await write(path, 'DELETE');
      removed();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setPending(false);
    }
  }
  return <Modal title="Remove this entry?" close={close} locked={pending}>
    <p><strong>{entry.title}</strong> · {entry.platform} · {entry.edition}</p>
    {error && <Failure message={error} />}
    <div className="dialog-actions"><button className="secondary" disabled={pending} onClick={close}>Cancel</button>
      <button className="danger" disabled={pending} onClick={() => void remove()}>{pending ? 'Removing…' : 'Remove entry'}</button></div>
  </Modal>;
}

export function Collection({ open, revision, refresh }: LibraryProps) {
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState('');
  const [completion, setCompletion] = useState('');
  const [sort, setSort] = useState('newest');
  const [grid, setGrid] = useState(true);
  const [page, setPage] = useState(0);
  const [remove, setRemove] = useState<Copy>();
  const term = useDebounced(query.trim());
  const filters = new URLSearchParams({ q: term, platform, sort, page: String(page) });
  if (completion) filters.set('completion', completion);
  const copies = useRequest<PageResult<Copy>>(`/collection?${filters}`, revision);
  const platforms = useRequest<string[]>('/collection/platforms', revision);
  const changeFilter = (callback: (value: string) => void, value: string) => { callback(value); setPage(0); };

  function editActions(copy: Copy) {
    return <div className="actions compact">
      <button className="secondary icon-button" aria-label={`Edit ${copy.entry.title}`} onClick={() => open({ kind: 'copy', copy })}><Pencil size={16} /></button>
      <button className="secondary icon-button" aria-label={`Remove ${copy.entry.title}`} onClick={() => setRemove(copy)}><Trash2 size={16} /></button>
    </div>;
  }

  return <>
    <Heading title="My collection" description="Manage your physical and digital copies, one edition at a time."
      actions={<button className="primary" onClick={() => open({ kind: 'copy' })}><Plus size={17} /> Add a copy</button>} />
    <div className="collection-toolbar panel">
      <label className="inline-search"><Search size={17} /><input type="search" aria-label="Search collection" placeholder="Search your collection…" value={query} maxLength={255}
        onChange={(event) => changeFilter(setQuery, event.target.value)} /></label>
      <select aria-label="Platform" value={platform} onChange={(event) => changeFilter(setPlatform, event.target.value)}>
        <option value="">All platforms</option>{(platforms.data ?? []).map((name) => <option key={name}>{name}</option>)}
      </select>
      <select aria-label="Completion status" value={completion} onChange={(event) => changeFilter(setCompletion, event.target.value)}>
        <option value="">All statuses</option>{completions.map((status) => <option key={status} value={status}>{label(status)}</option>)}
      </select>
      <select aria-label="Sort collection" value={sort} onChange={(event) => changeFilter(setSort, event.target.value)}>
        <option value="newest">Recently added</option><option value="oldest">Oldest first</option><option value="title">Title A–Z</option>
        <option value="platform">Platform A–Z</option><option value="value">Highest estimate</option>
      </select>
      <div className="view-toggle" role="group" aria-label="Collection view">
        <button className="icon-button" aria-label="Grid view" aria-pressed={grid} onClick={() => setGrid(true)}><Grid2X2 size={17} /></button>
        <button className="icon-button" aria-label="Table view" aria-pressed={!grid} onClick={() => setGrid(false)}><List size={18} /></button>
      </div>
    </div>
    {copies.pending && <Skeleton count={4} />}
    {copies.error && <Failure message={copies.error} retry={() => refresh('')} />}
    {copies.data && <>
      <p className="result-count">{copies.data.total} {copies.data.total === 1 ? 'copy' : 'copies'}</p>
      {copies.data.items.length === 0 && <Empty title={term || platform || completion ? 'No matching copies' : 'Your collection is empty'}
        action={<Link className="secondary" to="/discover">Discover games <ArrowRight size={16} /></Link>}>
        {term || platform || completion ? 'Try another search or clear the filters.' : 'Search the catalog or add a copy manually.'}
      </Empty>}
      {grid ? <div className="library-grid">{copies.data.items.map((copy) => <article className="panel library-card" key={copy.entry.id}>
        <EntryIdentity entry={copy.entry} href={`/collection/${copy.entry.id}`} />
        <div className="library-meta"><span className="tag">{label(copy.completion)}</span><PriceLabel copy={copy} /></div>
        {editActions(copy)}
      </article>)}</div> : copies.data.items.length > 0 && <div className="table-scroll panel"><table>
        <thead><tr><th scope="col">Game</th><th scope="col">Format</th><th scope="col">Status</th><th scope="col">Estimate</th><th scope="col">Actions</th></tr></thead>
        <tbody>{copies.data.items.map((copy) => <tr key={copy.entry.id}><td><EntryIdentity entry={copy.entry} href={`/collection/${copy.entry.id}`} /></td>
          <td>{label(copy.format)}</td><td>{label(copy.completion)}</td><td><PriceLabel copy={copy} /></td><td>{editActions(copy)}</td></tr>)}</tbody>
      </table></div>}
      <Pager page={page} next={page + 1 < copies.data.pages} change={setPage} />
    </>}
    {remove && <RemoveDialog entry={remove.entry} path={`/collection/${remove.entry.id}`} close={() => setRemove(undefined)}
      removed={() => { setRemove(undefined); setPage(0); refresh('Removed from your collection.'); }} />}
  </>;
}

export function Wishlist({ open, revision, refresh }: LibraryProps) {
  const [page, setPage] = useState(0);
  const [remove, setRemove] = useState<Wish>();
  const wishes = useRequest<PageResult<Wish>>(`/wishlist?page=${page}`, revision);
  return <>
    <Heading title="Wishlist" description="Keep track of editions you want and the prices you’re willing to pay."
      actions={<button className="primary" onClick={() => open({ kind: 'wish' })}><Plus size={17} /> Add a wishlist entry</button>} />
    {wishes.pending && <Skeleton />}
    {wishes.error && <Failure message={wishes.error} retry={() => refresh('')} />}
    {wishes.data && wishes.data.items.length === 0 && <Empty title="Your wishlist is empty"
      action={<Link to="/discover" className="secondary">Discover games <ArrowRight size={16} /></Link>}>
      Find a game you’re looking for and save the platform, edition, and target price.
    </Empty>}
    <div className="library-grid">{wishes.data?.items.map((wish) => <article className="panel library-card" key={wish.entry.id}>
      <EntryIdentity entry={wish.entry} />
      <div className="library-meta"><span className={`tag priority-${wish.priority.toLowerCase()}`}>{label(wish.priority)} priority</span>
        <span className="price-label">{money(wish.targetPrice)}<small>Target</small></span></div>
      {wish.entry.notes && <p className="notes">{wish.entry.notes}</p>}
      <div className="actions compact">
        <button className="primary" onClick={() => open({ kind: 'copy', wish })}>Move to collection <ArrowRight size={15} /></button>
        <button className="secondary icon-button" aria-label={`Edit ${wish.entry.title}`} onClick={() => open({ kind: 'wish', wish })}><Pencil size={16} /></button>
        <button className="secondary icon-button" aria-label={`Remove ${wish.entry.title}`} onClick={() => setRemove(wish)}><Trash2 size={16} /></button>
      </div>
    </article>)}</div>
    {wishes.data && <Pager page={page} next={page + 1 < wishes.data.pages} change={setPage} />}
    {remove && <RemoveDialog entry={remove.entry} path={`/wishlist/${remove.entry.id}`} close={() => setRemove(undefined)}
      removed={() => { setRemove(undefined); setPage(0); refresh('Removed from your wishlist.'); }} />}
  </>;
}

export function CopyDetail({ open, revision, refresh }: LibraryProps) {
  const { id } = useParams();
  const path = `/collection/${id}`;
  const state = useRequest<Copy>(path, revision);
  const history = useRequest<Price[]>(`${path}/prices`, revision);
  const providers = useRequest<Record<string, string>>('/pricing/providers', revision);
  const [provider, setProvider] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [confirmQuote, setConfirmQuote] = useState(false);
  const copy = state.data;
  async function estimate() {
    setPending(true);
    setError('');
    try {
      await write(`${path}/prices`, 'POST', { provider });
      setConfirmQuote(false);
      refresh(provider === 'DEMO' ? 'Demonstration estimate saved.' : 'Provider estimate saved.');
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setPending(false);
    }
  }
  const fields = copy && [
    ['Platform', copy.entry.platform], ['Edition', copy.entry.edition], ['Format', label(copy.format)],
    ['Condition', label(copy.condition)], ['Completeness', label(copy.completeness)], ['Status', label(copy.completion)],
    ['Purchase price', money(copy.purchasePrice)], ['Purchase date', copy.purchaseDate ?? '—'],
    ['Estimate', money(copy.marketValue)], ['Estimate source', copy.priceSource === 'DEMO' ? 'Demonstration only' : copy.priceSource === 'MANUAL' ? 'Manual estimate' : copy.priceSource ?? '—'],
    ['Rating', copy.rating === null ? '—' : `${copy.rating}/10`], ['Added', shortDate(copy.entry.createdAt)],
  ];
  return <>
    <Link className="back-link" to="/collection"><ArrowLeft size={16} /> My collection</Link>
    {state.pending && <Skeleton />}
    {state.error && <Failure message={state.error} retry={() => refresh('')} />}
    {copy && <>
      <article className="game-detail panel"><Cover url={copy.entry.coverUrl} name={copy.entry.title} /><div>
        <Heading title={copy.entry.title} description={`${copy.entry.platform} · ${copy.entry.edition}`}
          actions={<button className="secondary" onClick={() => open({ kind: 'copy', copy })}><Pencil size={16} /> Edit copy</button>} />
        <dl className="detail-fields">{fields?.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
        {copy.entry.notes && <p className="notes">{copy.entry.notes}</p>}
      </div></article>
      <section className="panel history-panel">
        <div className="section-heading"><div><h2>Price history</h2><p>Recorded changes to this copy’s estimated value.</p></div>
          {providers.data && <div className="actions">
            <select aria-label="Pricing provider" value={provider} onChange={(event) => setProvider(event.target.value)}>
              <option value="">Select a provider</option>{Object.entries(providers.data).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
            </select>
            <button className="secondary" disabled={!provider} onClick={() => { setError(''); setConfirmQuote(true); }}>Get estimate</button>
          </div>}
        </div>
        {history.pending && <Skeleton count={1} />}
        {history.error && <Failure message={history.error} retry={() => refresh('')} />}
        {providers.error && <Failure message={providers.error} retry={() => refresh('')} />}
        {history.data?.length === 0 && <p className="muted">No estimates have been recorded.</p>}
        {!!history.data?.length && <div className="table-scroll"><table><thead><tr><th scope="col">Recorded</th><th scope="col">Estimate</th><th scope="col">Source</th></tr></thead>
          <tbody>{[...history.data].reverse().map((point, index) => <tr key={`${point.recordedAt}-${index}`}>
            <td><time dateTime={point.recordedAt}>{shortDate(point.recordedAt)}</time></td><td>{money(point.marketValue)}</td>
            <td>{point.priceSource === 'DEMO' ? 'Demonstration only' : point.priceSource ?? 'Estimate cleared'}</td></tr>)}</tbody></table></div>}
      </section>
    </>}
    {confirmQuote && <Modal title="Replace current estimate?" close={() => setConfirmQuote(false)} locked={pending}>
      <p>{provider === 'DEMO' ? 'This generates a simulated price and excludes this copy from portfolio value until a manual or authorized estimate is saved.' : 'The provider’s estimate will become the current value for this copy.'}</p>
      {error && <Failure message={error} />}
      <div className="dialog-actions"><button className="secondary" disabled={pending} onClick={() => setConfirmQuote(false)}>Cancel</button>
        <button className="primary" disabled={pending} onClick={() => void estimate()}>{pending ? 'Estimating…' : 'Save estimate'}</button></div>
    </Modal>}
  </>;
}
