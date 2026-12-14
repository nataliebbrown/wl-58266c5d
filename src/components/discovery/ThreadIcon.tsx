import type { ThreadIconName } from '@/lib/home/discoveries';

/** Hand-drawn style line icons for a discovery's thread */
const PATHS: Record<ThreadIconName, React.ReactNode> = {
  // Abel's offering
  altar: (
    <>
      <path d="M8 34h24M11 34V22h18v12" />
      <path d="M20 20c-5-3-4-8 0-12 1 4 5 5 4 9-1 2-2 3-4 3z" />
    </>
  ),
  // The covenant with Isaac
  star: <path d="M20 6l3.6 8.4 9 .8-6.8 6 2 8.8L20 25.4 12.2 30l2-8.8-6.8-6 9-.8z" />,
  // Esau's stew
  bowl: (
    <>
      <path d="M6 20h28c0 8-6 13-14 13S6 28 6 20z" />
      <path d="M15 14c0-3 3-3 3-6M22 14c0-3 3-3 3-6" />
    </>
  ),
  // Joseph's sheaf
  sheaf: (
    <>
      <path d="M20 34V12M20 22l-8-12M20 22l8-12M14 24h12" />
      <path d="M20 12c-2-3-2-5 0-7 2 2 2 4 0 7z" />
    </>
  ),
  // Jacob's crossed hands
  hands: (
    <>
      <path d="M8 32L28 10M32 32L12 10" />
      <circle cx="29" cy="9" r="3" />
      <circle cx="11" cy="9" r="3" />
    </>
  ),
  // A shepherd's crook
  crook: <path d="M18 36V14c0-8 12-8 12 0v3" />,
  crown: <path d="M8 30h24M9 30l-2-16 8 7 5-11 5 11 8-7-2 16" />,
  // Something broken in two
  broken: (
    <>
      <path d="M7 27l10-10 3 4 3-3" />
      <path d="M33 13L23 23l-3-4-3 3" opacity="0.8" />
      <path d="M17 31l-2 3M23 9l2-3" />
    </>
  ),
  search: (
    <>
      <circle cx="17" cy="17" r="9" />
      <path d="M24 24l9 9" />
    </>
  ),
  cross: <path d="M20 5v30M11 14h18" />,
  // Springs of living water
  water: <path d="M6 16c4-3 6 3 10 0s6 3 10 0 6 3 8 1M6 23c4-3 6 3 10 0s6 3 10 0 6 3 8 1M6 30c4-3 6 3 10 0s6 3 10 0 6 3 8 1" />,
  // The bronze snake on a pole
  pole: (
    <>
      <path d="M20 36V5" />
      <path d="M14 9c4-2 10-1 10 3s-8 3-8 7 8 3 8 7-5 4-9 3" />
    </>
  ),
  globe: (
    <>
      <circle cx="20" cy="20" r="13" />
      <path d="M7 20h26M20 7c-6 7-6 19 0 26M20 7c6 7 6 19 0 26" />
    </>
  ),
  eye: (
    <>
      <path d="M5 20c4-7 9-10 15-10s11 3 15 10c-4 7-9 10-15 10S9 27 5 20z" />
      <circle cx="20" cy="20" r="5" />
    </>
  ),
  sun: (
    <>
      <circle cx="20" cy="20" r="7" />
      <path d="M20 5v4M20 31v4M5 20h4M31 20h4M9.4 9.4l2.8 2.8M27.8 27.8l2.8 2.8M9.4 30.6l2.8-2.8M27.8 12.2l2.8-2.8" />
    </>
  ),
};

export function ThreadIcon({ name, size = 40, className }: { name: ThreadIconName; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {PATHS[name]}
    </svg>
  );
}
