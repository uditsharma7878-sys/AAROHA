"use client";

import * as React from "react";

const MOTION_STORAGE_KEY = "aaroh_motion_enabled_v1";

interface MotionPreferenceContextValue {
  /** User-controlled toggle from the footer (true = calm motion allowed) */
  userMotionEnabled: boolean;
  setUserMotionEnabled: (enabled: boolean) => void;
  toggleMotion: () => void;
  /** OS prefers-reduced-motion media query */
  osReducedMotion: boolean;
  /** Effective reduced-motion flag: true when OS prefers reduced motion OR user turned motion off */
  reducedMotion: boolean;
}

const MotionPreferenceContext =
  React.createContext<MotionPreferenceContextValue>({
    userMotionEnabled: true,
    setUserMotionEnabled: () => {},
    toggleMotion: () => {},
    osReducedMotion: false,
    reducedMotion: false,
  });

export function MotionPreferenceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [osReducedMotion, setOsReducedMotion] = React.useState(false);
  const [userMotionEnabled, setUserMotionEnabledState] = React.useState(true);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncOs = () => setOsReducedMotion(mq.matches);
    syncOs();
    mq.addEventListener("change", syncOs);

    try {
      const saved = window.localStorage.getItem(MOTION_STORAGE_KEY);
      if (saved === "false") {
        setUserMotionEnabledState(false);
      }
    } catch {
      // Ignore storage access restrictions
    }

    return () => mq.removeEventListener("change", syncOs);
  }, []);

  const setUserMotionEnabled = React.useCallback((enabled: boolean) => {
    setUserMotionEnabledState(enabled);
    try {
      window.localStorage.setItem(
        MOTION_STORAGE_KEY,
        enabled ? "true" : "false"
      );
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleMotion = React.useCallback(() => {
    setUserMotionEnabled(!userMotionEnabled);
  }, [setUserMotionEnabled, userMotionEnabled]);

  const reducedMotion = osReducedMotion || !userMotionEnabled;

  React.useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.dataset.aarohMotion = reducedMotion
        ? "reduced"
        : "calm";
    }
  }, [reducedMotion]);

  return (
    <MotionPreferenceContext.Provider
      value={{
        userMotionEnabled,
        setUserMotionEnabled,
        toggleMotion,
        osReducedMotion,
        reducedMotion,
      }}
    >
      {children}
    </MotionPreferenceContext.Provider>
  );
}

export function useMotionPreference(): MotionPreferenceContextValue {
  return React.useContext(MotionPreferenceContext);
}

export function useReducedMotion(): boolean {
  return React.useContext(MotionPreferenceContext).reducedMotion;
}
