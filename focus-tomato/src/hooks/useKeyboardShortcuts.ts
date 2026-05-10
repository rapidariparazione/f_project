import { useEffect } from 'react';

type Shortcuts = {
  onStartPause: () => void;
  onReset: () => void;
  onSkip: () => void;
  onAddTask: () => void;
  onMode: (m: 'focus' | 'short' | 'long') => void;
};

export function useKeyboardShortcuts(shortcuts: Shortcuts) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const inInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
      if (inInput) return;

      switch (e.key) {
        case ' ': e.preventDefault(); shortcuts.onStartPause(); break;
        case 'r': case 'R': shortcuts.onReset(); break;
        case 'n': case 'N': shortcuts.onSkip(); break;
        case 't': case 'T': shortcuts.onAddTask(); break;
        case '1': shortcuts.onMode('focus'); break;
        case '2': shortcuts.onMode('short'); break;
        case '3': shortcuts.onMode('long'); break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [shortcuts]);
}
