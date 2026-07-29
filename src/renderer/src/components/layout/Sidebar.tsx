import React from 'react';
import { Home, Globe, FolderOpen, StickyNote, Settings } from 'lucide-react';
import { useUIStore } from '../../stores/ui.store';
import { ModuleName } from '../../../../shared/types';

const items: { id: ModuleName; label: string; icon: any }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'browser', label: 'Browse', icon: Globe },
  { id: 'files', label: 'Files', icon: FolderOpen },
  { id: 'notes', label: 'Notes', icon: StickyNote },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC = () => {
  const { activeModule, setActiveModule } = useUIStore();
  return (
    <div style={{ width: 56, background: 'var(--arix-bg-surface)', borderRight: '1px solid var(--arix-border)', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px 0', gap: 12 }}>
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeModule === item.id;
        return (
          <button key={item.id} onClick={() => setActiveModule(item.id)} title={item.label} style={{ width: 40, height: 40, borderRadius: 8, border: 'none', background: active ? 'var(--arix-accent)' : 'transparent', color: active ? '#ffffff' : 'var(--arix-text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <Icon size={18} />
          </button>
        );
      })}
    </div>
  );
};
