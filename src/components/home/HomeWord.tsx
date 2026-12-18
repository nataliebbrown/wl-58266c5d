// ============ Word of the day (Home, when they choose it in Edit Home) ============
//
// Translation Bridge's word of the day: a Hebrew or Greek word, what it means, and what it shows about God.

import { useNavigate } from 'react-router-dom';
import { Languages } from 'lucide-react';
import { wordOfTheDay } from '@/lib/translationBridge/keyWords';
import { CardHeading } from './HomeCards';
import { TYPE, type HomeTheme } from './homeTheme';

export function HomeWord({ theme }: { theme: HomeTheme }) {
  const navigate = useNavigate();
  const word = wordOfTheDay();
  const c = theme.constellation;
  return (
    <section data-testid="home-word" className="flex w-full flex-col gap-5 overflow-hidden rounded-[28px] border px-[30px] pb-7 pt-7 max-sm:px-5" style={{ background: c.bg, borderColor: theme.card.border }}>
      <CardHeading
        theme={theme}
        gap={16}
        icon={<Languages size={22} strokeWidth={1.55} color={c.icon} />}
        title="Word of the day"
        action={{ label: 'Explore this word ↗', onClick: () => navigate('/translation', { state: { word: word.id } }) }}
      />
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-serif text-4xl text-white" dir={word.language === 'Hebrew' ? 'rtl' : 'ltr'}>
            {word.original}
          </span>
          <span className={`italic ${TYPE.bodyL}`} style={{ color: theme.portraits.desc }}>
            {word.translit}
          </span>
          <span className={TYPE.small} style={{ color: theme.portraits.desc, opacity: 0.8 }}>
            {word.language}
          </span>
        </div>
        <p className={`font-serif ${TYPE.title}`} style={{ color: theme.card.title }}>
          {word.english}
        </p>
        <p className={`mt-1.5 ${TYPE.body}`} style={{ color: theme.portraits.desc }}>
          {word.aboutGod}
        </p>
      </div>
    </section>
  );
}
