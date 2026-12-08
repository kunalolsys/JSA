import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { ConfigProvider, theme as antdTheme } from "antd";
import { getThemeTokens, ThemeMode } from "@/theme/designTokens";

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  tokens: ReturnType<typeof getThemeTokens>;
}

const STORAGE_KEY = "jsa_crm_theme_mode";

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "dark" || saved === "light" ? saved : "light";
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, mode);
    document.documentElement.setAttribute("data-theme", mode);
  }, [mode]);

  const toggleTheme = () => setMode((prev) => (prev === "light" ? "dark" : "light"));

  const tokens = useMemo(() => getThemeTokens(mode), [mode]);

  const antdConfig = useMemo(
    () => ({
      algorithm: mode === "dark" ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
      token: {
        colorPrimary: tokens.colors[600],
        fontFamily: tokens.fonts.sans,
        borderRadius: 10,
        colorBgContainer: tokens.colors.surface.card,
        colorBgLayout: tokens.colors.surface.canvas,
        colorBorder: tokens.colors.surface.border,
      },
      components: {
        Table: {
          headerBg: tokens.colors.surface.tableHeaderBg,
          rowHoverBg: tokens.colors.surface.tableHoverBg,
          borderColor: tokens.colors.surface.border,
        },
        Card: {
          colorBgContainer: tokens.colors.surface.card,
        },
      },
    }),
    [mode, tokens]
  );

  return (
    <ThemeContext.Provider
      value={{
        mode,
        isDark: mode === "dark",
        toggleTheme,
        setThemeMode: setMode,
        tokens,
      }}
    >
      <ConfigProvider theme={antdConfig}>{children}</ConfigProvider>
    </ThemeContext.Provider>
  );
};

export const useThemeTokens = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useThemeTokens must be used inside ThemeProvider");
  return ctx;
};
