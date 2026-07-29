import React from 'react';
import { RefreshCw } from 'lucide-react';

export const StatusBar: React.FC = () => {
  return (
    <div style={{ height: 28, background: 'var(--arix-bg-elevated)', borderTop: '1px solid var(--arix-border)', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '0 12px' }}>
      <button 
        onClick={() => window.location.reload()} 
        style={{ background: 'transparent', border: 'none', color: 'var(--arix-text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}
        title="Refresh App"
      >
        <RefreshCw size={14} />
        Refresh
      </button>
    </div>
  );
};
