export type ThemeMode = "light" | "dark";

export const FONT_TOKENS = {
  sans: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  heading: "'Plus Jakarta Sans', 'Inter', sans-serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
  sizes: {
    xs: 11,
    sm: 12.5,
    base: 14,
    md: 15,
    lg: 18,
    xl: 22,
    xxl: 28,
  },
  weights: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
};

export const COLOR_PALETTE = {
  brand: {
    50: "#EEF2FF",
    100: "#E0E7FF",
    200: "#C7D2FE",
    500: "#6366F1",
    600: "#4F46E5",
    700: "#4338CA",
  },
  semantic: {
    success: "#10B981",
    successBgLight: "#ECFDF5",
    successBgDark: "rgba(16, 185, 129, 0.14)",
    warning: "#F59E0B",
    warningBgLight: "#FFFBEB",
    warningBgDark: "rgba(245, 158, 11, 0.14)",
    danger: "#EF4444",
    dangerBgLight: "#FEF2F2",
    dangerBgDark: "rgba(239, 68, 68, 0.14)",
    info: "#0EA5E9",
    infoBgLight: "#F0F9FF",
    infoBgDark: "rgba(14, 165, 233, 0.14)",
  },
  light: {
    canvas: "#F8FAFC",
    card: "#FFFFFF",
    subtle: "#F1F5F9",
    elevated: "#FFFFFF",
    sidebar: "#0F172A",
    sidebarText: "#CBD5E1",
    sidebarActiveBg: "rgba(99, 102, 241, 0.18)",
    sidebarActiveText: "#FFFFFF",
    border: "#E2E8F0",
    borderStrong: "#CBD5E1",
    textPrimary: "#0F172A",
    textSecondary: "#475569",
    textMuted: "#94A3B8",
    tableHeaderBg: "#F8FAFC",
    tableHoverBg: "#F1F5F9",
  },
  dark: {
    canvas: "#0B1120",
    card: "#111827",
    subtle: "#1E293B",
    elevated: "#1E293B",
    sidebar: "#070B14",
    sidebarText: "#94A3B8",
    sidebarActiveBg: "rgba(99, 102, 241, 0.22)",
    sidebarActiveText: "#F8FAFC",
    border: "#1F2937",
    borderStrong: "#334155",
    textPrimary: "#F8FAFC",
    textSecondary: "#CBD5E1",
    textMuted: "#64748B",
    tableHeaderBg: "#162033",
    tableHoverBg: "#1E293B",
  },
};

export const UI_CLASSES = {
  pageWrapper: "min-h-screen transition-colors duration-200",
  cardSurface:
    "rounded-xl border transition-all duration-200 shadow-sm",
  sectionLabel:
    "text-[11px] font-bold uppercase tracking-wider select-none block mb-3",
  codeBadge:
    "font-mono text-xs font-semibold px-2.5 py-0.5 rounded-md border inline-flex items-center gap-1.5",
  primaryBtn:
    "!bg-indigo-600 hover:!bg-indigo-700 !border-indigo-600 !rounded-lg !font-semibold shadow-sm",
  toolbarInput: "!rounded-lg",
};

export const getThemeTokens = (mode: ThemeMode) => ({
  mode,
  fonts: FONT_TOKENS,
  colors: {
    ...COLOR_PALETTE.brand,
    semantic: COLOR_PALETTE.semantic,
    surface: COLOR_PALETTE[mode],
  },
  classes: UI_CLASSES,
});
