import {
  Home,
  MessageCircle,
  BookOpen,
  Compass,
  Sparkles,
  NotebookPen,
  GitBranch,
  Clock,
  Sprout,
  Languages,
  CalendarDays,
  type LucideIcon,
} from 'lucide-react';
import type { ModuleType } from '@/types/wholelicity';

export interface NavItem {
  icon: LucideIcon;
  label: string;
  id: string;
  path: string;
  available: boolean;
  moduleType?: ModuleType;
  /** Leave out of the phone bottom bar (which only fits about 8 icons) */
  hideOnMobile?: boolean;
  /** Other addresses that belong to it (Practices: the old /meditate) */
  also?: string[];
}

export const navItems: NavItem[] = [
  { icon: Home, label: 'Home', id: 'home', path: '/dashboard', available: true },
  { icon: MessageCircle, label: 'Chat', id: 'chat', path: '/chat', available: true, moduleType: 'wisdom' },
  { icon: BookOpen, label: 'Bible', id: 'bible', path: '/bible', available: true },
  { icon: Sprout, label: 'Practices', id: 'practices', path: '/practices', available: true, also: ['/meditate'] },
  { icon: Compass, label: 'Learn', id: 'learn', path: '/learn', available: true },
  { icon: Sparkles, label: 'Constellation', id: 'insights', path: '/constellation', available: true },
  { icon: NotebookPen, label: 'Journal', id: 'journal', path: '/journal', available: true },
  { icon: GitBranch, label: 'Patterns', id: 'patterns', path: '/patterns', available: true, moduleType: 'patterns', hideOnMobile: true },
  { icon: Clock, label: 'TimeWalk', id: 'timewalk', path: '/timewalk', available: true, moduleType: 'timewalk', hideOnMobile: true },
  { icon: Languages, label: 'Translation Bridge', id: 'translation', path: '/translation', available: true, hideOnMobile: true },
  { icon: CalendarDays, label: 'Daily Bible reading', id: 'reading', path: '/reading', available: true, hideOnMobile: true },
];
