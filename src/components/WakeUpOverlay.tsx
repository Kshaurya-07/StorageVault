"use client";

/**
 * WakeUpOverlay — Fix 8: cold-start "waking up" UX.
 *
 * Render (free plan) sleeps after ~15 min idle, so the first load can take
 * 30–60 s while the user stares at a blank page. This overlay covers that
 * gap with branded, reassuring feedback instead of a blank screen.
 *
 * Contents of this file (three clearly separated parts):
 *   1. `WakeUpOverlay`        — the overlay itself (fade in/out, rotating
 *                               status lines, self-hides after a max time).
 *   2. `WakeUpProvider` + `useSlowFetchIndicator`
 *                             — tiny context so a *later* slow API call can
 *                               re-show the overlay (fetch > 5 s). No
 *                               global-fetch monkey-patching.
 *   3. `WakeUpGate`           — drop-in wrapper for the root layout: shows
 *                               the overlay on first load and hides it once
 *                               the server proves it is awake
 *                               (first /api/auth/me response) or after a
 *                               fallback timeout, whichever comes first.
 *
 * No new dependencies: animations are pure CSS (Tailwind utilities +
 * one small <style jsx> keyframe block for the indeterminate bar).
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { HardDrive } from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Shared constants                                                   */
/* ------------------------------------------------------------------ */

/** Status lines, cycled every ROTATE_MS while the overlay is visible. */
export const WAKE_UP_MESSAGES = [
  "Warming up your secure vault…",
  "Connecting to your Telegram cloud…",
  "Verifying your session…",
  "Getting your files ready…",
] as const;

/** Shown under the rotating line once the wait runs long. */
export const WAKE_UP_SLOW_MESSAGE =
  "Taking a little longer than usual — thanks for hanging on.";

/** How long one status line stays on screen. */
const ROTATE_MS = 2500;
/** After this long, show the reassuring "taking longer" line. */
const SLOW_AFTER_MS = 15_000;
/** Fade in/out duration (must match the `duration-500` class below). */
const FADE_MS = 500;

/* ================================================================== */
/*  1. WakeUpOverlay                                                   */
/* ================================================================== */

export interface WakeUpOverlayProps {
  /** Show / hide the overlay. Hiding fades out instead of unmounting. */
  visible: boolean;
  /** Overrides the main headline. Defaults to "StorageVault is waking up for you". */
  message?: string;
  /**
   * Safety net: the overlay hides itself after this long even if the
   * parent never sets `visible` to false. Defaults to 60_000 ms.
   * It can never get stuck on screen.
   */
  maxDurationMs?: number;
  /** Called when the max-duration safety net fires. */
  onTimeout?: () => void;
}

export function WakeUpOverlay({
  visible,
  message,
  maxDurationMs = 60_000,
  onTimeout,
}: WakeUpOverlayProps) {
  // `mounted` keeps the overlay in the DOM during the fade-out so the
  // transition can play instead of vanishing abruptly.
  const [mounted, setMounted] = useState(visible);
  const [fadingOut, setFadingOut] = useState(false);
  const [lineIndex, setLineIndex] = useState(0);
  const [isSlow, setIsSlow] = useState(false);
  // Trips once the max-duration timer fires; the overlay then hides
  // itself even if `visible` is still true.
  const [timedOut, setTimedOut] = useState(false);

  const fadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  const shown = visible && !timedOut;

  /* Mount / fade-in when shown; fade-out then unmount when hidden. */
  useEffect(() => {
    if (shown) {
      if (fadeTimer.current) clearTimeout(fadeTimer.current);
      setTimedOut(false);
      setMounted(true);
      setFadingOut(false);
      return;
    }
    if (!mounted) return;
    setFadingOut(true);
    fadeTimer.current = setTimeout(() => setMounted(false), FADE_MS);
    return () => {
      if (fadeTimer.current) clearTimeout(fadeTimer.current);
    };
    // `mounted` intentionally excluded: this effect only reacts to `shown`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  /* Max-duration safety net: never stuck, even if the parent forgets us. */
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      setTimedOut(true);
      onTimeoutRef.current?.();
    }, maxDurationMs);
    return () => clearTimeout(timer);
  }, [visible, maxDurationMs]);

  /* Rotate the status line every ~2.5 s while visible. */
  useEffect(() => {
    if (!shown) return;
    setLineIndex(0);
    const interval = setInterval(
      () => setLineIndex((i) => (i + 1) % WAKE_UP_MESSAGES.length),
      ROTATE_MS,
    );
    return () => clearInterval(interval);
  }, [shown]);

  /* After ~15 s, add the reassuring "taking longer" line. */
  useEffect(() => {
    if (!shown) {
      setIsSlow(false);
      return;
    }
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [shown]);

  if (!mounted) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="StorageVault is waking up"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0a0a0b] px-6 text-center transition-opacity duration-500 ${
        fadingOut ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Branding: icon in a rounded square + wordmark */}
      <div className="relative mb-8 flex items-center justify-center">
        {/* Pulsing ring around the logo */}
        <span
          aria-hidden="true"
          className="absolute inline-flex h-20 w-20 animate-ping rounded-2xl bg-[#ff4d1c] opacity-15 [animation-duration:2s]"
        />
        <span
          aria-hidden="true"
          className="absolute inline-flex h-20 w-20 animate-pulse rounded-2xl border border-[#7a2a15]"
        />
        <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-[#222226] bg-[#121214] shadow-[0_0_40px_rgba(255,77,28,0.12)]">
          <HardDrive className="h-8 w-8 text-[#ff4d1c]" strokeWidth={1.5} />
        </span>
      </div>

      <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#cfcfd4]">
        <span className="text-[#ff4d1c] mr-1.5">▚</span>
        StorageVault
      </p>

      <h1 className="mt-2 text-2xl font-medium tracking-[-0.04em] text-[#f2f0ee] sm:text-3xl">
        {message ?? "StorageVault is waking up for you"}
      </h1>

      {/* Rotating status line — keyed so it cross-fades on change */}
      <p
        key={lineIndex}
        className="mt-3 min-h-[1.5rem] animate-[wakeup-fade-in_0.4s_ease-out] text-sm text-[#7d7d85]"
      >
        {WAKE_UP_MESSAGES[lineIndex]}
      </p>

      {/* Reassuring line, appears after ~15 s */}
      <p
        className={`mt-1 text-sm text-[#7d7d85] transition-opacity duration-500 ${
          isSlow ? "opacity-100" : "opacity-0"
        }`}
      >
        {WAKE_UP_SLOW_MESSAGE}
      </p>

      {/* Loader: thin indeterminate progress bar + bouncing dots */}
      <div className="mt-8 w-56 max-w-full">
        <div className="h-1 w-full overflow-hidden rounded-full bg-[#17171a]">
          <div className="h-full w-1/3 animate-[wakeup-bar_1.4s_ease-in-out_infinite] rounded-full bg-[#ff4d1c]" />
        </div>
        <div className="mt-5 flex items-center justify-center gap-1.5" aria-hidden="true">
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#ff4d1c]" />
          <span
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#7d7d85]"
            style={{ animationDelay: "150ms" }}
          />
          <span
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#7d7d85]"
            style={{ animationDelay: "300ms" }}
          />
        </div>
      </div>

      {/* Keyframes for the indeterminate bar + status-line cross-fade.
          Plain CSS, no dependencies. */}
      <style jsx>{`
        @keyframes wakeup-bar {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(300%);
          }
        }
        @keyframes wakeup-fade-in {
          from {
            opacity: 0;
            transform: translateY(2px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}

export default WakeUpOverlay;

/* ================================================================== */
/*  2. WakeUpProvider + useSlowFetchIndicator                          */
/*                                                                     */
/*  Lets any later API call re-show the overlay when it is slow.      */
/*  Usage (inside a client component wrapped by <WakeUpProvider>):    */
/*                                                                     */
/*    const { withSlowIndicator } = useSlowFetchIndicator();           */
/*    const res = await withSlowIndicator(fetch("/api/files"));        */
/*                                                                     */
/*  If the fetch takes > 5 s the overlay appears; it hides again as   */
/*  soon as the fetch settles (success or failure). Multiple slow      */
/*  fetches in flight keep the overlay up until the last one settles. */
/*  Manual control is also available via showWakeUp / hideWakeUp.     */
/* ================================================================== */

export interface SlowIndicatorOptions {
  /** Show the overlay if the promise hasn't settled after this long. Default 5000 ms. */
  thresholdMs?: number;
  /** Headline shown while this fetch is slow. */
  message?: string;
}

export interface WakeUpContextValue {
  showWakeUp: (message?: string) => void;
  hideWakeUp: () => void;
  /**
   * Wraps a promise (typically a fetch). Shows the overlay if it takes
   * longer than `thresholdMs`, hides it when it settles. The promise
   * itself is returned untouched — same value, same rejection.
   */
  withSlowIndicator: <T>(
    promise: Promise<T>,
    options?: SlowIndicatorOptions,
  ) => Promise<T>;
}

const WakeUpContext = createContext<WakeUpContextValue | null>(null);

export function WakeUpProvider({ children }: { children: ReactNode }) {
  const [overlay, setOverlay] = useState<{ visible: boolean; message?: string }>({
    visible: false,
  });
  // How many slow fetches are currently keeping the overlay up.
  const slowCountRef = useRef(0);

  const showWakeUp = useCallback((message?: string) => {
    setOverlay({ visible: true, message });
  }, []);

  const hideWakeUp = useCallback(() => {
    slowCountRef.current = 0;
    setOverlay({ visible: false, message: undefined });
  }, []);

  const withSlowIndicator = useCallback(
    <T,>(promise: Promise<T>, options: SlowIndicatorOptions = {}): Promise<T> => {
      const thresholdMs = options.thresholdMs ?? 5000;
      let shown = false;
      const timer = setTimeout(() => {
        shown = true;
        slowCountRef.current += 1;
        setOverlay({ visible: true, message: options.message });
      }, thresholdMs);

      const settle = () => {
        clearTimeout(timer);
        if (!shown) return;
        slowCountRef.current = Math.max(0, slowCountRef.current - 1);
        if (slowCountRef.current === 0) {
          setOverlay({ visible: false, message: undefined });
        }
      };

      // Re-throw so callers see the exact same success / failure.
      return promise.then(
        (value) => {
          settle();
          return value;
        },
        (error) => {
          settle();
          throw error;
        },
      );
    },
    [],
  );

  return (
    <WakeUpContext.Provider value={{ showWakeUp, hideWakeUp, withSlowIndicator }}>
      {children}
      <WakeUpOverlay
        visible={overlay.visible}
        message={overlay.message}
        onTimeout={hideWakeUp}
      />
    </WakeUpContext.Provider>
  );
}

/** Access the slow-fetch indicator. Must be used inside <WakeUpProvider>. */
export function useSlowFetchIndicator(): WakeUpContextValue {
  const ctx = useContext(WakeUpContext);
  if (!ctx) {
    throw new Error("useSlowFetchIndicator must be used inside <WakeUpProvider>");
  }
  return ctx;
}

/** Shorter alias for the same hook. */
export const useWakeUp = useSlowFetchIndicator;

/* ================================================================== */
/*  3. WakeUpGate — initial-load wrapper for the root layout           */
/*                                                                     */
/*  Shows the overlay only if the server is slow to answer, and      */
/*  hides it once the server proves it is awake: any HTTP response   */
/*  from the probe counts. A fallback timeout hides it regardless,  */
/*  so a hanging request can never leave the overlay stuck.          */
/*                                                                     */
/*  RACE FIX: the probe and the show-timer share a `settled` flag.   */
/*  When the probe answers fast (warm server), hide() clears the     */
/*  show-timer, so it can never fire later and pop the overlay up   */
/*  on top of an already-loaded page.                                */
/*                                                                     */
/*  Note: no separate `window load` listener is needed — the probe   */
/*  IS the readiness signal. `window load` only tells us the static */
/*  shell arrived, not that the sleeping server is awake.            */
/* ================================================================== */

export interface WakeUpGateProps {
  /** Fallback: hide no matter what after this long. Default 60_000 ms. */
  fallbackMs?: number;
  /** Readiness probe. Default "/api/health" (200, no auth — so public visitors never see a 401 for /api/auth/me in DevTools). */
  checkUrl?: string;
  /**
   * Only show the overlay if the probe hasn't answered after this long.
   * Default 1500 ms — on a warm server the probe answers faster, so the
   * overlay never flashes; on a cold server it appears and reassures.
   */
  showAfterMs?: number;
}

export function WakeUpGate({
  fallbackMs = 60_000,
  checkUrl = "/api/health",
  showAfterMs = 1500,
}: WakeUpGateProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let settled = false;
    let showTimer: ReturnType<typeof setTimeout> | undefined;
    let fallback: ReturnType<typeof setTimeout> | undefined;
    const hide = () => {
      if (cancelled || settled) return;
      settled = true;
      if (showTimer) clearTimeout(showTimer);
      if (fallback) clearTimeout(fallback);
      setVisible(false);
    };
    // Show only if the server is slow to answer — avoids a flash of the
    // overlay on every warm load.
    showTimer = setTimeout(() => {
      if (!cancelled && !settled) setVisible(true);
    }, showAfterMs);
    // Any response proves the server is awake; a network error also
    // hides it — the overlay's own max-duration timer is the backstop
    // either way.
    fetch(checkUrl, { credentials: "same-origin", cache: "no-store" })
      .then(hide)
      .catch(hide);
    fallback = setTimeout(hide, fallbackMs);
    return () => {
      cancelled = true;
      if (showTimer) clearTimeout(showTimer);
      if (fallback) clearTimeout(fallback);
    };
  }, [checkUrl, fallbackMs, showAfterMs]);

  return (
    <WakeUpOverlay
      visible={visible}
      maxDurationMs={fallbackMs}
      onTimeout={() => setVisible(false)}
    />
  );
}
