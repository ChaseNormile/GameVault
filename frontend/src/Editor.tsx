import { useId, useState, type FormEvent } from 'react';
import { errorMessage, write } from './api';
import { completeness, completions, conditions, formats, priorities, type Copy, type Game, type Wish } from './types';
import { Failure, label, Modal } from './ui';

export type EditorMode =
  | { kind: 'copy'; game?: Game; copy?: Copy; wish?: Wish }
  | { kind: 'wish'; game?: Game; wish?: Wish };

function Options({ values }: { values: readonly string[] }) {
  return <>{values.map((value) => <option value={value} key={value}>{label(value)}</option>)}</>;
}

const numeric = (form: FormData, key: string) => form.get(key) === '' ? null : Number(form.get(key));
const text = (form: FormData, key: string) => String(form.get(key) ?? '').trim();
const maxMoney = 9999999999.99;

export function Editor({ mode, close, saved }: { mode: EditorMode; close: () => void; saved: (message: string) => void }) {
  const copy = mode.kind === 'copy' ? mode.copy : undefined;
  const original = copy?.entry ?? mode.wish?.entry;
  const externalId = mode.game?.id ?? original?.externalId ?? null;
  const fixedTitle = externalId !== null || (mode.kind === 'copy' && !!mode.wish);
  const gameTitle = mode.game?.name ?? original?.title ?? '';
  const platforms = mode.game?.platforms ?? [];
  const [format, setFormat] = useState<Copy['format']>(copy?.format ?? 'PHYSICAL');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const platformList = useId();
  const title = mode.kind === 'wish' ? (mode.wish ? 'Edit wishlist entry' : 'Add to wishlist')
    : copy ? 'Edit collection entry' : mode.wish ? 'Move to collection' : 'Add to collection';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const entry = {
      externalId,
      title: externalId === null ? text(form, 'title') : null,
      platform: text(form, 'platform'),
      edition: text(form, 'edition'),
      notes: text(form, 'notes'),
    };
    if (!entry.platform || !entry.edition || (externalId === null && !entry.title)) {
      setError('Enter a title, platform and edition.');
      return;
    }
    setPending(true);
    setError('');
    try {
      if (mode.kind === 'wish') {
        await write(mode.wish ? `/wishlist/${mode.wish.entry.id}` : '/wishlist', mode.wish ? 'PUT' : 'POST',
          { entry, targetPrice: numeric(form, 'targetPrice'), priority: text(form, 'priority') });
        saved(mode.wish ? 'Wishlist entry updated.' : 'Added to your wishlist.');
      } else {
        const digital = format === 'DIGITAL';
        const path = copy ? `/collection/${copy.entry.id}`
          : mode.wish ? `/wishlist/${mode.wish.entry.id}/move` : '/collection';
        await write(path, copy ? 'PUT' : 'POST', {
          entry, format, condition: digital ? 'NOT_APPLICABLE' : text(form, 'condition'),
          completeness: digital ? 'NOT_APPLICABLE' : text(form, 'completeness'),
          completion: text(form, 'completion'), purchasePrice: numeric(form, 'purchasePrice'),
          purchaseDate: text(form, 'purchaseDate') || null, marketValue: numeric(form, 'marketValue'),
          rating: numeric(form, 'rating'),
        });
        saved(copy ? 'Collection entry updated.' : mode.wish ? 'Moved to your collection.' : 'Added to your collection.');
      }
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setPending(false);
    }
  }

  return <Modal title={title} close={close} locked={pending}>
    <form onSubmit={submit} className="editor-form">
      {error && <Failure message={error} />}
      <fieldset className="form-grid" disabled={pending}>
        <label className="full-width">Game title<input name="title" required maxLength={255} defaultValue={gameTitle} readOnly={fixedTitle} /></label>
        <label>Platform<input name="platform" required list={platformList} maxLength={120} defaultValue={original?.platform ?? platforms[0] ?? ''} placeholder="e.g. PlayStation 5" /></label>
        <datalist id={platformList}>{platforms.map((platform) => <option key={platform} value={platform} />)}</datalist>
        <label>Edition<input name="edition" required maxLength={120} defaultValue={original?.edition ?? 'Standard'} /></label>
        {mode.kind === 'copy' ? <>
          <label>Format<select value={format} onChange={(event) => setFormat(event.target.value as Copy['format'])}><Options values={formats} /></select></label>
          <label>Completion status<select name="completion" defaultValue={copy?.completion}><Options values={completions} /></select></label>
          {format === 'PHYSICAL' && <>
            <label>Condition<select name="condition" defaultValue={copy?.condition === 'NOT_APPLICABLE' ? 'GOOD' : copy?.condition ?? 'GOOD'}><Options values={conditions.slice(0, -1)} /></select></label>
            <label>Completeness<select name="completeness" defaultValue={copy?.completeness === 'NOT_APPLICABLE' ? 'COMPLETE_IN_BOX' : copy?.completeness ?? 'COMPLETE_IN_BOX'}><Options values={completeness.slice(0, -1)} /></select></label>
          </>}
          <label>Purchase price (USD)<input name="purchasePrice" type="number" min={0} max={maxMoney} step=".01" defaultValue={copy?.purchasePrice ?? ''} /></label>
          <label>Purchase date<input name="purchaseDate" type="date" defaultValue={copy?.purchaseDate ?? ''} /></label>
          <label>Estimated value (USD)<input name="marketValue" type="number" min={0} max={maxMoney} step=".01" defaultValue={copy?.marketValue ?? ''} />
            {copy?.priceSource && copy.priceSource !== 'MANUAL' && <small>Current source: {label(copy.priceSource)}. Changing the amount records a manual estimate.</small>}</label>
          <label>Personal rating (1–10)<input name="rating" type="number" min={1} max={10} defaultValue={copy?.rating ?? ''} /></label>
        </> : <>
          <label>Target price (USD)<input name="targetPrice" type="number" min={0} max={maxMoney} step=".01" defaultValue={mode.wish?.targetPrice ?? ''} /></label>
          <label>Priority<select name="priority" defaultValue={mode.wish?.priority ?? 'NORMAL'}><Options values={priorities} /></select></label>
        </>}
        <label className="full-width">Notes<textarea name="notes" rows={3} maxLength={2000} defaultValue={original?.notes ?? ''} /></label>
      </fieldset>
      <div className="dialog-actions"><button className="secondary" type="button" onClick={close} disabled={pending}>Cancel</button>
        <button className="primary" type="submit" disabled={pending}>{pending ? 'Saving…' : title.startsWith('Edit') ? 'Save changes' : title}</button></div>
    </form>
  </Modal>;
}
