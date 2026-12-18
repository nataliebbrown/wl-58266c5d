// ============ Edit Home ============
//
// While editing, each column's cards become small tiles: drag (or use the arrows) to reorder within
// the column, the eye to hide. A bar at the bottom offers the three starting layouts, Reset and Done.
// Hidden cards wait in a tray with "Add back". Fixed things show as locked tiles.

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Reorder, useDragControls } from 'framer-motion';
import { ChevronDown, ChevronUp, Eye, EyeOff, GripVertical, LayoutGrid, Lock, X } from 'lucide-react';
import { CARD_INFO, OFF_BY_DEFAULT, type CardId, type Preset } from '@/lib/home/layout';
import { TYPE, type HomeTheme } from './homeTheme';

/** A column's cards as tiles, in order; hidden ones go to the tray */
export function EditTiles<T extends CardId>({
  theme,
  ids,
  hidden,
  fresh,
  idle,
  onReorder,
  onHide,
  label,
}: {
  theme: HomeTheme;
  ids: T[];
  hidden: Set<CardId>;
  fresh: Set<CardId>;
  /** Cards with nothing to show right now (they appear on their own when there is) */
  idle: Set<CardId>;
  onReorder: (ids: T[]) => void;
  onHide: (id: T) => void;
  label: string;
}) {
  const shown = ids.filter(id => !hidden.has(id));
  const move = (id: T, by: number) => {
    const i = shown.indexOf(id);
    const j = i + by;
    if (j < 0 || j >= shown.length) return;
    const next = [...shown];
    [next[i], next[j]] = [next[j], next[i]];
    onReorder(next);
  };
  return (
    <Reorder.Group axis="y" values={shown} onReorder={onReorder} className="flex w-full flex-col gap-2.5" aria-label={label} data-testid={`edit-${label}`}>
      {shown.map((id, i) => (
        <Tile key={id} theme={theme} id={id} isNew={fresh.has(id)} idle={idle.has(id)} first={i === 0} last={i === shown.length - 1} onMove={by => move(id, by)} onHide={() => onHide(id)} />
      ))}
      {shown.length === 0 && <p className={`${TYPE.small} rounded-[20px] border border-dashed px-4 py-4 text-white/55`} style={{ borderColor: theme.card.border }}>Nothing here. Add cards back from Hidden.</p>}
    </Reorder.Group>
  );
}

function Tile<T extends CardId>({ theme, id, isNew, idle, first, last, onMove, onHide }: { theme: HomeTheme; id: T; isNew: boolean; idle: boolean; first: boolean; last: boolean; onMove: (by: number) => void; onHide: () => void }) {
  const controls = useDragControls();
  const info = CARD_INFO[id];
  return (
    <Reorder.Item
      value={id}
      dragListener={false}
      dragControls={controls}
      className="relative flex items-center gap-3 rounded-[20px] border px-3 py-3 text-white shadow-[0_8px_24px_rgba(0,0,0,0.18)]"
      style={{ background: theme.constellation.bg, borderColor: theme.card.border }}
      data-edit-tile={id}
    >
      <button
        type="button"
        onPointerDown={e => {
          e.preventDefault();
          controls.start(e);
        }}
        className="flex size-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white active:cursor-grabbing"
        aria-label={`Drag to move ${info.name}`}
      >
        <GripVertical className="size-4" />
      </button>
      <div className="min-w-0 flex-1">
        <p className={`flex items-center gap-2 font-medium ${TYPE.body}`}>
          <span className="truncate">{info.name}</span>
          {isNew && <span className="shrink-0 rounded-full bg-white px-1.5 py-px text-[10px] font-semibold uppercase tracking-wider text-[#111]">New</span>}
        </p>
        <p className={`${TYPE.small} truncate text-white/60`}>{idle ? 'Shows up when there’s something here' : info.about}</p>
      </div>
      <div className="flex shrink-0 items-center">
        <button type="button" disabled={first} onClick={() => onMove(-1)} className="rounded-full p-1.5 text-white/55 hover:bg-white/10 hover:text-white disabled:opacity-20" aria-label={`Move ${info.name} up`}>
          <ChevronUp className="size-4" />
        </button>
        <button type="button" disabled={last} onClick={() => onMove(1)} className="rounded-full p-1.5 text-white/55 hover:bg-white/10 hover:text-white disabled:opacity-20" aria-label={`Move ${info.name} down`}>
          <ChevronDown className="size-4" />
        </button>
        <button type="button" onClick={onHide} className="rounded-full p-1.5 text-white/70 hover:bg-white/10 hover:text-white" aria-label={`Hide ${info.name}`}>
          <Eye className="size-4" />
        </button>
      </div>
    </Reorder.Item>
  );
}

/** Something that stays where it is */
export function LockedTile({ theme, name, note }: { theme: HomeTheme; name: string; note: string }) {
  return (
    <div className="flex w-full items-center gap-3 rounded-[20px] border border-dashed px-4 py-3 text-white/80" style={{ borderColor: theme.card.border }}>
      <Lock className="size-4 shrink-0 text-white/50" />
      <div className="min-w-0">
        <p className={`font-medium ${TYPE.body}`}>{name}</p>
        <p className={`${TYPE.small} text-white/55`}>{note}</p>
      </div>
    </div>
  );
}

/** Hidden cards, each with Add back */
export function HiddenTray({ theme, hidden, onShow }: { theme: HomeTheme; hidden: CardId[]; onShow: (id: CardId) => void }) {
  return (
    <div className="flex w-full flex-col gap-2.5 rounded-[24px] border border-dashed px-4 py-4" style={{ borderColor: theme.card.border }} data-testid="edit-hidden">
      <p className={`${TYPE.label} text-white/60`}>Hidden</p>
      {hidden.length === 0 ? (
        <p className={`${TYPE.small} text-white/55`}>Nothing hidden. Tap the eye on a card to tuck it away.</p>
      ) : (
        hidden.map(id => (
          <div key={id} className="flex items-center gap-3">
            <EyeOff className="size-4 shrink-0 text-white/45" />
            <span className={`min-w-0 flex-1 truncate text-white/80 ${TYPE.body}`}>{CARD_INFO[id].name}</span>
            <button type="button" onClick={() => onShow(id)} className={`shrink-0 rounded-full border border-white/25 px-3 py-1 text-white hover:bg-white/10 ${TYPE.small}`}>
              {OFF_BY_DEFAULT.includes(id) ? 'Add' : 'Add back'}
            </button>
          </div>
        ))
      )}
    </div>
  );
}

const PRESETS: { id: Preset; label: string; about: string }[] = [
  { id: 'simple', label: 'Simple', about: 'Today’s reading and a few cards' },
  { id: 'balanced', label: 'Balanced', about: 'Suggested for you' },
  { id: 'everything', label: 'Everything', about: 'Every card there is' },
];

/** The bar along the bottom while editing */
export function EditBar({ preset, note, onPreset, onReset, onDone }: { preset: Preset | 'custom'; note: string | null; onPreset: (p: Preset) => void; onReset: () => void; onDone: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onDone();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDone]);
  return createPortal(
    <div className="dark pointer-events-none fixed inset-x-0 bottom-[calc(16px+env(safe-area-inset-bottom))] z-[60] flex justify-center px-3 max-md:bottom-[72px]">
      <div role="toolbar" aria-label="Edit Home" data-testid="edit-bar" className="pointer-events-auto flex max-w-full flex-col gap-2 rounded-[26px] border border-white/15 bg-[#1b1822]/95 px-3 py-2.5 text-white shadow-[0_20px_60px_rgba(0,0,0,0.45)] backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className={`hidden pl-1.5 pr-1 text-white/70 sm:inline ${TYPE.small}`}>Start from</span>
          <div className="flex rounded-full bg-white/[0.08] p-1">
            {PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                title={p.about}
                aria-pressed={preset === p.id}
                onClick={() => onPreset(p.id)}
                className={`rounded-full px-3.5 py-1.5 transition-colors ${TYPE.small} ${preset === p.id ? 'bg-white font-medium text-[#111]' : 'text-white/80 hover:text-white'}`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={onReset} className={`rounded-full px-3 py-1.5 text-white/75 hover:bg-white/10 hover:text-white ${TYPE.small}`}>
            Reset to suggested
          </button>
          <button type="button" onClick={onDone} className={`rounded-full bg-white px-4 py-1.5 font-medium text-[#111] hover:opacity-90 ${TYPE.small}`}>
            Done
          </button>
        </div>
        {note && <p className={`px-2 text-center text-white/60 ${TYPE.small}`}>{note}</p>}
      </div>
    </div>,
    document.body
  );
}

/** The Edit Home button beside the date, with a one-time hint after their first week */
export function EditHomeButton({ theme, onEdit, hint, onHintDone, align = 'right' }: { theme: HomeTheme; onEdit: () => void; hint: boolean; onHintDone: () => void; align?: 'right' | 'left' }) {
  const [hover, setHover] = useState(false);
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={() => {
          onHintDone();
          onEdit();
        }}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        aria-label="Edit Home"
        data-testid="edit-home"
        className="flex size-9 items-center justify-center rounded-full border transition-colors hover:bg-white/10"
        style={{ borderColor: theme.card.border, color: theme.date }}
      >
        <LayoutGrid className="size-4" />
      </button>
      {hover && !hint && <span className={`pointer-events-none absolute top-full z-10 mt-2 whitespace-nowrap rounded-lg bg-black/75 px-2.5 py-1 text-white ${TYPE.small} ${align === 'right' ? 'right-0' : 'left-0'}`}>Edit Home</span>}
      {hint && (
        <span role="status" className={`absolute top-full z-20 mt-3 w-[260px] whitespace-normal rounded-2xl bg-white px-4 py-3 text-left text-[#1a1a1a] shadow-[0_14px_40px_rgba(0,0,0,0.3)] ${align === 'right' ? 'right-0' : 'left-0'}`} data-testid="edit-home-hint">
          <span className={`absolute -top-1.5 size-3 rotate-45 bg-white ${align === 'right' ? 'right-3' : 'left-3'}`} />
          <span className="flex items-start gap-2">
            <span className={`flex-1 font-medium ${TYPE.body}`}>You can arrange Home your way</span>
            <button type="button" onClick={onHintDone} className="-mr-1 -mt-0.5 rounded-full p-0.5 text-black/50 hover:text-black" aria-label="Dismiss">
              <X className="size-4" />
            </button>
          </span>
          <span className={`mt-0.5 block text-black/65 ${TYPE.small}`}>Move cards, hide the ones you don’t use, or start from a simpler layout.</span>
          <button
            type="button"
            onClick={() => {
              onHintDone();
              onEdit();
            }}
            className={`mt-2.5 rounded-full bg-[#1a1a1a] px-3.5 py-1.5 font-medium text-white ${TYPE.small}`}
          >
            Show me
          </button>
        </span>
      )}
    </span>
  );
}
