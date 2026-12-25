"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  DEFAULT_BACKDROP_SETTINGS,
  isLightHexColor,
  normalizeBackdropSettings,
  normalizeThemePalette,
  type SiteBackdropSettings,
  type ThemePaletteId,
} from "@/lib/site-customization";

export type ThemeMode = "light" | "dark";
export type SnowLevel = "gentle" | "blizzard" | "off";

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  palette: ThemePaletteId;
  setPalette: (palette: ThemePaletteId) => void;
  snowLevel: SnowLevel;
  cycleSnowLevel: () => void;
  clickFx: boolean;
  toggleClickFx: () => void;
  pureMode: boolean;
  togglePureMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
  palette: "glacier",
  setPalette: () => {},
  snowLevel: "gentle",
  cycleSnowLevel: () => {},
  clickFx: true,
  toggleClickFx: () => {},
  pureMode: false,
  togglePureMode: () => {},
});

export function ThemeProvider({
  children,
  initialPalette = "glacier",
  initialBackdrop = DEFAULT_BACKDROP_SETTINGS,
}: {
  children: React.ReactNode;
  initialPalette?: ThemePaletteId;
  initialBackdrop?: SiteBackdropSettings;
}) {
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [palette, setPaletteState] = useState<ThemePaletteId>(initialPalette);
  const [snowLevel, setSnowLevel] = useState<SnowLevel>("gentle");
  const [clickFx, setClickFx] = useState<boolean>(true);
  const [pureMode, setPureMode] = useState<boolean>(false);

  useEffect(() => {
    const applyBackdropDom = (cfg: SiteBackdropSettings) => {
      const normalized = normalizeBackdropSettings(cfg);
      document.documentElement.dataset.backdropMode = normalized.mode;
      document.documentElement.dataset.solidTone = isLightHexColor(
        normalized.solidColor
      )
        ? "light"
        : "dark";
      document.documentElement.style.setProperty(
        "--site-solid-bg",
        normalized.solidColor
      );
    };

    const savedTheme = localStorage.getItem("yukilog-theme") as ThemeMode | null;
    const isDarkDom = document.documentElement.classList.contains("dark");
    const initial: ThemeMode =
      savedTheme === "dark" || savedTheme === "light"
        ? savedTheme
        : isDarkDom
          ? "dark"
          : "light";
    setThemeState(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");

    const savedSnow = localStorage.getItem("yukilog-snow") as SnowLevel | null;
    if (savedSnow === "gentle" || savedSnow === "blizzard" || savedSnow === "off") {
      setSnowLevel(savedSnow);
    }

    const savedFx = localStorage.getItem("yukilog-click-fx");
    if (savedFx === "0") setClickFx(false);

    const savedPure = localStorage.getItem("yukilog-pure-mode") === "1";
    setPureMode(savedPure);
    document.documentElement.dataset.pureMode = savedPure ? "true" : "false";

    document.documentElement.dataset.palette = initialPalette;
    setPaletteState(initialPalette);
    applyBackdropDom(initialBackdrop);

    const onSettingsUpdated = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          themePalette?: string;
          backdrop?: SiteBackdropSettings;
        }>
      ).detail;
      if (detail?.themePalette) {
        const next = normalizeThemePalette(detail.themePalette);
        setPaletteState(next);
        document.documentElement.dataset.palette = next;
      }
      if (detail?.backdrop) {
        applyBackdropDom(detail.backdrop);
      }
    };
    window.addEventListener("yukilog:site-settings-updated", onSettingsUpdated);
    return () => {
      window.removeEventListener(
        "yukilog:site-settings-updated",
        onSettingsUpdated
      );
    };
  }, [initialPalette, initialBackdrop]);

  const setPalette = (nextRaw: ThemePaletteId) => {
    const next = normalizeThemePalette(nextRaw);
    setPaletteState(next);
    document.documentElement.dataset.palette = next;
  };

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    document.documentElement.classList.toggle("dark", mode === "dark");
    localStorage.setItem("yukilog-theme", mode);
  };

  const toggleTheme = () => {
    const next: ThemeMode = theme === "light" ? "dark" : "light";
    setTheme(next);
    window.dispatchEvent(
      new CustomEvent("yukilog:theme-switched", { detail: { theme: next } })
    );
  };

  const cycleSnowLevel = () => {
    const next: SnowLevel =
      snowLevel === "gentle"
        ? "blizzard"
        : snowLevel === "blizzard"
          ? "off"
          : "gentle";
    setSnowLevel(next);
    localStorage.setItem("yukilog-snow", next);
    window.dispatchEvent(
      new CustomEvent("yukilog:snow-switched", { detail: { snowLevel: next } })
    );
  };

  const toggleClickFx = () => {
    setClickFx((prev) => {
      const next = !prev;
      localStorage.setItem("yukilog-click-fx", next ? "1" : "0");
      window.dispatchEvent(
        new CustomEvent("yukilog:fx-switched", { detail: { enabled: next } })
      );
      return next;
    });
  };

  const togglePureMode = () => {
    setPureMode((prev) => {
      const next = !prev;
      localStorage.setItem("yukilog-pure-mode", next ? "1" : "0");
      document.documentElement.dataset.pureMode = next ? "true" : "false";
      window.dispatchEvent(
        new CustomEvent("yukilog:pure-mode-switched", {
          detail: { pureMode: next },
        })
      );
      return next;
    });
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        palette,
        setPalette,
        snowLevel,
        cycleSnowLevel,
        clickFx,
        toggleClickFx,
        pureMode,
        togglePureMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useYukiTheme() {
  return useContext(ThemeContext);
}
