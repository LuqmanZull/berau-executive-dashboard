import type { ReactNode } from 'react';
import type { IconName } from '../types';

interface IconProps { name: IconName; size?: number; className?: string; }

const paths: Partial<Record<IconName, ReactNode>> = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  leaf: <><path d="M20 4c-8 0-14 4-14 10 0 3 2 6 6 6 6 0 8-8 8-16Z"/><path d="M4 21c3-6 7-10 13-13"/></>,
  factory: <><path d="M3 21V9l6 3V9l6 3V5h6v16Z"/><path d="M7 17h2M12 17h2M17 17h2"/></>,
  quality: <><path d="M12 3 4 6v6c0 5 3 8 8 9 5-1 8-4 8-9V6Z"/><path d="m9 12 2 2 4-5"/></>,
  equipment: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21h-4v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1A1.7 1.7 0 0 0 4.6 15 1.7 1.7 0 0 0 3 14H3v-4h.1A1.7 1.7 0 0 0 4.6 9 1.7 1.7 0 0 0 4.3 7.1L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6 1.7 1.7 0 0 0 10 3H10V3h4v.1A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 1.6 1H21v4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></>,
  energy: <path d="m13 2-8 12h7l-1 8 8-12h-7Z"/>,
  inventory: <><path d="m4 7 8-4 8 4-8 4Z"/><path d="m4 7v10l8 4 8-4V7M12 11v10"/></>,
  power: <><path d="M12 2v10"/><path d="M5.6 5.6a9 9 0 1 0 12.8 0"/></>,
  balance: <><path d="M12 3v18M5 6h14M7 6l-4 7h8ZM17 6l-4 7h8Z"/></>,
  maintenance: <><path d="M14 6a4 4 0 0 0-5 5L3 17l4 4 6-6a4 4 0 0 0 5-5l-3 3-4-4Z"/></>,
  finance: <><path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/><path d="m3 7 7-4 6 5 5-4"/></>,
  report: <><path d="M6 2h9l5 5v15H6Z"/><path d="M14 2v6h6M9 13h8M9 17h8"/></>,
  database: <><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1l2-1.6-2-3.5-2.5 1a7 7 0 0 0-1.8-1L14.2 3h-4.4l-.4 2.9a7 7 0 0 0-1.8 1l-2.5-1-2 3.5 2 1.6a7 7 0 0 0 0 2l-2 1.6 2 3.5 2.5-1a7 7 0 0 0 1.8 1l.4 2.9h4.4l.4-2.9a7 7 0 0 0 1.8-1l2.5 1 2-3.5-2-1.6c.1-.3.1-.7.1-1Z"/></>,
  alert: <><path d="m12 3 10 18H2Z"/><path d="M12 9v5M12 18h.01"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  arrow: <><path d="M5 12h14M14 7l5 5-5 5"/></>,
  check: <path d="m5 12 4 4 10-10"/>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
  close: <><path d="m6 6 12 12M18 6 6 18"/></>,
  play: <path d="m8 5 11 7-11 7Z"/>,
  pause: <><path d="M8 5v14M16 5v14"/></>,
  download: <><path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 20h16"/></>,
  refresh: <><path d="M20 6v5h-5"/><path d="M4 18v-5h5"/><path d="M18 9a7 7 0 0 0-12-2L4 11M6 15a7 7 0 0 0 12 2l2-4"/></>,
  chevron: <path d="m9 18 6-6-6-6"/>,
  filter: <path d="M4 5h16l-6 7v5l-4 2v-7Z"/>,
  search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
  truck: <><path d="M3 6h11v10H3Z"/><path d="M14 10h4l3 3v3h-7Z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  edit: <><path d="m4 20 4-1 11-11-3-3L5 16Z"/><path d="m14 6 3 3"/></>,
};

export function Icon({ name, size = 20, className = '' }: IconProps) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] ?? paths.overview}</svg>;
}
