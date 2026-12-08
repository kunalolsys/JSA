import React, { useEffect, useState } from "react";
import {
  App,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  Row,
  Select,
  Space,
  Typography,
} from "antd";
import { ArrowLeftOutlined, SaveOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import {
  MOCK_BUSINESS_CATEGORIES,
  MOCK_CATEGORIES,
  MOCK_TAGS,
} from "@/lib/mockData";
import { PageHeader } from "@/components/PageHeader";
import { useThemeTokens } from "@/context/ThemeContext";

const { Text } = Typography;

export const DirectEntryPage: React.FC = () => {
  const { message } = App.useApp();
  const { tokens } = useThemeTokens();
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const [nextCode, setNextCode] = useState("JSA-14415");
  const [bizCategories, setBizCategories] = useState<any[]>(MOCK_BUSINESS_CATEGORIES);
  const [categories, setCategories] = useState<any[]>(MOCK_CATEGORIES);
  const [tags, setTags] = useState<any[]>(MOCK_TAGS);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [codeRes, bcRes, catRes, tagRes] = await Promise.allSettled([
          api.get("/leads/next-code"),
          api.get("/business-categories/dropdown"),
          api.get("/categories/dropdown"),
          api.get("/tags/dropdown"),
        ]);
        if (codeRes.status === "fulfilled") {
          setNextCode(codeRes.value.data?.data?.nextCode || "JSA-14415");
        }
        if (bcRes.status === "fulfilled") {
          setBizCategories(bcRes.value.data?.data || MOCK_BUSINESS_CATEGORIES);
        }
        if (catRes.status === "fulfilled") {
          setCategories(catRes.value.data?.data || MOCK_CATEGORIES);
        }
        if (tagRes.status === "fulfilled") {
          setTags(tagRes.value.data?.data || MOCK_TAGS);
        }
      } catch {
        // use fallback data
      }
    };
    loadDropdowns();
  }, []);

  const handleSubmit = async (values: any) => {
    setSubmitting(true);
    try {
      const res = await api.post("/leads", values);
      message.success(
        `Lead ${res.data?.data?.code || nextCode} created successfully!`
      );
      navigate("/leads");
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to save Direct Entry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Direct Entry Form"
        description="Register a new direct lead with auto-generated sequential JSA code"
        actions={
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate("/leads")}>
            Back to Lead List
          </Button>
        }
      />

      <Card
        style={{
          borderRadius: 14,
          border: `1px solid ${tokens.colors.surface.border}`,
          background: tokens.colors.surface.card,
          maxWidth: 960,
        }}
        styles={{ body: { padding: 28 } }}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Text
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: tokens.colors.surface.textMuted,
              display: "block",
              marginBottom: 14,
            }}
          >
            Lead Identification & Contact
          </Text>

          <Row gutter={[16, 4]}>
            <Col xs={24} md={8}>
              <Form.Item label={<Text strong>Code</Text>}>
                <Input
                  value={nextCode}
                  disabled
                  style={{
                    height: 40,
                    borderRadius: 8,
                    fontFamily: tokens.fonts.mono,
                    fontWeight: 700,
                  }}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="source" label={<Text strong>Source</Text>}>
                <Input placeholder="e.g. Lead, Paid, Webinar, Reference" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="businessOwnerName" label={<Text strong>Business Owner Name</Text>}>
                <Input placeholder="Full name of owner" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item
                name="email"
                label={<Text strong>Email</Text>}
                rules={[{ type: "email", message: "Enter a valid email" }]}
              >
                <Input placeholder="owner@company.com" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item
                name="whatsappNumber"
                label={<Text strong>WhatsApp Number</Text>}
                rules={[{ required: true, message: "WhatsApp Number is required" }]}
              >
                <Input placeholder="e.g. 9625222601" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="mobileNumber" label={<Text strong>Mobile Number</Text>}>
                <Input placeholder="Alternate contact number" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>
          </Row>

          <Divider />

          <Text
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: tokens.colors.surface.textMuted,
              display: "block",
              marginBottom: 14,
            }}
          >
            Business & Classification Details
          </Text>

          <Row gutter={[16, 4]}>
            <Col xs={24} md={8}>
              <Form.Item name="companyName" label={<Text strong>Company Name</Text>}>
                <Input placeholder="Enter company name" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item
                name="designation"
                label={<Text strong>Designation</Text>}
                rules={[{ required: true, message: "Designation is required" }]}
              >
                <Select
                  placeholder="-- Select --"
                  style={{ height: 40 }}
                  options={[
                    { label: "Owner / Proprietor", value: "Proprietor" },
                    { label: "Director", value: "Director" },
                    { label: "Partner", value: "Partner" },
                    { label: "CEO / Founder", value: "CEO / Founder" },
                    { label: "Manager", value: "Manager" },
                  ]}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="businessCategory" label={<Text strong>Business Category</Text>}>
                <Select
                  showSearch
                  allowClear
                  optionFilterProp="label"
                  placeholder="-- Select --"
                  style={{ height: 40 }}
                  options={bizCategories.map((b) => ({
                    label: b.name || b.categoryName,
                    value: b._id,
                  }))}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="annualTurnover" label={<Text strong>Annual Turnover</Text>}>
                <Select
                  allowClear
                  placeholder="-- Select --"
                  style={{ height: 40 }}
                  options={[
                    { label: "Below 1 Cr", value: "Below 1 Cr" },
                    { label: "1 Cr - 5 Cr", value: "1 Cr - 5 Cr" },
                    { label: "5 Cr - 10 Cr", value: "5 Cr - 10 Cr" },
                    { label: "10 Cr - 25 Cr", value: "10 Cr - 25 Cr" },
                    { label: "25 Cr+", value: "25 Cr+" },
                  ]}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="category" label={<Text strong>Category</Text>}>
                <Select
                  showSearch
                  allowClear
                  optionFilterProp="label"
                  placeholder="-- Select --"
                  style={{ height: 40 }}
                  options={categories.map((c) => ({
                    label: c.name,
                    value: c._id,
                  }))}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="tags" label={<Text strong>Tags</Text>}>
                <Select
                  mode="multiple"
                  allowClear
                  optionFilterProp="label"
                  placeholder="Select tags..."
                  options={tags.map((t) => ({
                    label: t.name,
                    value: t._id,
                  }))}
                />
              </Form.Item>
            </Col>

            <Col xs={24}>
              <Form.Item
                name="descriptionOfBusiness"
                label={<Text strong>Description of Business</Text>}
              >
                <Input.TextArea rows={3} placeholder="Describe business products or services..." />
              </Form.Item>
            </Col>
          </Row>

          <Divider />

          <Text
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: tokens.colors.surface.textMuted,
              display: "block",
              marginBottom: 14,
            }}
          >
            Internal Codes & Address
          </Text>

          <Row gutter={[16, 4]}>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="gm" label={<Text strong>GM</Text>}>
                <Input placeholder="GM" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="te" label={<Text strong>TE</Text>}>
                <Input placeholder="TE" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="wsCode" label={<Text strong>WS Code</Text>}>
                <Input placeholder="e.g. FHCR" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="gstNumber" label={<Text strong>GST Number</Text>}>
                <Input placeholder="GSTIN" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="city" label={<Text strong>City</Text>}>
                <Input placeholder="City" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="state" label={<Text strong>State</Text>}>
                <Input placeholder="State" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="country" label={<Text strong>Country</Text>} initialValue="INDIA">
                <Input placeholder="Country" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="address" label={<Text strong>Full Address</Text>}>
                <Input placeholder="Street, Sector, Landmark, PIN" style={{ height: 40, borderRadius: 8 }} />
              </Form.Item>
            </Col>
          </Row>

          <Space style={{ marginTop: 12 }}>
            <Button
              type="primary"
              htmlType="submit"
              icon={<SaveOutlined />}
              loading={submitting}
              style={{
                background: tokens.colors[600],
                borderColor: tokens.colors[600],
                height: 42,
                padding: "0 24px",
                borderRadius: 8,
                fontWeight: 600,
              }}
            >
              Submit Direct Entry
            </Button>
            <Button onClick={() => form.resetFields()} style={{ height: 42, borderRadius: 8 }}>
              Reset Form
            </Button>
          </Space>
        </Form>
      </Card>
    </div>
  );
};
