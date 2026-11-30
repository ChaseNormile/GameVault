import { ArrowLeft, ArrowUpRight, Bookmark, Plus, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { useDebounced, useRequest } from '../api';
import type { EditorMode } from '../Editor';
import type { Game } from '../types';
import { Cover, Empty, Failure, gameDate, Heading, Pager, Skeleton } from '../ui';

type OpenEditor = (mode: EditorMode) => void;

function GameActions({ game, open }: { game: Game; open: OpenEditor }) {
  return <div className="actions"><button className="primary" onClick={() => open({ kind: 'copy', game })}><Plus size={16} /> Add to collection</button>
    <button className="secondary" onClick={() => open({ kind: 'wish', game })}><Bookmark size={16} /> Wishlist</button></div>;
}

export function Discover({ open }: { open: OpenEditor }) {
  const [params, setParams] = useSearchParams();
  const term = params.get('q') ?? '';
  const [query, setQuery] = useState(term);
  const [page, setPage] = useState(0);
  const [platform, setPlatform] = useState('');
  const [genre, setGenre] = useState('');
  const [revision, setRevision] = useState(0);
  const debounced = useDebounced(query.trim());
  const activeTerm = query.trim() === term ? term : debounced;
  const path = activeTerm ? `/games/search?${new URLSearchParams({ q: activeTerm, page: String(page) })}` : null;
  const request = useRequest<Game[]>(path, revision);
  const games = request.data ?? [];
  const platforms = [...new Set(games.flatMap((game) => game.platforms))].sort();
  const genres = [...new Set(games.flatMap((game) => game.genres))].sort();
  const visible = games.filter((game) => (!platform || game.platforms.includes(platform))
    && (!genre || game.genres.includes(genre)));

  function search(event: FormEvent) {
    event.preventDefault();
    setPage(0);
    setPlatform('');
    setGenre('');
    setParams(query.trim() ? { q: query.trim() } : {}, { replace: true });
  }

  function changePage(value: number) {
    setPlatform('');
    setGenre('');
    setPage(value);
  }

  return <>
    <Heading title="Discover games" description="Search the IGDB catalog and find the next game for your vault." />
    <form className="search-bar" onSubmit={search}>
      <Search size={19} aria-hidden="true" /><input type="search" aria-label="Game title" value={query} maxLength={200}
        placeholder="Search by game title…" onChange={(event) => { setQuery(event.target.value); changePage(0); }} />
      <button className="primary" disabled={!query.trim()}>Search</button>
    </form>
    {games.length > 0 && <div className="filter-bar">
      <span>{visible.length} of {games.length} results on this page</span>
      <label>Platform<select value={platform} onChange={(event) => setPlatform(event.target.value)}>
        <option value="">All platforms</option>{platforms.map((name) => <option key={name}>{name}</option>)}
      </select></label>
      <label>Genre<select value={genre} onChange={(event) => setGenre(event.target.value)}>
        <option value="">All genres</option>{genres.map((name) => <option key={name}>{name}</option>)}
      </select></label>
    </div>}
    {request.pending && <Skeleton count={4} />}
    {request.error && <Failure message={request.error} retry={() => setRevision((value) => value + 1)} />}
    {!request.pending && !request.error && visible.length === 0 && <Empty title={activeTerm ? 'No games found' : 'Find a game'}>
      {activeTerm ? 'Try a different title or clear the current filters.' : 'Enter a title to see matching games, platforms, and editions.'}
    </Empty>}
    <div className="catalog-grid">{visible.map((game) => <article key={game.id} className="catalog-card">
      <Link to={`/discover/${game.id}`} state={{ query: activeTerm }} className="catalog-art" aria-label={`View ${game.name}`}>
        <Cover url={game.coverUrl} name={game.name} /><span className="art-arrow"><ArrowUpRight size={18} /></span>
      </Link>
      <div className="catalog-body">
        <Link className="game-title" to={`/discover/${game.id}`} state={{ query: activeTerm }}>{game.name}</Link>
        <p>{gameDate(game.firstReleaseDate)}</p><p className="ellipsis" title={game.platforms.join(', ')}>{game.platforms.join(' · ') || 'Platforms unavailable'}</p>
        <div className="actions">
          <button className="secondary icon-button" onClick={() => open({ kind: 'copy', game })} aria-label={`Add ${game.name} to collection`}><Plus size={18} /></button>
          <button className="secondary icon-button" onClick={() => open({ kind: 'wish', game })} aria-label={`Add ${game.name} to wishlist`}><Bookmark size={16} /></button>
        </div>
      </div>
    </article>)}</div>
    {!request.pending && !request.error && <Pager page={page} next={games.length > 0 && page < 99} change={changePage} />}
  </>;
}

export function GameDetail({ open }: { open: OpenEditor }) {
  const { id } = useParams();
  const query: string | undefined = useLocation().state?.query;
  const back = query ? `/discover?${new URLSearchParams({ q: query })}` : '/discover';
  const [revision, setRevision] = useState(0);
  const { pending, error, data: game } = useRequest<Game>(`/games/${id}`, revision);
  return <>
    <Link to={back} className="back-link"><ArrowLeft size={16} /> Discover games</Link>
    {pending && <Skeleton />}
    {error && <Failure message={error} retry={() => setRevision((value) => value + 1)} />}
    {game && <article className="game-detail panel">
      <Cover url={game.coverUrl} name={game.name} /><div>
        <Heading title={game.name} description={gameDate(game.firstReleaseDate)} />
        {game.genres.length > 0 && <div className="tags">{game.genres.map((genre) => <span className="tag" key={genre}>{genre}</span>)}</div>}
        {game.summary && <p className="game-summary">{game.summary}</p>}
        <h2>Platforms</h2><p>{game.platforms.join(' · ') || 'Platforms unavailable'}</p>
        <GameActions game={game} open={open} />
      </div>
    </article>}
  </>;
}
