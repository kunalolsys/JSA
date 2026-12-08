import React, { useEffect, useState } from "react";
import { App, Button, Card, Col, Form, Input, Row, Select, Space, Typography } from "antd";
import { ArrowLeftOutlined, UserAddOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { MOCK_ROLES } from "@/lib/mockData";
import { PageHeader } from "@/components/PageHeader";
import { useThemeTokens } from "@/context/ThemeContext";

const { Text } = Typography;

export const AddSalesAgentPage: React.FC = () => {
  const { message } = App.useApp();
  const { tokens } = useThemeTokens();
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const [roles, setRoles] = useState<any[]>(MOCK_ROLES);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get("/roles/dropdown")
      .then((res) => setRoles(res.data?.data || MOCK_ROLES))
      .catch(() => setRoles(MOCK_ROLES));
  }, []);

  const handleFinish = async (values: any) => {
    setSubmitting(true);
    try {
      await api.post("/sales-agents", values);
      message.success("New Sales Agent account created!");
      navigate("/sales-agents");
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Add Sales Agent"
        description="Create a new CRM agent account with role and multi-source lead access"
        actions={
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate("/sales-agents")}>
            Back to List
          </Button>
        }
      />

      <Card
        style={{
          borderRadius: 14,
          border: `1px solid ${tokens.colors.surface.border}`,
          background: tokens.colors.surface.card,
          maxWidth: 780,
        }}
        styles={{ body: { padding: 28 } }}
      >
        <Form form={form} layout="vertical" onFinish={handleFinish}>
          <Row gutter={[16, 4]}>
            <Col xs={24} md={12}>
              <Form.Item
                name="role"
                label={<Text strong>Role</Text>}
                rules={[{ required: true, message: "Please select a role" }]}
              >
                <Select
                  placeholder="-- Select --"
                  style={{ height: 40 }}
                  options={roles.map((r) => ({ label: r.name, value: r._id }))}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                name="fullName"
                label={<Text strong>Full Name</Text>}
                rules={[{ required: true, message: "Full Name is required" }]}
              >
                <Input placeholder="Enter full name" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                name="email"
                label={<Text strong>Email Address</Text>}
                rules={[
                  { required: true, message: "Email is required" },
                  { type: "email", message: "Invalid email format" },
                ]}
              >
                <Input placeholder="agent@openlogicsys.com" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item name="phoneNumber" label={<Text strong>Phone Number</Text>}>
                <Input placeholder="e.g. 9876543210" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                name="password"
                label={<Text strong>Password</Text>}
                rules={[{ required: true, message: "Password is required" }]}
              >
                <Input.Password placeholder="Enter password" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                name="confirmPassword"
                label={<Text strong>Confirm Password</Text>}
                dependencies={["password"]}
                rules={[
                  { required: true, message: "Please confirm password" },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue("password") === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error("Passwords do not match!"));
                    },
                  }),
                ]}
              >
                <Input.Password placeholder="Re-enter password" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>

            <Col xs={24}>
              <Form.Item
                name="sources"
                label={
                  <Space>
                    <Text strong>Select Source</Text>
                    <Text type="danger" style={{ fontSize: 12 }}>
                      (Multi-select supported)
                    </Text>
                  </Space>
                }
              >
                <Select
                  mode="multiple"
                  allowClear
                  placeholder="Select Lead, Paid, Webinar..."
                  options={[
                    { label: "Lead", value: "Lead" },
                    { label: "Paid", value: "Paid" },
                    { label: "Webinar", value: "Webinar" },
                    { label: "All", value: "All" },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Button
            type="primary"
            htmlType="submit"
            icon={<UserAddOutlined />}
            loading={submitting}
            style={{
              background: "#10B981",
              borderColor: "#10B981",
              height: 42,
              padding: "0 24px",
              borderRadius: 8,
              fontWeight: 600,
              marginTop: 8,
            }}
          >
            Create New Account
          </Button>
        </Form>
      </Card>
    </div>
  );
};
