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
export const BACKDROP_FULL_WIDTH = 2560;
export const BACKDROP_FULL_QUALITY = 92;
export const BACKDROP_THUMB_WIDTH = 320;
export const BACKDROP_THUMB_QUALITY = 80;

export interface BackdropTransition {
  key: number;
  fromScene: BackgroundScene;
  toScene: BackgroundScene;
  toIndex: number;
  originX: number;
  originY: number;
  maxRadius: number;
}

interface BackgroundContextValue {
  backgrounds: BackgroundScene[];
  activeIndex: number;
  activeScene: BackgroundScene;
  /** Updates immediately when a switch begins so UI stays in lockstep with the iris wave */
  displayIndex: number;
  displayScene: BackgroundScene;
  userPinned: boolean;
  isSwitching: boolean;
  loadingSceneId: string | null;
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
  displayIndex: 0,
  displayScene: FALLBACK_SCENE,
  userPinned: false,
  isSwitching: false,
  loadingSceneId: null,
  transition: null,
  selectScene: () => {},
  cycleNext: () => {},
  preloadScene: () => {},
  refreshBackgrounds: async () => {},
});

/**
 * Strong in-memory cache of decoded HTMLImageElement instances so the browser
 * keeps decoded WebP bitmaps hot and never stalls or re-decodes during switches.
 */
const MAX_CACHED_IMAGES = 36;
const decodedImages = new Map<string, HTMLImageElement>();
const inflightLoads = new Map<string, Promise<boolean>>();

function retainDecodedImage(url: string, img: HTMLImageElement) {
  if (decodedImages.has(url)) decodedImages.delete(url);
  decodedImages.set(url, img);
  if (decodedImages.size > MAX_CACHED_IMAGES) {
    const oldest = decodedImages.keys().next().value;
    if (oldest) decodedImages.delete(oldest);
  }
}

export function isBackdropUrlReady(url: string): boolean {
  return Boolean(url && decodedImages.has(url));
}

function loadAndDecodeImage(
  optimizedUrl: string,
  timeoutMs = 7000
): Promise<boolean> {
  if (typeof window === "undefined" || !optimizedUrl) {
    return Promise.resolve(false);
  }
  if (decodedImages.has(optimizedUrl)) {
    return Promise.resolve(true);
  }
  const existing = inflightLoads.get(optimizedUrl);
  if (existing) return existing;

  const promise = new Promise<boolean>((resolve) => {
    const img = new window.Image();
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      inflightLoads.delete(optimizedUrl);
      if (ok) retainDecodedImage(optimizedUrl, img);
      resolve(ok);
    };

    const timer = window.setTimeout(() => finish(false), timeoutMs);
    img.onload = () => {
      window.clearTimeout(timer);
      if (typeof img.decode === "function") {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(true));
      } else {
        finish(true);
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      finish(false);
    };
    img.decoding = "async";
    img.src = optimizedUrl;
  });

  inflightLoads.set(optimizedUrl, promise);
  return promise;
}

function warmSceneAssets(rawUrl: string): Promise<boolean> {
  if (!rawUrl) return Promise.resolve(false);
  const fullUrl = getOptimizedImageUrl(
    rawUrl,
    BACKDROP_FULL_WIDTH,
    BACKDROP_FULL_QUALITY
  );
  const thumbUrl = getOptimizedImageUrl(
    rawUrl,
    BACKDROP_THUMB_WIDTH,
    BACKDROP_THUMB_QUALITY
  );
  // Warm both the 320px viewfinder thumb and the 1280px fullscreen WebP in parallel
  void loadAndDecodeImage(thumbUrl, 5000);
  return loadAndDecodeImage(fullUrl, 7000);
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
  const [loadingSceneId, setLoadingSceneId] = useState<string | null>(null);
  const [transition, setTransition] = useState<BackdropTransition | null>(null);

  const activeIndexRef = useRef(0);
  const displayIndexRef = useRef(0);
  const userPinnedRef = useRef(false);
  const backgroundsRef = useRef(backgrounds);
  const transitionRef = useRef<BackdropTransition | null>(null);
  const switchTimerRef = useRef<number | null>(null);
  const switchSeqRef = useRef(0);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    transitionRef.current = transition;
    displayIndexRef.current = transition ? transition.toIndex : activeIndex;
  }, [transition, activeIndex]);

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
          displayIndexRef.current = idx;
          setUserPinned(true);
          userPinnedRef.current = true;
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Proactive 2-concurrency background preloader for ALL scenes (thumbs first, then fullscreen 1280px)
  // Staggered slightly after mount so it never competes with first-paint Hero assets.
  useEffect(() => {
    if (backgrounds.length === 0) return;
    let cancelled = false;

    const timer = window.setTimeout(() => {
      if (cancelled) return;

      // Build priority order starting from activeIndex, then next, then rest
      const total = backgrounds.length;
      const start = Math.min(activeIndexRef.current, total - 1);
      const ordered: BackgroundScene[] = [];
      for (let offset = 0; offset < total; offset++) {
        ordered.push(backgrounds[(start + offset) % total]);
      }

      // Queue: all tiny 320px thumbs first (~8KB each), then 1280px fullscreen WebP backdrops
      const queue: string[] = [
        ...ordered.map((b) =>
          getOptimizedImageUrl(
            b.url,
            BACKDROP_THUMB_WIDTH,
            BACKDROP_THUMB_QUALITY
          )
        ),
        ...ordered.map((b) =>
          getOptimizedImageUrl(
            b.url,
            BACKDROP_FULL_WIDTH,
            BACKDROP_FULL_QUALITY
          )
        ),
      ].filter((u) => Boolean(u) && !decodedImages.has(u));

      let cursor = 0;
      const runWorker = async () => {
        while (!cancelled && cursor < queue.length) {
          const url = queue[cursor++];
          if (!url || decodedImages.has(url)) continue;
          await loadAndDecodeImage(url, 8000);
        }
      };

      const concurrency = Math.min(2, queue.length);
      for (let w = 0; w < concurrency; w++) {
        void runWorker();
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [backgrounds]);

  const refreshBackgrounds = useCallback(async () => {
    try {
      const res = await fetch("/api/backgrounds", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        backgrounds?: BackgroundScene[];
      };
      if (
        data.ok &&
        Array.isArray(data.backgrounds) &&
        data.backgrounds.length > 0
      ) {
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
        displayIndexRef.current = clamped;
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
    void warmSceneAssets(url);
  }, []);

  const launchTransition = useCallback(
    (
      fromScene: BackgroundScene,
      toScene: BackgroundScene,
      targetIdx: number,
      origin?: { x: number; y: number }
    ) => {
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

      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
        switchTimerRef.current = null;
      }

      if (prefersReduced) {
        setActiveIndex(targetIdx);
        activeIndexRef.current = targetIdx;
        displayIndexRef.current = targetIdx;
        setTransition(null);
        transitionRef.current = null;
        setIsSwitching(false);
        return;
      }

      const nextTransition: BackdropTransition = {
        key: Date.now() + Math.random(),
        fromScene,
        toScene,
        toIndex: targetIdx,
        originX: ox,
        originY: oy,
        maxRadius,
      };
      setTransition(nextTransition);
      transitionRef.current = nextTransition;
      displayIndexRef.current = targetIdx;

      switchTimerRef.current = window.setTimeout(() => {
        setActiveIndex(targetIdx);
        activeIndexRef.current = targetIdx;
        displayIndexRef.current = targetIdx;
        setTransition(null);
        transitionRef.current = null;
        setIsSwitching(false);
        switchTimerRef.current = null;
      }, 820);
    },
    []
  );

  const selectScene = useCallback(
    (rawIndex: number, origin?: { x: number; y: number }) => {
      const list = backgroundsRef.current;
      if (list.length === 0) return;

      const targetIdx = ((rawIndex % list.length) + list.length) % list.length;
      const inFlight = transitionRef.current;
      const currentVisualIdx = inFlight
        ? inFlight.toIndex
        : Math.min(activeIndexRef.current, list.length - 1);
      const fromScene =
        inFlight?.toScene || list[currentVisualIdx] || FALLBACK_SCENE;
      const toScene = list[targetIdx] || FALLBACK_SCENE;

      const wasPinned = userPinnedRef.current;
      setUserPinned(true);
      userPinnedRef.current = true;
      try {
        window.localStorage.setItem(STORAGE_KEY, toScene.id);
      } catch {
        // ignore storage errors
      }

      if (targetIdx === currentVisualIdx && wasPinned) {
        if (origin) {
          window.dispatchEvent(
            new CustomEvent("yukilog:backdrop-ripple", { detail: origin })
          );
        }
        return;
      }

      // Immediately pre-warm the scene AFTER the target so rapid next clicks are 0ms too!
      if (list.length > 1) {
        const afterNext = list[(targetIdx + 1) % list.length];
        if (afterNext?.url) void warmSceneAssets(afterNext.url);
      }

      const targetFullUrl = getOptimizedImageUrl(
        toScene.url,
        BACKDROP_FULL_WIDTH,
        BACKDROP_FULL_QUALITY
      );

      // Fast path: already decoded in memory -> 0ms synchronous transition launch!
      if (decodedImages.has(targetFullUrl)) {
        switchSeqRef.current++;
        setLoadingSceneId(null);
        setIsSwitching(true);
        // Commit previous in-flight target as steady base if rapid-clicking mid-wave
        if (inFlight) {
          setActiveIndex(inFlight.toIndex);
          activeIndexRef.current = inFlight.toIndex;
        }
        launchTransition(fromScene, toScene, targetIdx, origin);
        return;
      }

      // Slow path (uncached newly-uploaded wallpaper): strict ready-gate until decoded
      const seq = ++switchSeqRef.current;
      setIsSwitching(true);
      setLoadingSceneId(toScene.id);

      void warmSceneAssets(toScene.url).then(() => {
        if (seq !== switchSeqRef.current) return;
        setLoadingSceneId(null);
        const latestBase =
          transitionRef.current?.toScene ||
          backgroundsRef.current[
            Math.min(activeIndexRef.current, backgroundsRef.current.length - 1)
          ] ||
          fromScene;
        if (transitionRef.current) {
          setActiveIndex(transitionRef.current.toIndex);
          activeIndexRef.current = transitionRef.current.toIndex;
        }
        launchTransition(latestBase, toScene, targetIdx, origin);
      });
    },
    [launchTransition]
  );

  const cycleNext = useCallback(
    (origin?: { x: number; y: number }) => {
      const list = backgroundsRef.current;
      if (list.length === 0) return;
      const baseIdx = displayIndexRef.current;
      const nextIdx = (baseIdx + 1) % list.length;
      selectScene(nextIdx, origin);
    },
    [selectScene]
  );

  const safeIndex = Math.min(activeIndex, Math.max(0, backgrounds.length - 1));
  const activeScene = backgrounds[safeIndex] || FALLBACK_SCENE;
  const safeDisplayIndex = transition
    ? Math.min(transition.toIndex, Math.max(0, backgrounds.length - 1))
    : safeIndex;
  const displayScene =
    transition?.toScene || backgrounds[safeDisplayIndex] || activeScene;

  return (
    <BackgroundContext.Provider
      value={{
        backgrounds,
        activeIndex: safeIndex,
        activeScene,
        displayIndex: safeDisplayIndex,
        displayScene,
        userPinned,
        isSwitching,
        loadingSceneId,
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
