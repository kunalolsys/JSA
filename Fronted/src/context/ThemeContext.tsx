import React, { createContext, useContext, useEffect, useState } from "react";
import { NavLayout, ThemeMode } from "@/theme/tokens";

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  toggleTheme: () => void;
  navLayout: NavLayout;
  setNavLayout: (l: NavLayout) => void;
  toggleNavLayout: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem("synetica_v3_theme");
    return saved === "dark" || saved === "light" ? saved : "light";
  });

  const [navLayout, setNavLayout] = useState<NavLayout>(() => {
    const saved = localStorage.getItem("synetica_v3_layout");
    return saved === "topbar" || saved === "sidebar" ? saved : "sidebar";
  });

  useEffect(() => {
    localStorage.setItem("synetica_v3_theme", mode);
    document.documentElement.setAttribute("data-theme", mode);
    if (mode === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [mode]);

  useEffect(() => {
    localStorage.setItem("synetica_v3_layout", navLayout);
  }, [navLayout]);

  const toggleTheme = () => setMode((prev) => (prev === "light" ? "dark" : "light"));
  const toggleNavLayout = () =>
    setNavLayout((prev) => (prev === "sidebar" ? "topbar" : "sidebar"));

  return (
    <ThemeContext.Provider
      value={{
        mode,
        isDark: mode === "dark",
        toggleTheme,
        navLayout,
        setNavLayout,
        toggleNavLayout,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useSyneticaTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useSyneticaTheme must be used inside ThemeProvider");
  return ctx;
};
