"use client";
import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "dark" | "light";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggleTheme: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

function applyTheme(next: Theme) {
  const root = document.documentElement;
  root.classList.toggle("light", next === "light");
  root.dataset.theme = next;
  root.style.colorScheme = next;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    let stored: Theme | null = null;
    try {
      stored = localStorage.getItem("dn_theme") as Theme | null;
    } catch {
      stored = null;
    }

    const hasLightClass = document.documentElement.classList.contains("light");
    const initial = stored === "light" || hasLightClass ? "light" : "dark";
    setTheme(initial);
    applyTheme(initial);
  }, []);

  const toggleTheme = () => {
    const next: Theme = document.documentElement.classList.contains("light") ? "dark" : "light";
    const swap = () => {
      try {
        localStorage.setItem("dn_theme", next);
      } catch {
        // Theme switch should still work even if storage is blocked.
      }
      applyTheme(next);
      setTheme(next);
    };

    /* "The projector light changes": the whole screen cross-fades into the other theme
       (View Transitions, root snapshot, opacity only — no clip-path wipe, owner rule).
       Instant without the API or under reduced motion. */
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof document.startViewTransition !== "function") {
      swap();
      return;
    }
    root.classList.add("dn-theme-switching");
    const transition = document.startViewTransition(swap);
    void transition.finished.finally(() => root.classList.remove("dn-theme-switching"));
  };

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}
