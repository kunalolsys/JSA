import React from "react";
import { Button, Drawer, Space, Typography } from "antd";
import { CloseOutlined } from "@ant-design/icons";
import { useThemeTokens } from "@/context/ThemeContext";

const { Title, Text } = Typography;

interface CommonDrawerFormProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  width?: number;
  loading?: boolean;
  submitLabel?: string;
  onSubmit: () => void;
  children: React.ReactNode;
}

export const CommonDrawerForm: React.FC<CommonDrawerFormProps> = ({
  open,
  onClose,
  title,
  subtitle,
  icon,
  width = 480,
  loading = false,
  submitLabel = "Save Record",
  onSubmit,
  children,
}) => {
  const { tokens } = useThemeTokens();

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={null}
      closeIcon={null}
      width={width}
      destroyOnHidden
      styles={{
        body: {
          padding: 0,
          background: tokens.colors.surface.canvas,
        },
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "18px 24px",
          background: tokens.colors.surface.card,
          borderBottom: `1px solid ${tokens.colors.surface.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Space size={12}>
          {icon && (
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: tokens.colors[50],
                color: tokens.colors[600],
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 18,
              }}
            >
              {icon}
            </div>
          )}
          <div>
            <Title
              level={5}
              style={{
                margin: 0,
                fontFamily: tokens.fonts.heading,
                color: tokens.colors.surface.textPrimary,
                fontWeight: 700,
              }}
            >
              {title}
            </Title>
            {subtitle && (
              <Text style={{ fontSize: 12, color: tokens.colors.surface.textSecondary }}>
                {subtitle}
              </Text>
            )}
          </div>
        </Space>

        <Button
          type="text"
          shape="circle"
          icon={<CloseOutlined style={{ color: tokens.colors.surface.textSecondary }} />}
          onClick={onClose}
        />
      </div>

      {/* Scrollable Body */}
      <div style={{ padding: "22px 24px 92px 24px" }}>{children}</div>

      {/* Sticky Footer */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          padding: "14px 24px",
          background: tokens.colors.surface.card,
          borderTop: `1px solid ${tokens.colors.surface.border}`,
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          zIndex: 10,
        }}
      >
        <Button onClick={onClose} style={{ borderRadius: 8, height: 38 }}>
          Cancel
        </Button>
        <Button
          type="primary"
          loading={loading}
          onClick={onSubmit}
          style={{
            background: tokens.colors[600],
            borderColor: tokens.colors[600],
            borderRadius: 8,
            height: 38,
            fontWeight: 600,
          }}
        >
          {submitLabel}
        </Button>
      </div>
    </Drawer>
  );
};
