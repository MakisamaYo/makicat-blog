"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";
export type SnowLevel = "gentle" | "blizzard" | "off";

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  snowLevel: SnowLevel;
  cycleSnowLevel: () => void;
  clickFx: boolean;
  toggleClickFx: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
  snowLevel: "gentle",
  cycleSnowLevel: () => {},
  clickFx: true,
  toggleClickFx: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [snowLevel, setSnowLevel] = useState<SnowLevel>("gentle");
  const [clickFx, setClickFx] = useState<boolean>(true);

  useEffect(() => {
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
  }, []);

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

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        snowLevel,
        cycleSnowLevel,
        clickFx,
        toggleClickFx,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useYukiTheme() {
  return useContext(ThemeContext);
}
