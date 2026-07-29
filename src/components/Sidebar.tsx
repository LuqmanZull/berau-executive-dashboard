import type { NavigationItem } from '../types';
import { Icon } from './Icon';

interface SidebarProps {
  navigation: NavigationItem[];
  active: string;
  open: boolean;
  onSelect: (id: string) => void;
  onClose: () => void;
}

export function Sidebar({ navigation, active, open, onSelect, onClose }: SidebarProps) {
  return (
    <>
      <button className={`sidebar-backdrop ${open ? 'visible' : ''}`} aria-label="Tutup navigasi" onClick={onClose} />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand-block">
          <div className="brand-mark">BE</div>
          <div>
            <strong>BERAU ENERGY</strong>
            <span>Executive Monitoring</span>
          </div>
          <button className="sidebar-close" onClick={onClose} aria-label="Tutup menu"><Icon name="close" /></button>
        </div>
        <div className="site-chip">
          <span className="site-dot" />
          <div>
            <strong>Single Site</strong>
            <span>Berau, Kalimantan Timur</span>
          </div>
        </div>
        <nav className="nav-list" aria-label="Navigasi utama">
          {navigation.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${active === item.id ? 'active' : ''}`}
              onClick={() => {
                onSelect(item.id);
                onClose();
              }}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="mini-label">DATA GOVERNANCE</span>
          <div className="governance-row"><Icon name="lock" size={16} /> Actual data read-only for Board</div>
        </div>
      </aside>
    </>
  );
}
