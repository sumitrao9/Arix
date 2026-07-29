import React from 'react';
import { DockviewReact, DockviewReadyEvent } from 'dockview-react';
import 'dockview-react/dist/styles/dockview.css';

const components = {
  defaultPanel: () => (
    <div style={{ padding: 24, color: 'var(--arix-text-primary)', height: '100%', background: 'var(--arix-bg)' }}>
      <h2>Workspace Area</h2>
      <p style={{ color: 'var(--arix-text-secondary)' }}>Welcome to Arix Modular Workspace.</p>
    </div>
  )
};

export const DockLayout: React.FC = () => {
  const onReady = (event: DockviewReadyEvent) => {
    event.api.addPanel({ id: 'workspace', component: 'defaultPanel', title: 'Workspace' });
  };
  return (
    <div style={{ flex: 1, height: '100%' }}>
      <DockviewReact components={components} onReady={onReady} className="dockview-theme-abyss" />
    </div>
  );
};
