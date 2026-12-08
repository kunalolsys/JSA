import React, { useState } from "react";
import {
  Avatar,
  Button,
  Dropdown,
  Layout,
  Menu,
  Space,
  Tooltip,
  Typography,
} from "antd";
import type { MenuProps } from "antd";
import {
  AppstoreOutlined,
  BarChartOutlined,
  BulldozerOutlined,
  DashboardOutlined,
  DollarOutlined,
  FileAddOutlined,
  FilterOutlined,
  FolderOutlined,
  KeyOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  MoonOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  SunOutlined,
  TagsOutlined,
  TeamOutlined,
  UnorderedListOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useThemeTokens } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";

const { Header, Sider, Content, Footer } = Layout;
const { Text } = Typography;

export const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { tokens, isDark, toggleTheme } = useThemeTokens();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems: MenuProps["items"] = [
    {
      key: "/",
      icon: <DashboardOutlined />,
      label: "Dashboard",
    },
    {
      key: "leads-group",
      icon: <UnorderedListOutlined />,
      label: "Lead Management",
      children: [
        {
          key: "/leads",
          icon: <UnorderedListOutlined />,
          label: "Lead List",
        },
        {
          key: "/leads/direct-entry",
          icon: <FileAddOutlined />,
          label: "Direct Entry Form",
        },
      ],
    },
    {
      key: "sales-agent-group",
      icon: <TeamOutlined />,
      label: "Sales Agent",
      children: [
        {
          key: "/sales-agents/add",
          icon: <UserAddOutlined />,
          label: "Add Sales Agent",
        },
        {
          key: "/sales-agents",
          icon: <TeamOutlined />,
          label: "Manage Sales Agent",
        },
      ],
    },
    {
      key: "reports-group",
      icon: <BarChartOutlined />,
      label: "Reports",
      children: [
        {
          key: "/reports/filter",
          icon: <FilterOutlined />,
          label: "Report Filter",
        },
        {
          key: "/reports/due-payments",
          icon: <DollarOutlined />,
          label: "Due Payment List",
        },
      ],
    },
    {
      key: "settings-group",
      icon: <SettingOutlined />,
      label: "Settings & Masters",
      children: [
        {
          key: "/settings/permissions",
          icon: <KeyOutlined />,
          label: "Manage Permission",
        },
        {
          key: "/settings/roles",
          icon: <SafetyCertificateOutlined />,
          label: "Manage Roles",
        },
        {
          key: "/settings/categories",
          icon: <FolderOutlined />,
          label: "Manage Category",
        },
        {
          key: "/settings/tags",
          icon: <TagsOutlined />,
          label: "Manage Tag",
        },
        {
          key: "/settings/business-categories",
          icon: <AppstoreOutlined />,
          label: "Manage Business Category",
        },
      ],
    },
  ];

  const userMenu: MenuProps["items"] = [
    {
      key: "theme",
      icon: isDark ? <SunOutlined /> : <MoonOutlined />,
      label: isDark ? "Switch to Light Mode" : "Switch to Dark Mode",
      onClick: toggleTheme,
    },
    { type: "divider" },
    {
      key: "logout",
      icon: <LogoutOutlined />,
      danger: true,
      label: "Sign Out",
      onClick: () => {
        logout();
        navigate("/login");
      },
    },
  ];

  return (
    <Layout style={{ minHeight: "100vh", background: tokens.colors.surface.canvas }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={255}
        style={{
          background: tokens.colors.surface.sidebar,
          borderRight: `1px solid ${tokens.colors.surface.border}`,
          position: "sticky",
          top: 0,
          height: "100vh",
          overflowY: "auto",
        }}
      >
        {/* Brand Logo */}
        <div
          onClick={() => navigate("/")}
          style={{
            height: 64,
            padding: "0 18px",
            display: "flex",
            alignItems: "center",
            gap: 12,
            borderBottom: "1px solid rgba(255,255,255,0.08)",
            cursor: "pointer",
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              fontWeight: 800,
              fontFamily: tokens.fonts.heading,
              fontSize: 16,
              flexShrink: 0,
            }}
          >
            JSA
          </div>
          {!collapsed && (
            <div>
              <div
                style={{
                  color: "#FFFFFF",
                  fontFamily: tokens.fonts.heading,
                  fontWeight: 800,
                  fontSize: 16,
                  lineHeight: 1.1,
                }}
              >
                JSA CRM
              </div>
              <div style={{ color: "#94A3B8", fontSize: 11 }}>Enterprise Suite</div>
            </div>
          )}
        </div>

        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          defaultOpenKeys={[
            "leads-group",
            "sales-agent-group",
            "reports-group",
            "settings-group",
          ]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{
            background: "transparent",
            borderInlineEnd: "none",
            padding: "10px 8px",
          }}
        />
      </Sider>

      <Layout style={{ background: tokens.colors.surface.canvas }}>
        <Header
          style={{
            height: 64,
            padding: "0 24px",
            background: tokens.colors.surface.card,
            borderBottom: `1px solid ${tokens.colors.surface.border}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "sticky",
            top: 0,
            zIndex: 20,
          }}
        >
          <Space>
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
            />
            <Text
              style={{
                fontSize: 13,
                color: tokens.colors.surface.textSecondary,
                fontWeight: 500,
              }}
            >
              Sales & Lead Operations Console
            </Text>
          </Space>

          <Space size="middle">
            <Tooltip title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}>
              <Button
                shape="circle"
                icon={isDark ? <SunOutlined /> : <MoonOutlined />}
                onClick={toggleTheme}
              />
            </Tooltip>

            <Dropdown menu={{ items: userMenu }} placement="bottomRight">
              <Space style={{ cursor: "pointer" }}>
                <Avatar
                  style={{
                    backgroundColor: tokens.colors[600],
                    fontWeight: 700,
                  }}
                >
                  {(user?.fullName || "H").charAt(0).toUpperCase()}
                </Avatar>
                <div style={{ lineHeight: 1.2 }}>
                  <Text
                    strong
                    style={{
                      display: "block",
                      fontSize: 13,
                      color: tokens.colors.surface.textPrimary,
                    }}
                  >
                    {user?.fullName || "HEMANT"}
                  </Text>
                  <Text
                    style={{
                      fontSize: 11,
                      color: tokens.colors.surface.textSecondary,
                    }}
                  >
                    {user?.role?.name || "SUPER ADMIN"}
                  </Text>
                </div>
              </Space>
            </Dropdown>
          </Space>
        </Header>

        <Content style={{ padding: "24px", maxWidth: 1600, width: "100%", margin: "0 auto" }}>
          <Outlet />
        </Content>

        <Footer
          style={{
            textAlign: "center",
            background: "transparent",
            color: tokens.colors.surface.textMuted,
            fontSize: 12,
            padding: "16px 24px",
          }}
        >
          © 2026 Powered by Openlogic Systems • JSA CRM
        </Footer>
      </Layout>
    </Layout>
  );
};
