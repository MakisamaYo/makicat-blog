"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { getOptimizedImageUrl } from "@/lib/media";
import type { BackgroundScene } from "@/lib/site-settings";

const STORAGE_KEY = "yukilog-backdrop-scene-v1";

export interface BackdropTransition {
  key: number;
  fromScene: BackgroundScene;
  toScene: BackgroundScene;
  originX: number;
  originY: number;
  maxRadius: number;
}

interface BackgroundContextValue {
  backgrounds: BackgroundScene[];
  activeIndex: number;
  activeScene: BackgroundScene;
  userPinned: boolean;
  isSwitching: boolean;
  transition: BackdropTransition | null;
  selectScene: (index: number, origin?: { x: number; y: number }) => void;
  cycleNext: (origin?: { x: number; y: number }) => void;
  preloadScene: (url: string) => void;
  refreshBackgrounds: () => Promise<void>;
}

const FALLBACK_SCENE: BackgroundScene = {
  id: "bg-ice-water",
  title: "冰晶水昼",
  subtitle: "Ice Crystal Pool",
  url: "/images/ice-water-day.jpg",
  focalPoint: "50% 28%",
};

const BackgroundContext = createContext<BackgroundContextValue>({
  backgrounds: [FALLBACK_SCENE],
  activeIndex: 0,
  activeScene: FALLBACK_SCENE,
  userPinned: false,
  isSwitching: false,
  transition: null,
  selectScene: () => {},
  cycleNext: () => {},
  preloadScene: () => {},
  refreshBackgrounds: async () => {},
});

const decodedUrlCache = new Set<string>();

function preloadOptimizedBackdrop(url: string): Promise<void> {
  if (typeof window === "undefined" || !url) return Promise.resolve();
  const targetUrl = getOptimizedImageUrl(url, 1600, 82);
  if (!targetUrl || decodedUrlCache.has(targetUrl)) return Promise.resolve();

  return new Promise((resolve) => {
    const img = new window.Image();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      decodedUrlCache.add(targetUrl);
      resolve();
    };
    const timer = window.setTimeout(finish, 1400);
    img.onload = () => {
      window.clearTimeout(timer);
      if (typeof img.decode === "function") {
        img.decode().catch(() => {}).finally(finish);
      } else {
        finish();
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      finish();
    };
    img.decoding = "async";
    img.src = targetUrl;
  });
}

export function BackgroundProvider({
  initialBackgrounds,
  children,
}: {
  initialBackgrounds: BackgroundScene[];
  children: React.ReactNode;
}) {
  const safeInitial =
    initialBackgrounds && initialBackgrounds.length > 0
      ? initialBackgrounds
      : [FALLBACK_SCENE];

  const [backgrounds, setBackgrounds] =
    useState<BackgroundScene[]>(safeInitial);
  const [activeIndex, setActiveIndex] = useState(0);
  const [userPinned, setUserPinned] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [transition, setTransition] = useState<BackdropTransition | null>(null);

  const activeIndexRef = useRef(0);
  const userPinnedRef = useRef(false);
  const backgroundsRef = useRef(backgrounds);
  const switchTimerRef = useRef<number | null>(null);
  const switchSeqRef = useRef(0);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    userPinnedRef.current = userPinned;
  }, [userPinned]);

  useEffect(() => {
    backgroundsRef.current = backgrounds;
  }, [backgrounds]);

  // Restore saved scene ID on mount (SSR-safe)
  useEffect(() => {
    try {
      const savedId = window.localStorage.getItem(STORAGE_KEY);
      if (savedId) {
        const idx = backgroundsRef.current.findIndex((b) => b.id === savedId);
        if (idx >= 0) {
          setActiveIndex(idx);
          activeIndexRef.current = idx;
          setUserPinned(true);
          userPinnedRef.current = true;
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Passively warm the next scene after mount so the very first click is instant
  useEffect(() => {
    if (backgrounds.length < 2) return;
    const nextIdx = (activeIndex + 1) % backgrounds.length;
    const nextUrl = backgrounds[nextIdx]?.url;
    if (!nextUrl) return;
    const id = window.setTimeout(() => {
      void preloadOptimizedBackdrop(nextUrl);
    }, 900);
    return () => window.clearTimeout(id);
  }, [activeIndex, backgrounds]);

  const refreshBackgrounds = useCallback(async () => {
    try {
      const res = await fetch("/api/backgrounds", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        backgrounds?: BackgroundScene[];
      };
      if (data.ok && Array.isArray(data.backgrounds) && data.backgrounds.length > 0) {
        const nextList = data.backgrounds;
        setBackgrounds(nextList);
        backgroundsRef.current = nextList;

        let savedId: string | null = null;
        try {
          savedId = window.localStorage.getItem(STORAGE_KEY);
        } catch {
          savedId = null;
        }
        const currentId =
          savedId || nextList[activeIndexRef.current]?.id || nextList[0].id;
        const foundIdx = nextList.findIndex((b) => b.id === currentId);
        const clamped = foundIdx >= 0 ? foundIdx : 0;
        setActiveIndex(clamped);
        activeIndexRef.current = clamped;
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  // Sync live when Admin updates site settings/backgrounds
  useEffect(() => {
    const onUpdated = () => {
      void refreshBackgrounds();
    };
    window.addEventListener("yukilog:backgrounds-updated", onUpdated);
    return () => {
      window.removeEventListener("yukilog:backgrounds-updated", onUpdated);
    };
  }, [refreshBackgrounds]);

  useEffect(() => {
    return () => {
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
      }
    };
  }, []);

  const preloadScene = useCallback((url: string) => {
    void preloadOptimizedBackdrop(url);
  }, []);

  const selectScene = useCallback(
    (rawIndex: number, origin?: { x: number; y: number }) => {
      const list = backgroundsRef.current;
      if (list.length === 0) return;

      const targetIdx = ((rawIndex % list.length) + list.length) % list.length;
      const currIdx = Math.min(activeIndexRef.current, list.length - 1);
      const fromScene = list[currIdx] || FALLBACK_SCENE;
      const toScene = list[targetIdx] || FALLBACK_SCENE;

      const wasPinned = userPinnedRef.current;
      setUserPinned(true);
      userPinnedRef.current = true;
      try {
        window.localStorage.setItem(STORAGE_KEY, toScene.id);
      } catch {
        // ignore storage errors
      }

      if (targetIdx === currIdx && wasPinned) {
        // Still dispatch a subtle sparkle burst if user taps the active scene
        if (origin) {
          window.dispatchEvent(
            new CustomEvent("yukilog:backdrop-ripple", { detail: origin })
          );
        }
        return;
      }

      const seq = ++switchSeqRef.current;
      setIsSwitching(true);

      void preloadOptimizedBackdrop(toScene.url).then(() => {
        if (seq !== switchSeqRef.current) return;

        const vw = window.innerWidth || 1280;
        const vh = window.innerHeight || 800;
        const ox = origin ? Math.round(origin.x) : Math.round(vw * 0.78);
        const oy = origin ? Math.round(origin.y) : Math.round(vh * 0.34);
        const maxRadius =
          Math.ceil(Math.hypot(Math.max(ox, vw - ox), Math.max(oy, vh - oy))) +
          120;

        const prefersReduced =
          window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ??
          false;

        window.dispatchEvent(
          new CustomEvent("yukilog:backdrop-ripple", {
            detail: { x: ox, y: oy },
          })
        );

        if (prefersReduced) {
          setActiveIndex(targetIdx);
          activeIndexRef.current = targetIdx;
          setTransition(null);
          setIsSwitching(false);
          return;
        }

        if (switchTimerRef.current !== null) {
          window.clearTimeout(switchTimerRef.current);
        }

        setTransition({
          key: Date.now(),
          fromScene,
          toScene,
          originX: ox,
          originY: oy,
          maxRadius,
        });

        switchTimerRef.current = window.setTimeout(() => {
          setActiveIndex(targetIdx);
          activeIndexRef.current = targetIdx;
          setTransition(null);
          setIsSwitching(false);
          switchTimerRef.current = null;
        }, 860);
      });
    },
    [userPinned]
  );

  const cycleNext = useCallback(
    (origin?: { x: number; y: number }) => {
      const list = backgroundsRef.current;
      if (list.length === 0) return;
      const nextIdx = (activeIndexRef.current + 1) % list.length;
      selectScene(nextIdx, origin);
    },
    [selectScene]
  );

  const safeIndex = Math.min(activeIndex, Math.max(0, backgrounds.length - 1));
  const activeScene = backgrounds[safeIndex] || FALLBACK_SCENE;

  return (
    <BackgroundContext.Provider
      value={{
        backgrounds,
        activeIndex: safeIndex,
        activeScene,
        userPinned,
        isSwitching,
        transition,
        selectScene,
        cycleNext,
        preloadScene,
        refreshBackgrounds,
      }}
    >
      {children}
    </BackgroundContext.Provider>
  );
}

export function useBackground() {
  return useContext(BackgroundContext);
}
