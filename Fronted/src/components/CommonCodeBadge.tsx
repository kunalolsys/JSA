import React from "react";
import { Typography } from "antd";
import { useThemeTokens } from "@/context/ThemeContext";

export const CommonCodeBadge: React.FC<{ code: string }> = ({ code }) => {
  const { tokens } = useThemeTokens();

  return (
    <Typography.Text
      copyable={{ text: code, tooltips: ["Copy Code", "Copied!"] }}
      style={{
        fontFamily: tokens.fonts.mono,
        fontSize: 12,
        fontWeight: 600,
        color: tokens.colors[600],
        background: tokens.colors[50],
        border: `1px solid ${tokens.colors.surface.borderStrong}`,
        padding: "2px 8px",
        borderRadius: 6,
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        whiteSpace: "nowrap",
      }}
    >
      {code}
    </Typography.Text>
  );
};
