import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type { ElectionState } from '../types/election';
import {
  buildLiveSessionPayload,
  buildLiveShareUrl,
  generateLiveSessionId,
  getLivePayloadFingerprint,
  isValidLiveSessionId,
  LIVE_BROADCAST_ENABLED_KEY,
  LIVE_SESSION_STORAGE_KEY,
  type LiveSessionData,
} from '../utils/liveSnapshot';
import {
  formatAuthErrorMessage,
  isAdminEmail,
} from '../utils/security';
import type { TallySummary } from '../utils/tally';

export type LivePublishStatus =
  | 'idle'
  | 'auth_required'
  | 'syncing'
  | 'live'
  | 'paused'
  | 'error';

export type LiveViewerStatus =
  | 'loading'
  | 'connected'
  | 'not_found'
  | 'invalid_id'
  | 'error';

export interface LiveSessionDoc extends LiveSessionData {
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

function loadStoredSessionId(): string {
  try {
    const saved = window.localStorage.getItem(LIVE_SESSION_STORAGE_KEY);
    if (isValidLiveSessionId(saved)) return saved;
  } catch {
    // Ignore storage access errors
  }
  const fresh = generateLiveSessionId();
  try {
    window.localStorage.setItem(LIVE_SESSION_STORAGE_KEY, fresh);
  } catch {
    // Ignore storage access errors
  }
  return fresh;
}

function loadStoredBroadcastEnabled(): boolean {
  try {
    return window.localStorage.getItem(LIVE_BROADCAST_ENABLED_KEY) === 'true';
  } catch {
    return false;
  }
}

function isQuotaMessage(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.toLowerCase().includes('quota exceeded');
}

export function useLiveBroadcastPublisher(
  state: ElectionState,
  summary: TallySummary,
  disabled: boolean
) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<'checking' | 'authorized' | 'denied'>('checking');

  const [sessionId, setSessionId] = useState<string>(() => loadStoredSessionId());
  const [broadcastEnabled, setBroadcastEnabled] = useState<boolean>(() =>
    loadStoredBroadcastEnabled()
  );
  const [publishStatus, setPublishStatus] = useState<LivePublishStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const docKnownStateRef = useRef<{
    sessionId: string;
    exists: boolean;
    isLocked: boolean;
    ownerId: string;
  } | null>(null);
  const lastFingerprintRef = useRef<string>('');
  const debounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!authReady) {
      setAdminStatus('checking');
      return () => {
        cancelled = true;
      };
    }
    if (!user || !user.emailVerified) {
      setAdminStatus('denied');
      return () => {
        cancelled = true;
      };
    }
    if (isAdminEmail(user.email, user.emailVerified)) {
      setAdminStatus('authorized');
      return () => {
        cancelled = true;
      };
    }
    setAdminStatus('checking');
    void getDoc(doc(db, 'admins', user.uid))
      .then((snap) => {
        if (!cancelled) {
          setAdminStatus(snap.exists() ? 'authorized' : 'denied');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAdminStatus('denied');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const persistSessionId = useCallback((nextId: string) => {
    setSessionId(nextId);
    docKnownStateRef.current = null;
    lastFingerprintRef.current = '';
    try {
      window.localStorage.setItem(LIVE_SESSION_STORAGE_KEY, nextId);
    } catch {
      // Ignore storage failure
    }
  }, []);

  const setEnabled = useCallback((enabled: boolean) => {
    setBroadcastEnabled(enabled);
    lastFingerprintRef.current = '';
    try {
      window.localStorage.setItem(
        LIVE_BROADCAST_ENABLED_KEY,
        enabled ? 'true' : 'false'
      );
    } catch {
      // Ignore storage failure
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const friendly = formatAuthErrorMessage(error, window.location.hostname);
      if (friendly) {
        setAuthError(friendly);
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      if (broadcastEnabled) {
        setEnabled(false);
      }
      await signOut(auth);
      setPublishStatus('idle');
    } catch {
      setAuthError('Gagal keluar dari akun Google.');
    } finally {
      setAuthBusy(false);
    }
  }, [broadcastEnabled, setEnabled]);

  const regenerateSessionId = useCallback(() => {
    const fresh = generateLiveSessionId();
    persistSessionId(fresh);
    setLastSyncedAt(null);
    setSyncError(null);
  }, [persistSessionId]);

  const publishSnapshot = useCallback(
    async (activeFlag: boolean) => {
      if (disabled || !authReady) return;
      const currentUser = user;
      if (!currentUser || !currentUser.emailVerified || adminStatus !== 'authorized') {
        setPublishStatus(activeFlag ? 'auth_required' : 'idle');
        return;
      }

      const targetSessionId = sessionId;
      const payload = buildLiveSessionPayload(
        currentUser.uid,
        state,
        summary,
        activeFlag
      );
      const fingerprint = getLivePayloadFingerprint(payload);
      if (fingerprint === lastFingerprintRef.current) {
        return;
      }

      setPublishStatus('syncing');
      setSyncError(null);
      const path = `liveSessions/${targetSessionId}`;
      const ref = doc(db, 'liveSessions', targetSessionId);

      try {
        let known = docKnownStateRef.current;
        if (!known || known.sessionId !== targetSessionId) {
          const snap = await getDoc(ref);
          if (snap.exists()) {
            const existingData = snap.data() as Partial<LiveSessionData>;
            if (
              existingData.ownerId &&
              existingData.ownerId !== currentUser.uid &&
              !isAdminEmail(currentUser.email, currentUser.emailVerified)
            ) {
              // Claim a new private session ID owned by the current operator.
              const fresh = generateLiveSessionId();
              persistSessionId(fresh);
              return;
            }
            known = {
              sessionId: targetSessionId,
              exists: true,
              isLocked: Boolean(existingData.isLocked),
              ownerId: existingData.ownerId ?? currentUser.uid,
            };
          } else {
            known = {
              sessionId: targetSessionId,
              exists: false,
              isLocked: false,
              ownerId: currentUser.uid,
            };
          }
          docKnownStateRef.current = known;
        }

        if (!known.exists) {
          await setDoc(ref, {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          docKnownStateRef.current = {
            sessionId: targetSessionId,
            exists: true,
            isLocked: payload.isLocked,
            ownerId: currentUser.uid,
          };
        } else if (
          known.isLocked &&
          !isAdminEmail(currentUser.email, currentUser.emailVerified)
        ) {
          // Respect Terminal State Locking: non-admin owner may only update display controls.
          await updateDoc(ref, {
            sessionActive: payload.sessionActive,
            isFrozen: payload.isFrozen,
            breakingBannerText: payload.breakingBannerText,
            breakingBannerActive: payload.breakingBannerActive,
            theme: payload.theme,
            updatedAt: serverTimestamp(),
          });
        } else {
          const { ownerId: _ignoredOwner, ...mutableFields } = payload;
          void _ignoredOwner;
          await updateDoc(ref, {
            ...mutableFields,
            updatedAt: serverTimestamp(),
          });
          docKnownStateRef.current = {
            ...known,
            isLocked: payload.isLocked,
          };
        }

        lastFingerprintRef.current = fingerprint;
        setLastSyncedAt(Date.now());
        setPublishStatus(activeFlag ? 'live' : 'paused');
      } catch (error) {
        try {
          handleFirestoreError(
            error,
            docKnownStateRef.current?.exists
              ? OperationType.UPDATE
              : OperationType.CREATE,
            path
          );
        } catch (wrapped) {
          setPublishStatus('error');
          if (isQuotaMessage(error)) {
            setSyncError(
              'Kuota harian siaran cloud tercapai. Siaran akan kembali aktif besok (tengah malam waktu Pasifik).'
            );
          } else {
            const detail =
              wrapped instanceof Error ? wrapped.message : 'Gagal menyinkronkan.';
            console.warn(detail);
            setSyncError('Gagal mengirim pembaruan live. Periksa koneksi internet Anda.');
          }
        }
      }
    },
    [adminStatus, authReady, disabled, persistSessionId, sessionId, state, summary, user]
  );

  // Sync automatically whenever state changes while broadcast is enabled.
  useEffect(() => {
    if (disabled || !authReady) return;
    if (!broadcastEnabled) {
      if (
        docKnownStateRef.current?.exists &&
        user?.emailVerified &&
        adminStatus === 'authorized'
      ) {
        void publishSnapshot(false);
      } else {
        setPublishStatus('idle');
      }
      return;
    }

    if (!user || !user.emailVerified || adminStatus !== 'authorized') {
      setPublishStatus('auth_required');
      return;
    }

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    const immediate =
      state.projector.isFrozen ||
      state.tieResolution.isLocked ||
      !lastFingerprintRef.current;

    if (immediate) {
      void publishSnapshot(true);
    } else {
      debounceTimerRef.current = window.setTimeout(() => {
        void publishSnapshot(true);
      }, 950);
    }

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [
    adminStatus,
    authReady,
    broadcastEnabled,
    disabled,
    publishSnapshot,
    state.projector.isFrozen,
    state.tieResolution.isLocked,
    state,
    user,
  ]);

  const shareUrl = useMemo(() => buildLiveShareUrl(sessionId), [sessionId]);

  const forceSyncNow = useCallback(() => {
    lastFingerprintRef.current = '';
    void publishSnapshot(broadcastEnabled);
  }, [broadcastEnabled, publishSnapshot]);

  return {
    authReady,
    user,
    adminStatus,
    authBusy,
    authError,
    sessionId,
    shareUrl,
    broadcastEnabled,
    setBroadcastEnabled: setEnabled,
    publishStatus,
    lastSyncedAt,
    syncError,
    signInWithGoogle,
    signOutUser,
    regenerateSessionId,
    forceSyncNow,
  };
}

export function useLiveSessionViewer(sessionId: string | null) {
  const [status, setStatus] = useState<LiveViewerStatus>(
    sessionId ? 'loading' : 'invalid_id'
  );
  const [session, setSession] = useState<LiveSessionDoc | null>(null);
  const [lastReceivedAt, setLastReceivedAt] = useState<number | null>(null);

  useEffect(() => {
    if (!sessionId || !isValidLiveSessionId(sessionId)) {
      setStatus('invalid_id');
      setSession(null);
      return;
    }

    setStatus('loading');
    const path = `liveSessions/${sessionId}`;
    const ref = doc(db, 'liveSessions', sessionId);

    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          setSession(null);
          setStatus('not_found');
          return;
        }
        setSession(snap.data() as LiveSessionDoc);
        setLastReceivedAt(Date.now());
        setStatus('connected');
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, path);
        } catch {
          setStatus('error');
        }
      }
    );

    return unsubscribe;
  }, [sessionId]);

  return { status, session, lastReceivedAt };
}
