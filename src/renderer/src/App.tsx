import { Topbar } from './components/layout/Topbar';
import { Sidebar } from './components/layout/Sidebar';
import { DockLayout } from './components/layout/DockLayout';
import { CommandPalette } from './components/shared/CommandPalette';
import { StatusBar } from './components/layout/StatusBar';
import { useKeyboard } from './hooks/useKeyboard';
import './styles/tokens.css';

export default function App() {
  useKeyboard();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--arix-bg)', overflow: 'hidden' }}>
      <CommandPalette />
      <Topbar />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Sidebar />
        <DockLayout />
      </div>
      <StatusBar />
    </div>
  );
}
