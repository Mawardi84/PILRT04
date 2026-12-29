import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BROADCAST_CHANNEL_NAME,
  STORAGE_KEY,
} from '../constants/electionRules';
import type { ElectionState } from '../types/election';
import { sanitizeElectionState } from '../utils/storage';

export type ProjectorConnectionStatus = 'connected' | 'frozen' | 'disconnected';

interface SyncPayload {
  source: 'operator' | 'projector';
  kind: 'STATE_SYNC' | 'REQUEST_SYNC' | 'PING' | 'PONG';
  state?: ElectionState;
}

export function isProjectorQueryActive(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('view') === 'projector';
  } catch {
    return false;
  }
}

export function buildProjectorUrl(cloudSessionId?: string | null): string {
  const url = new URL(window.location.href);
  url.searchParams.set('view', 'projector');
  if (cloudSessionId) {
    url.searchParams.set('session', cloudSessionId);
  } else {
    url.searchParams.delete('session');
  }
  return url.toString();
}

export function useProjectorSync(
  state: ElectionState,
  onExternalState: (nextState: ElectionState) => void,
  isProjectorView: boolean
) {
  const [splitScreenActive, setSplitScreenActive] = useState(false);
  const [popupBlocked, setPopupBlocked] = useState(false);
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [frozenSnapshot, setFrozenSnapshot] = useState<ElectionState | null>(null);
  const [receivedLocalSync, setReceivedLocalSync] = useState(false);

  const popupRef = useRef<Window | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const latestStateRef = useRef<ElectionState>(state);
  latestStateRef.current = state;

  const receivedLocalSyncRef = useRef(false);

  // Manage Freeze/Hold buffer
  useEffect(() => {
    if (state.projector.isFrozen) {
      setFrozenSnapshot((prev) => prev ?? state);
    } else {
      setFrozenSnapshot(null);
    }
  }, [state.projector.isFrozen, state]);

  const effectiveProjectorState =
    state.projector.isFrozen && frozenSnapshot ? frozenSnapshot : state;

  // Setup reliable bidirectional 3-layer sync: BroadcastChannel + window.postMessage + localStorage storage event
  useEffect(() => {
    const sendOperatorState = (targetWindow?: Window | null) => {
      const syncMsg: SyncPayload = {
        source: 'operator',
        kind: 'STATE_SYNC',
        state: latestStateRef.current,
      };
      try {
        channelRef.current?.postMessage(syncMsg);
      } catch {
        // Ignore BroadcastChannel errors
      }
      try {
        if (targetWindow && !targetWindow.closed) {
          targetWindow.postMessage(syncMsg, window.location.origin);
        }
      } catch {
        // Ignore postMessage errors
      }
      try {
        if (popupRef.current && !popupRef.current.closed && popupRef.current !== targetWindow) {
          popupRef.current.postMessage(syncMsg, window.location.origin);
        }
      } catch {
        // Ignore postMessage errors
      }
    };

    const requestFromProjector = () => {
      const reqMsg: SyncPayload = {
        source: 'projector',
        kind: 'REQUEST_SYNC',
      };
      try {
        channelRef.current?.postMessage(reqMsg);
      } catch {
        // Ignore BroadcastChannel errors
      }
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(reqMsg, window.location.origin);
        }
      } catch {
        // Ignore cross-window access issue
      }
    };

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        channelRef.current = channel;
        channel.onmessage = (event: MessageEvent<SyncPayload>) => {
          const data = event.data;
          if (!data || typeof data !== 'object') return;
          if (isProjectorView && data.source === 'operator') {
            if (data.kind === 'STATE_SYNC' && data.state) {
              receivedLocalSyncRef.current = true;
              setReceivedLocalSync(true);
              onExternalState(sanitizeElectionState(data.state));
            } else if (data.kind === 'PING') {
              channel?.postMessage({ source: 'projector', kind: 'PONG' } satisfies SyncPayload);
              requestFromProjector();
            }
          } else if (!isProjectorView && data.source === 'projector') {
            if (
              data.kind === 'PONG' ||
              data.kind === 'PING' ||
              data.kind === 'REQUEST_SYNC'
            ) {
              setRemoteConnected(true);
              // Immediately reply with full current state so freshly opened or reloaded projectors never miss votes
              sendOperatorState(popupRef.current);
            }
          }
        };
      }
    } catch {
      // Ignore environments without BroadcastChannel
    }

    const handleMessage = (event: MessageEvent<SyncPayload>) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (
        isProjectorView &&
        data.source === 'operator' &&
        data.kind === 'STATE_SYNC' &&
        data.state
      ) {
        receivedLocalSyncRef.current = true;
        setReceivedLocalSync(true);
        onExternalState(sanitizeElectionState(data.state));
      } else if (!isProjectorView && data.source === 'projector') {
        setRemoteConnected(true);
        const replyWin =
          event.source && 'postMessage' in event.source
            ? (event.source as Window)
            : popupRef.current;
        sendOperatorState(replyWin);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      if (isProjectorView) {
        try {
          const parsed: unknown = JSON.parse(event.newValue);
          receivedLocalSyncRef.current = true;
          setReceivedLocalSync(true);
          onExternalState(sanitizeElectionState(parsed));
        } catch {
          // Ignore invalid JSON
        }
      }
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('storage', handleStorage);

    const retryTimers: number[] = [];
    if (isProjectorView) {
      // Immediately ask operator for latest live state (and retry twice during cold load)
      requestFromProjector();
      retryTimers.push(
        window.setTimeout(() => {
          if (!receivedLocalSyncRef.current) requestFromProjector();
        }, 350),
        window.setTimeout(() => {
          if (!receivedLocalSyncRef.current) requestFromProjector();
        }, 1200)
      );
    }

    return () => {
      retryTimers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('storage', handleStorage);
      try {
        channel?.close();
      } catch {
        // Ignore close errors
      }
      channelRef.current = null;
    };
  }, [isProjectorView, onExternalState]);

  // Broadcast operator state changes across BroadcastChannel and postMessage
  useEffect(() => {
    if (isProjectorView) return;
    const payload: SyncPayload = {
      source: 'operator',
      kind: 'STATE_SYNC',
      state,
    };
    try {
      channelRef.current?.postMessage(payload);
    } catch {
      // Ignore BroadcastChannel errors
    }
    try {
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.postMessage(payload, window.location.origin);
      } else if (popupRef.current && popupRef.current.closed) {
        popupRef.current = null;
        setRemoteConnected(false);
      }
    } catch {
      // Ignore postMessage errors
    }
  }, [state, isProjectorView]);

  // Periodic connection check for popup window
  useEffect(() => {
    if (isProjectorView) return;
    const timer = window.setInterval(() => {
      if (popupRef.current && popupRef.current.closed) {
        popupRef.current = null;
        setRemoteConnected(false);
      }
    }, 1500);
    return () => window.clearInterval(timer);
  }, [isProjectorView]);

  const openExtendedProjector = useCallback(async (cloudSessionId?: string | null) => {
    setPopupBlocked(false);
    let features = 'width=1280,height=720,menubar=no,toolbar=no,location=no,status=no';

    try {
      if (typeof window.getScreenDetails === 'function') {
        const details = await window.getScreenDetails();
        const secondary =
          details.screens.find((s) => !s.isPrimary) ??
          details.screens.find((s) => s !== details.currentScreen);
        if (secondary) {
          features = `left=${secondary.availLeft},top=${secondary.availTop},width=${secondary.availWidth},height=${secondary.availHeight},menubar=no,toolbar=no,location=no,status=no`;
        }
      }
    } catch {
      // Permission denied or unsupported Window Management API; fallback gracefully
    }

    try {
      const targetUrl = buildProjectorUrl(cloudSessionId);
      const win = window.open(targetUrl, 'pilrt04_projector_window', features);
      if (!win) {
        setPopupBlocked(true);
        return;
      }
      popupRef.current = win;
      setRemoteConnected(true);
      win.focus();

      // Send current state multiple times across cold popup boot window
      for (const delay of [250, 750, 1500, 2600]) {
        window.setTimeout(() => {
          try {
            if (!win.closed) {
              win.postMessage(
                {
                  source: 'operator',
                  kind: 'STATE_SYNC',
                  state: latestStateRef.current,
                } satisfies SyncPayload,
                window.location.origin
              );
            }
          } catch {
            // Ignore delayed postMessage failure
          }
        }, delay);
      }
    } catch {
      setPopupBlocked(true);
    }
  }, []);

  const toggleSplitScreen = useCallback(() => {
    setPopupBlocked(false);
    setSplitScreenActive((prev) => !prev);
  }, []);

  const enterMirrorFullscreen = useCallback((el?: HTMLElement | null): Promise<boolean> => {
    const target = el ?? document.documentElement;
    try {
      if (document.fullscreenElement) {
        return Promise.resolve(true);
      }
      if (typeof target.requestFullscreen === 'function') {
        const result = target.requestFullscreen();
        if (result && typeof result.then === 'function') {
          return result
            .then(() => true)
            .catch(() => false);
        }
        return Promise.resolve(true);
      }
      // WebKit / Safari prefix fallback
      const anyTarget = target as HTMLElement & {
        webkitRequestFullscreen?: () => void;
      };
      if (typeof anyTarget.webkitRequestFullscreen === 'function') {
        anyTarget.webkitRequestFullscreen();
        return Promise.resolve(true);
      }
      return Promise.resolve(false);
    } catch {
      return Promise.resolve(false);
    }
  }, []);

  const connectionStatus: ProjectorConnectionStatus = state.projector.isFrozen
    ? 'frozen'
    : remoteConnected || splitScreenActive
      ? 'connected'
      : 'disconnected';

  return {
    effectiveProjectorState,
    receivedLocalSync,
    splitScreenActive,
    setSplitScreenActive,
    toggleSplitScreen,
    openExtendedProjector,
    enterMirrorFullscreen,
    popupBlocked,
    dismissPopupBlocked: () => setPopupBlocked(false),
    connectionStatus,
  };
}
