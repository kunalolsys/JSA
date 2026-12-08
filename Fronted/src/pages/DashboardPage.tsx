import React from "react";
import { Button, Card, Col, Progress, Row, Space, Tag, Typography } from "antd";
import {
  DollarOutlined,
  FileAddOutlined,
  FilterOutlined,
  RiseOutlined,
  TeamOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { useThemeTokens } from "@/context/ThemeContext";

const { Title, Text } = Typography;

export const DashboardPage: React.FC = () => {
  const { tokens } = useThemeTokens();
  const navigate = useNavigate();

  return (
    <div>
      <PageHeader
        title="Executive CRM Dashboard"
        description="Real-time overview of leads, conversions, sales agent activity, and due payments"
        actions={
          <Space>
            <Button
              icon={<FilterOutlined />}
              onClick={() => navigate("/reports/filter")}
            >
              Report Filter
            </Button>
            <Button
              type="primary"
              icon={<FileAddOutlined />}
              onClick={() => navigate("/leads/direct-entry")}
              style={{
                background: tokens.colors[600],
                borderColor: tokens.colors[600],
                borderRadius: 8,
                fontWeight: 600,
              }}
            >
              Direct Entry Form
            </Button>
          </Space>
        }
      />

      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            icon={<UnorderedListOutlined />}
            label="Total CRM Leads"
            value="9,241"
            trend="+14.2% this month"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            icon={<RiseOutlined />}
            label="CFH Active Pipeline"
            value="1,482"
            trend="+8.4% conversion"
            accentColor="#10B981"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            icon={<TeamOutlined />}
            label="Active Sales Agents"
            value="15"
            trend="3 Managers • 12 Executives"
            accentColor="#0EA5E9"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            icon={<DollarOutlined />}
            label="Pending Due Payments"
            value="₹4,85,000"
            trend="28 accounts due"
            accentColor="#F59E0B"
          />
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card
            title={<Title level={5} style={{ margin: 0 }}>Lead Acquisition by Source</Title>}
            style={{
              borderRadius: 14,
              border: `1px solid ${tokens.colors.surface.border}`,
              background: tokens.colors.surface.card,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <Text strong>Organic Lead</Text>
                  <Text type="secondary">4,520 (49%)</Text>
                </div>
                <Progress percent={49} strokeColor={tokens.colors[600]} showInfo={false} />
              </div>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <Text strong>Paid Campaigns</Text>
                  <Text type="secondary">2,860 (31%)</Text>
                </div>
                <Progress percent={31} strokeColor="#0EA5E9" showInfo={false} />
              </div>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <Text strong>Webinar Registrations</Text>
                  <Text type="secondary">1,861 (20%)</Text>
                </div>
                <Progress percent={20} strokeColor="#10B981" showInfo={false} />
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card
            title={<Title level={5} style={{ margin: 0 }}>Quick Module Shortcuts</Title>}
            style={{
              borderRadius: 14,
              border: `1px solid ${tokens.colors.surface.border}`,
              background: tokens.colors.surface.card,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <Button block style={{ textAlign: "left", height: 40 }} onClick={() => navigate("/leads")}>
                Open Customizable Lead List (Drag & Reorder Columns)
              </Button>
              <Button block style={{ textAlign: "left", height: 40 }} onClick={() => navigate("/sales-agents/add")}>
                Register New Sales Agent
              </Button>
              <Button block style={{ textAlign: "left", height: 40 }} onClick={() => navigate("/reports/due-payments")}>
                View Due Payment List
              </Button>
              <Button block style={{ textAlign: "left", height: 40 }} onClick={() => navigate("/settings/tags")}>
                Configure Tags & Business Categories
              </Button>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
};
