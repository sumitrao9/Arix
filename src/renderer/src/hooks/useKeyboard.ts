import { useEffect } from 'react';
import { useUIStore } from '../stores/ui.store';

export function useKeyboard() {
  const { setCommandPaletteOpen, commandPaletteOpen, setActiveModule } = useUIStore() as any;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
      if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
      }
      if (e.ctrlKey || e.metaKey) {
        if (e.key === '1') setActiveModule('home');
        if (e.key === '2') setActiveModule('browser');
        if (e.key === '3') setActiveModule('files');
        if (e.key === '4') setActiveModule('notes');
        if (e.key === '5') setActiveModule('settings');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandPaletteOpen]);
}
