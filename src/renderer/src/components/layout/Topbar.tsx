import React from 'react';
import { useUIStore } from '../../stores/ui.store';

export const Topbar: React.FC = () => {
  const activeModule = useUIStore((s) => s.activeModule);
  return (
    <div style={{ height: 38, background: 'var(--arix-bg-surface)', borderBottom: '1px solid var(--arix-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px', WebkitAppRegion: 'drag' } as any}>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--arix-text-secondary)' }}>
        Arix <span style={{ opacity: 0.5 }}>/</span> <span style={{ color: 'var(--arix-text-primary)' }}>{activeModule}</span>
      </div>
      <div style={{ display: 'flex', gap: 6, WebkitAppRegion: 'no-drag' } as any}>
        <button onClick={() => window.electron?.ipcRenderer.send('window:minimize')} style={{ background: 'transparent', border: 'none', color: 'var(--arix-text-secondary)', cursor: 'pointer', padding: '4px 8px' }}>—</button>
        <button onClick={() => window.electron?.ipcRenderer.send('window:maximize')} style={{ background: 'transparent', border: 'none', color: 'var(--arix-text-secondary)', cursor: 'pointer', padding: '4px 8px' }}>□</button>
        <button onClick={() => window.electron?.ipcRenderer.send('window:close')} style={{ background: 'transparent', border: 'none', color: '#f43f5e', cursor: 'pointer', padding: '4px 8px' }}>✕</button>
      </div>
    </div>
  );
};
