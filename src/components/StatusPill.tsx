import type { ReactNode } from 'react';
import type { Severity } from '../types';

interface StatusPillProps {
  severity: Severity;
  children: ReactNode;
  compact?: boolean;
}

export function StatusPill({ severity, children, compact = false }: StatusPillProps) {
  return <span className={`status-pill status-${severity} ${compact ? 'status-compact' : ''}`}>{children}</span>;
}
