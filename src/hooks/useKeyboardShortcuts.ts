import { useEffect } from 'react';
import type { BroadcastViewMode } from '../types/election';

interface KeyboardShortcutsOptions {
  enabled: boolean;
  onSelectView: (view: BroadcastViewMode) => void;
  onExtendedProjector: () => void;
  onMirrorFullscreen: () => void;
  onSplitScreen: () => void;
  onFreezeToggle: () => void;
  onUndo: () => void;
  onQuickFinalistVote: (index: number) => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"], [contenteditable=""]'));
}

export function useKeyboardShortcuts(options: KeyboardShortcutsOptions) {
  useEffect(() => {
    if (!options.enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableElement(event.target)) return;

      // Undo: Ctrl+Z / Cmd+Z
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        options.onUndo();
        return;
      }

      // Runoff quick vote: Alt+1 to Alt+5
      if (event.altKey && !event.ctrlKey && !event.metaKey) {
        const digit = Number(event.key);
        if (digit >= 1 && digit <= 5) {
          event.preventDefault();
          options.onQuickFinalistVote(digit - 1);
        }
        return;
      }

      if (event.ctrlKey || event.metaKey || event.altKey) return;

      switch (event.key.toLowerCase()) {
        case '1':
          event.preventDefault();
          options.onSelectView('scoreboard');
          break;
        case '2':
          event.preventDefault();
          options.onSelectView('horserace');
          break;
        case '3':
          event.preventDefault();
          options.onSelectView('tally-cards');
          break;
        case '4':
          event.preventDefault();
          options.onSelectView('recap-table');
          break;
        case 'e':
          event.preventDefault();
          options.onExtendedProjector();
          break;
        case 'f':
          event.preventDefault();
          options.onMirrorFullscreen();
          break;
        case 's':
          event.preventDefault();
          options.onSplitScreen();
          break;
        case 'b':
          event.preventDefault();
          options.onFreezeToggle();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [options]);
}
