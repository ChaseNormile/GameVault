import { Activity, ArrowRight, Boxes, CircleDollarSign, Gamepad2, Plus, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useRequest } from '../api';
import type { Copy, Dashboard as DashboardData, Snapshot } from '../types';
import { Cover, Empty, Failure, Heading, label, money, shortDate, Skeleton } from '../ui';

function ValueHistory({ history }: { history: Snapshot[] }) {
  const canChart = history.length > 0;
  return <section className="panel chart-panel">
    <div className="section-heading"><div><h2>Collection value over time</h2><p>Recorded after collection changes · USD</p></div><Activity size={19} /></div>
    {canChart ? <>
      <div className="chart" aria-label="Estimated collection value and amount spent over time">
        <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 480, height: 260 }}>
          <AreaChart data={history} margin={{ top: 12, right: 15, left: 0, bottom: 5 }}>
            <defs><linearGradient id="vault-value-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a38bff" stopOpacity=".42" /><stop offset="100%" stopColor="#a38bff" stopOpacity=".02" /></linearGradient></defs>
            <CartesianGrid vertical={false} stroke="#302c40" strokeDasharray="4 6" />
            <XAxis dataKey="recordedAt" tickFormatter={shortDate} tick={{ fill: '#b7b1c9', fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={35} />
            <YAxis width={65} tick={{ fill: '#b7b1c9', fontSize: 11 }} tickLine={false} axisLine={false}
              tickFormatter={(value: number) => new Intl.NumberFormat('en-US', { notation: 'compact', style: 'currency', currency: 'USD', maximumFractionDigits: 1 }).format(value)} />
            <Tooltip labelFormatter={(value) => shortDate(String(value))} formatter={(value) => value == null ? '—' : money(Number(value))}
              contentStyle={{ background: '#1d1929', borderColor: '#403751', borderRadius: 8 }} />
            <Legend />
            <Area name="Estimated value" type="linear" dataKey="marketValue" stroke="#b29dff" fill="url(#vault-value-fill)" strokeWidth={2} dot={history.length === 1} isAnimationActive={false} />
            <Area name="Amount spent" type="linear" dataKey="invested" stroke="#74ded6" fill="none" strokeWidth={2} dot={history.length === 1} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <details className="chart-data"><summary>View data table</summary><div className="table-scroll">
        <table><thead><tr><th scope="col">Recorded</th><th scope="col">Estimated value</th><th scope="col">Amount spent</th><th scope="col">Valued copies</th></tr></thead>
          <tbody>{history.map((point, index) => <tr key={`${point.recordedAt}-${index}`}><td><time dateTime={point.recordedAt}>{shortDate(point.recordedAt)}</time></td>
            <td>{money(point.marketValue)}</td><td>{money(point.invested)}</td><td>{point.valuedCount}</td></tr>)}</tbody></table>
      </div></details>
    </> : <Empty title="No value history yet">Collection changes create a history entry. Add a purchase price or a manual estimate to see how your totals change.</Empty>}
  </section>;
}

function Breakdown({ title, data, completion = false }: { title: string; data: Record<string, number>; completion?: boolean }) {
  const entries = Object.entries(data).sort(([, first], [, second]) => second - first);
  const max = entries[0]?.[1] ?? 1;
  return <section className="panel breakdown">
    <h2>{title}</h2>
    {entries.length === 0 ? <p className="muted">Add a game to see this breakdown.</p> : <ul>{entries.map(([name, count]) => <li key={name}>
      <div><span>{completion ? label(name) : name}</span><strong>{count}</strong></div>
      <progress aria-label={completion ? label(name) : name} value={count} max={max} />
    </li>)}</ul>}
  </section>;
}

function CopyList({ title, copies, empty }: { title: string; copies: Copy[]; empty: string }) {
  return <section className="panel copy-list"><h2>{title}</h2>
    {copies.length === 0 ? <p className="muted">{empty}</p> : <ul>{copies.map((copy) => <li key={copy.entry.id}>
      <Link to={`/collection/${copy.entry.id}`}><Cover url={copy.entry.coverUrl} name={copy.entry.title} />
        <div><strong>{copy.entry.title}</strong><small>{copy.entry.platform} · {copy.entry.edition}</small></div><ArrowRight size={16} /></Link>
    </li>)}</ul>}
  </section>;
}

export function Dashboard({ analytics = false, revision, refresh, add }: {
  analytics?: boolean; revision: number; refresh: () => void; add: () => void;
}) {
  const { data, pending, error } = useRequest<DashboardData>('/dashboard', revision);
  const cards = data && [
    { title: 'Games owned', value: data.owned.toLocaleString(), detail: 'Physical and digital copies', icon: Boxes },
    { title: 'Estimated collection value', value: money(data.valued > 0 ? data.marketValue : null), detail: `${data.valued} of ${data.owned} copies valued`, icon: CircleDollarSign },
    { title: 'Amount spent', value: money(data.withPurchasePrice > 0 ? data.invested : null), detail: `${data.withPurchasePrice} copies with a purchase price`, icon: Wallet },
    { title: 'Estimated profit / loss', value: money(data.gain),
      detail: `${data.percentage === null ? '' : `${data.percentage > 0 ? '+' : ''}${data.percentage}% · `}${data.comparable} comparable ${data.comparable === 1 ? 'copy' : 'copies'}`, icon: Activity },
  ];
  return <>
    <Heading title={analytics ? 'Analytics' : 'Dashboard'}
      description={analytics ? 'Explore the value and makeup of your collection.' : 'Your collection, play progress, and estimated value at a glance.'}
      actions={!analytics && <button className="primary" onClick={add}><Plus size={18} /> Add a copy</button>} />
    {pending && <Skeleton count={4} />}
    {error && <Failure message={error} retry={refresh} />}
    {data && <>
      {!analytics && <section className="vault-hero" aria-labelledby="spotlight-heading">
        {data.mostValuable ? <>
          <div><p className="hero-kicker">Highest estimated value</p><h2 id="spotlight-heading">{data.mostValuable.entry.title}</h2>
            <p>{data.mostValuable.entry.platform} · {data.mostValuable.entry.edition} · {money(data.mostValuable.marketValue)}</p>
            <Link className="secondary" to={`/collection/${data.mostValuable.entry.id}`}>View copy <ArrowRight size={16} /></Link></div>
          <Cover url={data.mostValuable.entry.coverUrl} name={data.mostValuable.entry.title} className="hero-cover" />
        </> : <>
          <div><h2 id="spotlight-heading">{data.owned ? 'Value your collection' : 'Start your collection'}</h2>
            <p>{data.owned ? 'Add estimates to your copies to track their value over time.' : 'Find your games and record the platforms and editions you own.'}</p>
            <Link className="secondary" to={data.owned ? '/collection' : '/discover'}>{data.owned ? 'My collection' : 'Discover games'} <ArrowRight size={16} /></Link></div>
          <div className="hero-art" aria-hidden="true"><Gamepad2 /></div>
        </>}
      </section>}
      <div className="metrics">{cards?.map(({ title, value, detail, icon: Icon }) => <article className="panel metric" key={title}>
        <div><span>{title}</span><Icon size={18} aria-hidden="true" /></div><strong>{value}</strong><small>{detail}</small>
      </article>)}</div>
      {data.demoCount > 0 && <p className="notice">{data.demoCount} {data.demoCount === 1 ? 'copy uses a demonstration estimate and is' : 'copies use demonstration estimates and are'} excluded from market value and profit or loss.</p>}
      <div className="insights">
        <ValueHistory history={data.history} />
        <Breakdown title="Platforms" data={data.platforms} />
      </div>
      {analytics ? <div className="split"><Breakdown title="Genres" data={data.genres} /><Breakdown title="Completion status" data={data.completion} /></div>
        : <><div className="split"><CopyList title="Recently added" copies={data.recentlyAdded} empty="New additions will appear here." />
          <CopyList title="Currently playing" copies={data.playing} empty="Mark a copy as Playing to see it here." /></div>
          <div className="split"><Breakdown title="Genres" data={data.genres} /><Breakdown title="Completion status" data={data.completion} /></div></>}
    </>}
  </>;
}
