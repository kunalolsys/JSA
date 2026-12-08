import React from "react";
import { Tag } from "antd";
import { useThemeTokens } from "@/context/ThemeContext";

interface CommonStatusTagProps {
  status?: boolean | string;
}

export const CommonStatusTag: React.FC<CommonStatusTagProps> = ({ status }) => {
  const { tokens, isDark } = useThemeTokens();

  if (typeof status === "boolean") {
    return status ? (
      <Tag
        style={{
          color: tokens.colors.semantic.success,
          background: isDark
            ? tokens.colors.semantic.successBgDark
            : tokens.colors.semantic.successBgLight,
          borderColor: "transparent",
          fontWeight: 600,
          borderRadius: 999,
          padding: "1px 10px",
        }}
      >
        Active
      </Tag>
    ) : (
      <Tag
        style={{
          color: tokens.colors.semantic.danger,
          background: isDark
            ? tokens.colors.semantic.dangerBgDark
            : tokens.colors.semantic.dangerBgLight,
          borderColor: "transparent",
          fontWeight: 600,
          borderRadius: 999,
          padding: "1px 10px",
        }}
      >
        Inactive
      </Tag>
    );
  }

  const normalized = String(status || "NA").toLowerCase();
  const isPaid = normalized === "paid" || normalized === "active" || normalized === "direct";
  const isDue = normalized === "due" || normalized === "overdue";

  const color = isPaid
    ? tokens.colors.semantic.success
    : isDue
      ? tokens.colors.semantic.danger
      : tokens.colors.semantic.info;

  const bg = isPaid
    ? isDark
      ? tokens.colors.semantic.successBgDark
      : tokens.colors.semantic.successBgLight
    : isDue
      ? isDark
        ? tokens.colors.semantic.dangerBgDark
        : tokens.colors.semantic.dangerBgLight
      : isDark
        ? tokens.colors.semantic.infoBgDark
        : tokens.colors.semantic.infoBgLight;

  return (
    <Tag
      style={{
        color,
        background: bg,
        borderColor: "transparent",
        fontWeight: 600,
        borderRadius: 999,
        padding: "1px 10px",
      }}
    >
      {status || "NA"}
    </Tag>
  );
};
