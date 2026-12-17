// Icons exported from the Figma Home dashboard, recolored per theme.

type P = { color?: string; className?: string };
const s = { strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

/** The W monogram; light cream by default, or any colour (dark on light pages) */
export const Monogram = ({ className, color = '#F7F6F3' }: P & { color?: string }) => (
  <svg className={className} width="36.3" height="40" viewBox="0 0 36.3058 40" fill="none" aria-hidden>
    <path d="M26.1287 31.4498C24.7754 35.1686 24.1864 37.5329 24.3615 38.5427L24.3174 38.664L20.6585 37.332L30.6317 9.92612C31.475 7.6086 30.7315 6.02568 28.4011 5.17735C27.6607 4.90778 26.704 4.75788 25.5311 4.72764C24.8526 4.69429 24.276 4.65222 23.8012 4.60144C23.3362 4.52372 22.8423 4.38972 22.3196 4.19944C21.3614 3.85059 20.7015 3.42727 20.34 2.92947C19.9884 2.40472 19.891 1.92677 20.0479 1.4956C20.4107 0.498534 21.9969 0.511379 24.8064 1.53414C27.7901 2.62032 29.9004 3.93786 31.1373 5.48675C32.3959 7.04357 33.0512 8.56386 33.1032 10.0476C33.1552 11.5314 32.9289 12.8986 32.4245 14.1493L26.1287 31.4498Z" fill={color} />
    <path d="M0 14.1905L9.03174 40H12.9025L12.2574 38.1073L16.3001 26.536L20.988 40H24.8588L24.2137 38.1073L15.827 14.1905H11.9563L15.612 24.5573L11.5692 36.1286L3.87074 14.1905H0Z" fill={color} />
  </svg>
);

/** Open book, used at 18, 24 and 30px */
export const BookIcon = ({ color, size, strokeWidth }: P & { size: number; strokeWidth: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
    <path d="M12 20C15 18 18 17 22 18V5C18 4 15 5 12 7C9 5 6 4 2 5V18C6 17 9 18 12 20ZM12 7V20" stroke={color} strokeWidth={strokeWidth} {...s} />
  </svg>
);

export const Chevron = ({ color }: P) => (
  <svg width="20.2" height="15.7" viewBox="0 0 20.2105 15.7193" fill="none" aria-hidden>
    <path d="M3.36801 4.49044L10.1049 11.2273L16.8417 4.49044" stroke={color} strokeWidth="1.79649" {...s} />
  </svg>
);

export const Check = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
    <path d="M3.75 9L6.75 12L14.25 4.5" stroke="white" strokeWidth="1.6" {...s} />
  </svg>
);

export const Sparkle = ({ color }: P) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
    <path d="M12 0C13.3333 6.66667 17.3333 10.6667 24 12C17.3333 13.3333 13.3333 17.3333 12 24C10.6667 17.3333 6.66667 13.3333 0 12C6.66667 10.6667 10.6667 6.66667 12 0Z" fill={color} />
  </svg>
);

export const Expand = ({ color }: P) => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
    <path d="M15.75 7.5V2.25H10.5M15.75 2.25L9.75 8.25M2.25 10.5V15.75H7.5M2.25 15.75L8.25 9.75" stroke={color} strokeWidth="1.6" {...s} />
  </svg>
);

/** A pencil on a page: start a new conversation */
export const NewChat = ({ color }: P) => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
    <path d="M8.25 3H4.5C3.67 3 3 3.67 3 4.5V13.5C3 14.33 3.67 15 4.5 15H13.5C14.33 15 15 14.33 15 13.5V9.75" stroke={color} strokeWidth="1.6" {...s} />
    <path d="M13.69 2.06C14.27 1.48 15.21 1.48 15.79 2.06C16.37 2.64 16.37 3.58 15.79 4.16L9.38 10.57L6.75 11.25L7.43 8.62L13.69 2.06Z" stroke={color} strokeWidth="1.6" {...s} />
  </svg>
);

export const Bookmark = ({ color }: P) => (
  <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden>
    <path d="M3.75 1.875H11.25V13.75L7.5 11.25L3.75 13.75V1.875Z" stroke={color} strokeWidth="1.6" {...s} />
  </svg>
);

export const Plus = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
    <path d="M9 3V9M9 9V15M9 9H3M9 9H15" stroke="white" strokeWidth="1.6" {...s} />
  </svg>
);

export const Mic = ({ color = 'white' }: P) => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
    <path d="M3.75 7.5V9C3.75 10.3924 4.30312 11.7277 5.28769 12.7123C6.27226 13.6969 7.60761 14.25 9 14.25M9 14.25C10.3924 14.25 11.7277 13.6969 12.7123 12.7123C13.6969 11.7277 14.25 10.3924 14.25 9V7.5M9 14.25V16.5M9 16.5H6M9 16.5H12M6.75 3.75C6.75 3.15326 6.98705 2.58097 7.40901 2.15901C7.83097 1.73705 8.40326 1.5 9 1.5C9.59674 1.5 10.169 1.73705 10.591 2.15901C11.0129 2.58097 11.25 3.15326 11.25 3.75V9C11.25 9.59674 11.0129 10.169 10.591 10.591C10.169 11.0129 9.59674 11.25 9 11.25C8.40326 11.25 7.83097 11.0129 7.40901 10.591C6.98705 10.169 6.75 9.59674 6.75 9V3.75Z" stroke={color} strokeWidth="1.6" {...s} />
  </svg>
);

export const ArrowUp = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
    <path d="M9 15V3M13.5 7.5L9 3L4.5 7.5" stroke="white" strokeWidth="1.6" {...s} />
  </svg>
);

/** The constellation artwork from Figma (255×150) */
export function ConstellationArt({ line, glow, distant, label, labelColor }: { line: string; glow: string; distant: string; label: string; labelColor: string }) {
  const stars: [number, number][] = [
    [10, 69], [64, 25], [118, 57], [175, 10], [223, 68], [162, 118], [81, 127],
  ];
  const lines: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [6, 2]];
  return (
    <div className="relative h-[150px] w-[255px] shrink-0 overflow-hidden" aria-hidden>
      <svg width="255" height="150" viewBox="0 0 255 150" fill="none" className="absolute inset-0">
        {lines.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={stars[a][0]} y1={stars[a][1]} x2={stars[b][0]} y2={stars[b][1]} stroke={line} strokeOpacity="0.72" />
        ))}
        {stars.map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r="7" fill={glow} opacity="0.14" />
            <circle cx={x} cy={y} r="3" fill="white" />
          </g>
        ))}
        <circle cx="247" cy="4" r="1" fill={distant} />
        <circle cx="131" cy="6" r="1" fill={distant} />
        <circle cx="203" cy="148" r="1" fill={distant} />
      </svg>
      <span className="absolute left-[93px] top-[71px] whitespace-nowrap text-[13px] leading-[1.45]" style={{ color: labelColor }}>
        {label}
      </span>
    </div>
  );
}
