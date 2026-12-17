// ============ Moments: keep a scene in the journal, or share it as a card ============

import { saveGeneralJournalEntry } from '@/lib/journalStorage';

export interface Moment {
  title: string;
  place: string;
  era: string;
  verseLabel: string;
  verse: string;
  setting?: string;
  photoUrl?: string;
  /** Required with the photo wherever the card goes: author and license */
  photoCredit?: string;
  night?: boolean;
}

/** Save the moment as a journal page (markdown) */
export function saveMoment(m: Moment): string {
  const id = `moment-${Date.now()}`;
  const now = new Date().toISOString();
  const text = [
    `> ${m.verse}`,
    `> — ${m.verseLabel}`,
    '',
    `**${m.place} · ${m.era}**`,
    m.setting ? `\n${m.setting}` : '',
    '',
    'What did this moment show me about God?',
    '',
  ].join('\n');
  saveGeneralJournalEntry({ id, title: m.title.replace(/[“”]/g, ''), text, createdAt: now, updatedAt: now, format: 'md' });
  return id;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });

/** A portrait card (1080×1350) of the moment: the place, the words, where and when */
export async function momentCard(m: Moment): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  await document.fonts?.ready;

  // The place (or a night sky)
  if (m.photoUrl && !m.night) {
    try {
      const img = await loadImage(m.photoUrl);
      const s = Math.max(W / img.width, H / img.height);
      ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
    } catch {
      ctx.fillStyle = '#2a2016';
      ctx.fillRect(0, 0, W, H);
    }
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#02040a');
    g.addColorStop(1, '#0f1a2c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) {
      ctx.globalAlpha = Math.random() * 0.8 + 0.1;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(Math.random() * W, Math.random() * H * 0.75, Math.random() * 1.6 + 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const shade = ctx.createLinearGradient(0, H * 0.25, 0, H);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(0.45, 'rgba(0,0,0,0.6)');
  shade.addColorStop(1, 'rgba(0,0,0,0.88)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  // The words, from the bottom up
  const pad = 88;
  let y = H - pad;
  ctx.fillStyle = 'rgba(243,231,211,0.7)';
  ctx.font = '500 26px Inter, system-ui, sans-serif';
  ctx.fillText('wholelicity · TimeWalk', pad, y);
  // The photo's credit, as its license requires
  if (m.photoUrl && !m.night && m.photoCredit) {
    ctx.fillStyle = 'rgba(243,231,211,0.5)';
    ctx.font = '400 18px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(m.photoCredit.length > 70 ? `${m.photoCredit.slice(0, 68)}…` : m.photoCredit, W - pad, y);
    ctx.textAlign = 'left';
  }
  y -= 56;
  ctx.fillStyle = 'rgba(243,231,211,0.75)';
  ctx.font = '500 28px Inter, system-ui, sans-serif';
  ctx.fillText(`${m.place.toUpperCase()} · ${m.era.toUpperCase()}`, pad, y);
  y -= 50;
  ctx.fillStyle = '#f5dfb8';
  ctx.font = '500 32px Inter, system-ui, sans-serif';
  ctx.fillText(m.verseLabel, pad, y);
  y -= 30;
  ctx.fillStyle = '#f3e7d3';
  ctx.font = 'italic 40px Georgia, "Times New Roman", serif';
  // A long passage is shortened at a word, not mid-word
  const short = m.verse.length > 260 ? `${m.verse.slice(0, m.verse.lastIndexOf(' ', 250)).replace(/[,;:]$/, '')}…` : m.verse;
  const verse = wrap(ctx, short, W - pad * 2);
  for (let i = verse.length - 1; i >= 0; i--) {
    y -= 56;
    ctx.fillText(verse[i], pad, y);
  }
  y -= 44;
  ctx.font = '600 64px "Playfair Display", Georgia, serif';
  const title = wrap(ctx, m.title, W - pad * 2);
  for (let i = title.length - 1; i >= 0; i--) {
    y -= 76;
    ctx.fillText(title[i], pad, y + 40);
  }
  return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('card'))), 'image/png'));
}

/** Share the card (the phone's share sheet when there is one), otherwise download it */
export async function shareMoment(m: Moment): Promise<'shared' | 'downloaded'> {
  const blob = await momentCard(m);
  const file = new File([blob], `${m.title.replace(/[^\w]+/g, '-').toLowerCase().slice(0, 40) || 'moment'}.png`, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: m.title, text: `${m.verseLabel} · ${m.place}` });
      return 'shared';
    } catch (e) {
      // Closing the share sheet isn't a failure; anything else falls back to a download
      if ((e as Error).name === 'AbortError') return 'shared';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'downloaded';
}
