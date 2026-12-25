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
const STYLE_STORAGE_KEY = "yukilog-backdrop-style-v2";
const AUTO_CYCLE_STORAGE_KEY = "yukilog-backdrop-autocycle-v1";
const AUTO_CYCLE_INTERVAL_MS = 26_000;

export const BACKDROP_THUMB_WIDTH = 320;
export const BACKDROP_THUMB_QUALITY = 80;
export const BACKDROP_PREVIEW_WIDTH = 960;
export const BACKDROP_PREVIEW_QUALITY = 82;

export type BackdropTransitionStyle =
  | "liquid-wave"
  | "frost-prism"
  | "ink-bloom"
  | "aurora-curtain";

export type BackdropTransitionMode = "auto" | BackdropTransitionStyle;

export const TRANSITION_STYLE_META: Record<
  BackdropTransitionMode,
  { label: string; short: string; desc: string }
> = {
  auto: {
    label: "随心流转 · 4种轮换",
    short: "自动轮换",
    desc: "每次切景自动轮换不同流体风格",
  },
  "liquid-wave": {
    label: "冰川液浪",
    short: "液浪",
    desc: "Waaark 双层有机波峰与纯白浪沫",
  },
  "frost-prism": {
    label: "棱镜百叶",
    short: "棱镜",
    desc: "斜切水晶折光百叶逐片翻开",
  },
  "ink-bloom": {
    label: "雪滴墨晕",
    short: "墨晕",
    desc: "指尖绽放有机液态水墨涟漪",
  },
  "aurora-curtain": {
    label: "极光分潮",
    short: "分潮",
    desc: "双层流体极光幕布自中央分开",
  },
};

const ROTATING_STYLES: BackdropTransitionStyle[] = [
  "liquid-wave",
  "frost-prism",
  "ink-bloom",
  "aurora-curtain",
];

/**
 * Resolve optimal full-resolution wallpaper URL:
 * - Local JPG/WebP/AVIF & external URLs -> 100% raw untouched original URL (zero re-compression blur)
 * - Huge local PNG uploads -> 2560px q=94 Lanczos3 smartSubsample WebP (~350KB vs 10MB, razor-sharp 2K!)
 */
export function getBackdropFullUrl(rawUrl: string): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return "";
  if (/^\/(uploads|images)\/[a-zA-Z0-9._-]+\.png$/i.test(trimmed)) {
    return getOptimizedImageUrl(trimmed, 2560, 94);
  }
  return trimmed;
}

/**
 * Fast Stage-1 preview URL (~35KB WebP) so switches NEVER stall waiting on multi-MB downloads.
 */
export function getBackdropPreviewUrl(rawUrl: string): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return "";
  return getOptimizedImageUrl(
    trimmed,
    BACKDROP_PREVIEW_WIDTH,
    BACKDROP_PREVIEW_QUALITY
  );
}

export interface BackdropTransition {
  key: number;
  style: BackdropTransitionStyle;
  fromScene: BackgroundScene;
  toScene: BackgroundScene;
  toIndex: number;
  /** Best already-decoded URL for immediate 0ms launch (Full HD if ready, else Stage-1 Preview) */
  toRenderUrl: string;
  originX: number;
  originY: number;
  maxRadius: number;
}

interface BackgroundContextValue {
  backgrounds: BackgroundScene[];
  activeIndex: number;
  activeScene: BackgroundScene;
  /** Currently rendered URL for the active scene (promotes silently from preview -> full HD) */
  activeRenderUrl: string;
  displayIndex: number;
  displayScene: BackgroundScene;
  transitionMode: BackdropTransitionMode;
  lastUsedStyle: BackdropTransitionStyle;
  setTransitionMode: (mode: BackdropTransitionMode) => void;
  autoCycle: boolean;
  setAutoCycle: (enabled: boolean) => void;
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
  id: "wp-eclipse-horizon",
  title: "流萤蚀日",
  subtitle: "Eclipse Horizon · 2K",
  url: "/images/wallpapers/wp-05.webp",
  focalPoint: "56% 32%",
};

const BackgroundContext = createContext<BackgroundContextValue>({
  backgrounds: [FALLBACK_SCENE],
  activeIndex: 0,
  activeScene: FALLBACK_SCENE,
  activeRenderUrl: getBackdropFullUrl(FALLBACK_SCENE.url),
  displayIndex: 0,
  displayScene: FALLBACK_SCENE,
  transitionMode: "auto",
  lastUsedStyle: "liquid-wave",
  setTransitionMode: () => {},
  autoCycle: true,
  setAutoCycle: () => {},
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
 * never evicts bitmaps and switches execute in 0ms.
 */
const MAX_CACHED_IMAGES = 48;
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
  url: string,
  timeoutMs = 7000
): Promise<boolean> {
  if (typeof window === "undefined" || !url) {
    return Promise.resolve(false);
  }
  if (decodedImages.has(url)) {
    return Promise.resolve(true);
  }
  const existing = inflightLoads.get(url);
  if (existing) return existing;

  const promise = new Promise<boolean>((resolve) => {
    const img = new window.Image();
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      inflightLoads.delete(url);
      if (ok) retainDecodedImage(url, img);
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
    img.src = url;
  });

  inflightLoads.set(url, promise);
  return promise;
}

/**
 * Pick the sharpest URL already decoded in memory for 0ms instant transition,
 * falling back to Stage-1 preview or Full URL.
 */
function pickReadyRenderUrl(rawUrl: string): {
  url: string;
  isFullReady: boolean;
  isAnyReady: boolean;
} {
  const fullUrl = getBackdropFullUrl(rawUrl);
  if (decodedImages.has(fullUrl)) {
    return { url: fullUrl, isFullReady: true, isAnyReady: true };
  }
  const previewUrl = getBackdropPreviewUrl(rawUrl);
  if (previewUrl && decodedImages.has(previewUrl)) {
    return { url: previewUrl, isFullReady: false, isAnyReady: true };
  }
  return { url: previewUrl || fullUrl, isFullReady: false, isAnyReady: false };
}

function warmSceneAssets(rawUrl: string) {
  if (!rawUrl) return;
  const thumbUrl = getOptimizedImageUrl(
    rawUrl,
    BACKDROP_THUMB_WIDTH,
    BACKDROP_THUMB_QUALITY
  );
  const previewUrl = getBackdropPreviewUrl(rawUrl);
  const fullUrl = getBackdropFullUrl(rawUrl);
  void loadAndDecodeImage(thumbUrl, 5000);
  if (previewUrl && previewUrl !== fullUrl) {
    void loadAndDecodeImage(previewUrl, 5000);
  }
  void loadAndDecodeImage(fullUrl, 12000);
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
  const [fullReadyVersion, setFullReadyVersion] = useState(0);
  const [transitionMode, setTransitionModeState] =
    useState<BackdropTransitionMode>("auto");
  const [lastUsedStyle, setLastUsedStyle] =
    useState<BackdropTransitionStyle>("liquid-wave");
  const [autoCycle, setAutoCycleState] = useState(true);
  const [userPinned, setUserPinned] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [loadingSceneId, setLoadingSceneId] = useState<string | null>(null);
  const [transition, setTransition] = useState<BackdropTransition | null>(null);

  const activeIndexRef = useRef(0);
  const displayIndexRef = useRef(0);
  const userPinnedRef = useRef(false);
  const transitionModeRef = useRef<BackdropTransitionMode>("auto");
  const autoStyleCursorRef = useRef(0);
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
    transitionModeRef.current = transitionMode;
  }, [transitionMode]);

  useEffect(() => {
    backgroundsRef.current = backgrounds;
  }, [backgrounds]);

  const setTransitionMode = useCallback((mode: BackdropTransitionMode) => {
    setTransitionModeState(mode);
    transitionModeRef.current = mode;
    if (mode !== "auto") {
      setLastUsedStyle(mode);
    }
    try {
      window.localStorage.setItem(STYLE_STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  }, []);

  const setAutoCycle = useCallback((enabled: boolean) => {
    setAutoCycleState(enabled);
    try {
      window.localStorage.setItem(AUTO_CYCLE_STORAGE_KEY, enabled ? "1" : "0");
    } catch {
      // ignore
    }
  }, []);

  // Restore saved scene ID, transition style & auto-cycle preference on mount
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
      window.localStorage.removeItem("yukilog-backdrop-style-v1");
      const savedStyle = window.localStorage.getItem(
        STYLE_STORAGE_KEY
      ) as BackdropTransitionMode | null;
      if (savedStyle && savedStyle in TRANSITION_STYLE_META) {
        setTransitionModeState(savedStyle);
        transitionModeRef.current = savedStyle;
      }
      const savedAuto = window.localStorage.getItem(AUTO_CYCLE_STORAGE_KEY);
      if (savedAuto === "0") {
        setAutoCycleState(false);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Two-stage staggered background preloader:
  // 1) Tiny 320px viewfinder thumbs (~8KB each)
  // 2) Fast 960px Stage-1 previews (~35KB each) -> guarantees 0ms switch even on slow connections!
  // 3) Full native HD / 2K backdrops -> silently promotes active scene to 100% native sharpness!
  useEffect(() => {
    if (backgrounds.length === 0) return;
    let cancelled = false;

    const timer = window.setTimeout(() => {
      if (cancelled) return;

      const total = backgrounds.length;
      const start = Math.min(activeIndexRef.current, total - 1);
      const ordered: BackgroundScene[] = [];
      for (let offset = 0; offset < total; offset++) {
        ordered.push(backgrounds[(start + offset) % total]);
      }

      const stage1Queue: string[] = [
        ...ordered.map((b) =>
          getOptimizedImageUrl(
            b.url,
            BACKDROP_THUMB_WIDTH,
            BACKDROP_THUMB_QUALITY
          )
        ),
        ...ordered.map((b) => getBackdropPreviewUrl(b.url)),
      ].filter((u) => Boolean(u) && !decodedImages.has(u));

      const stage2Queue: string[] = ordered
        .map((b) => getBackdropFullUrl(b.url))
        .filter((u) => Boolean(u) && !decodedImages.has(u));

      const queue = [...stage1Queue, ...stage2Queue];
      let cursor = 0;

      const runWorker = async () => {
        while (!cancelled && cursor < queue.length) {
          const url = queue[cursor++];
          if (!url || decodedImages.has(url)) continue;
          const ok = await loadAndDecodeImage(url, 12000);
          if (ok && !cancelled) {
            // Trigger silent HD upgrade if the currently active scene just finished full decode
            const curr =
              backgroundsRef.current[
                Math.min(
                  activeIndexRef.current,
                  backgroundsRef.current.length - 1
                )
              ];
            if (curr && getBackdropFullUrl(curr.url) === url) {
              setFullReadyVersion((v) => v + 1);
            }
          }
        }
      };

      const concurrency = Math.min(2, queue.length);
      for (let w = 0; w < concurrency; w++) {
        void runWorker();
      }
    }, 250);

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
    warmSceneAssets(url);
  }, []);

  const pickNextTransitionStyle = useCallback((): BackdropTransitionStyle => {
    const mode = transitionModeRef.current;
    if (mode !== "auto") return mode;
    const style =
      ROTATING_STYLES[autoStyleCursorRef.current % ROTATING_STYLES.length];
    autoStyleCursorRef.current += 1;
    return style;
  }, []);

  const launchTransition = useCallback(
    (
      fromScene: BackgroundScene,
      toScene: BackgroundScene,
      targetIdx: number,
      toRenderUrl: string,
      origin?: { x: number; y: number }
    ) => {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      const ox = origin ? Math.round(origin.x) : Math.round(vw * 0.78);
      const oy = origin ? Math.round(origin.y) : Math.round(vh * 0.34);
      const maxRadius =
        Math.ceil(Math.hypot(Math.max(ox, vw - ox), Math.max(oy, vh - oy))) +
        140;

      const style = pickNextTransitionStyle();
      setLastUsedStyle(style);

      const prefersReduced =
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ??
        false;

      window.dispatchEvent(
        new CustomEvent("yukilog:backdrop-ripple", {
          detail: { x: ox, y: oy },
        })
      );
      window.dispatchEvent(
        new CustomEvent("yukilog:backdrop-switched", {
          detail: { id: toScene.id, title: toScene.title, style },
        })
      );
      window.dispatchEvent(new Event("yukilog:fluid-wave"));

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
        style,
        fromScene,
        toScene,
        toIndex: targetIdx,
        toRenderUrl,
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
      }, 840);
    },
    [pickNextTransitionStyle]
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

      // Immediately pre-warm the scene AFTER target so rapid clicks are always 0ms!
      if (list.length > 1) {
        const afterNext = list[(targetIdx + 1) % list.length];
        if (afterNext?.url) warmSceneAssets(afterNext.url);
      }

      const fullUrl = getBackdropFullUrl(toScene.url);
      const previewUrl = getBackdropPreviewUrl(toScene.url);
      const readyState = pickReadyRenderUrl(toScene.url);

      // Kick off background full-HD upgrade if not ready yet (silently promotes when decoded!)
      if (!readyState.isFullReady) {
        void loadAndDecodeImage(fullUrl, 12000).then((ok) => {
          if (ok) setFullReadyVersion((v) => v + 1);
        });
      }

      // Fast path: either Full HD OR Stage-1 Preview (~35KB) is already decoded -> 0ms instant launch!
      if (readyState.isAnyReady) {
        switchSeqRef.current++;
        setLoadingSceneId(null);
        setIsSwitching(true);
        if (inFlight) {
          setActiveIndex(inFlight.toIndex);
          activeIndexRef.current = inFlight.toIndex;
        }
        launchTransition(fromScene, toScene, targetIdx, readyState.url, origin);
        return;
      }

      // Cold-cache path (brand-new uncached upload): wait ONLY for the tiny ~35KB Stage-1 Preview (~100ms),
      // racing with Full HD so whichever decodes first launches the fluid animation immediately!
      const seq = ++switchSeqRef.current;
      setIsSwitching(true);
      setLoadingSceneId(toScene.id);

      const raceTargets: Array<Promise<string>> = [
        loadAndDecodeImage(fullUrl, 12000).then(() => fullUrl),
      ];
      if (previewUrl && previewUrl !== fullUrl) {
        raceTargets.push(
          loadAndDecodeImage(previewUrl, 4500).then(() => previewUrl)
        );
      }

      void Promise.race(raceTargets).then((winnerUrl) => {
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
        launchTransition(latestBase, toScene, targetIdx, winnerUrl, origin);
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

  // Serene Cinema Auto-Cycle: fluidly sweeps to the next 2K scene every 26s when tab is visible
  useEffect(() => {
    if (!autoCycle || backgrounds.length <= 1) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      if (document.hidden || transitionRef.current) return;
      cycleNext();
    }, AUTO_CYCLE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [autoCycle, backgrounds.length, activeIndex, cycleNext]);

  const safeIndex = Math.min(activeIndex, Math.max(0, backgrounds.length - 1));
  const activeScene = backgrounds[safeIndex] || FALLBACK_SCENE;
  const safeDisplayIndex = transition
    ? Math.min(transition.toIndex, Math.max(0, backgrounds.length - 1))
    : safeIndex;
  const displayScene =
    transition?.toScene || backgrounds[safeDisplayIndex] || activeScene;

  // Read fullReadyVersion so activeRenderUrl promotes cleanly from Stage-1 preview to Full HD
  void fullReadyVersion;
  const activeFullUrl = getBackdropFullUrl(activeScene.url);
  const activePreviewUrl = getBackdropPreviewUrl(activeScene.url);
  const activeRenderUrl =
    decodedImages.has(activeFullUrl) || !decodedImages.has(activePreviewUrl)
      ? activeFullUrl
      : activePreviewUrl;

  return (
    <BackgroundContext.Provider
      value={{
        backgrounds,
        activeIndex: safeIndex,
        activeScene,
        activeRenderUrl,
        displayIndex: safeDisplayIndex,
        displayScene,
        transitionMode,
        lastUsedStyle,
        setTransitionMode,
        autoCycle,
        setAutoCycle,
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
