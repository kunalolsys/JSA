import React from "react";
import { Card, Typography } from "antd";
import { useThemeTokens } from "@/context/ThemeContext";

const { Text } = Typography;

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  trend?: string;
  accentColor?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  icon,
  label,
  value,
  trend,
  accentColor,
}) => {
  const { tokens, isDark } = useThemeTokens();
  const activeColor = accentColor || tokens.colors[600];

  return (
    <Card
      style={{
        borderRadius: 14,
        border: `1px solid ${tokens.colors.surface.border}`,
        background: tokens.colors.surface.card,
        boxShadow: isDark
          ? "0 2px 8px rgba(0,0,0,0.28)"
          : "0 1px 3px rgba(15,23,42,0.04)",
      }}
      styles={{ body: { padding: "18px 20px" } }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <Text
            style={{
              fontSize: 12,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              color: tokens.colors.surface.textSecondary,
              display: "block",
            }}
          >
            {label}
          </Text>
          <div
            style={{
              fontFamily: tokens.fonts.heading,
              fontSize: 26,
              fontWeight: 800,
              color: tokens.colors.surface.textPrimary,
              marginTop: 4,
              lineHeight: 1.2,
            }}
          >
            {value}
          </div>
          {trend && (
            <Text style={{ fontSize: 11.5, color: tokens.colors.semantic.success, fontWeight: 600 }}>
              {trend}
            </Text>
          )}
        </div>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: isDark ? "rgba(99,102,241,0.16)" : tokens.colors[50],
            color: activeColor,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 20,
          }}
        >
          {icon}
        </div>
      </div>
    </Card>
  );
};
