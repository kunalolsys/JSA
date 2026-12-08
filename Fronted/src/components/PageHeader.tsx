import React from "react";
import { Typography } from "antd";
import { useThemeTokens } from "@/context/ThemeContext";

const { Title, Text } = Typography;

interface PageHeaderProps {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  badge,
  actions,
}) => {
  const { tokens } = useThemeTokens();

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 16,
        marginBottom: 20,
      }}
    >
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Title
            level={4}
            style={{
              margin: 0,
              fontFamily: tokens.fonts.heading,
              fontWeight: 700,
              color: tokens.colors.surface.textPrimary,
              letterSpacing: "-0.02em",
            }}
          >
            {title}
          </Title>
          {badge}
        </div>
        {description && (
          <Text
            style={{
              fontSize: 13,
              color: tokens.colors.surface.textSecondary,
              display: "block",
              marginTop: 2,
            }}
          >
            {description}
          </Text>
        )}
      </div>
      {actions && <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{actions}</div>}
    </div>
  );
};
