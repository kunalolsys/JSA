import React, { useState } from "react";
import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  Row,
  Select,
  Space,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import {
  DownloadOutlined,
  FilterOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import api from "@/lib/api";
import {
  MOCK_BUSINESS_CATEGORIES,
  MOCK_CATEGORIES,
  MOCK_LEADS,
  MOCK_SALES_AGENTS,
  MOCK_TAGS,
} from "@/lib/mockData";
import { PageHeader } from "@/components/PageHeader";
import { CommonDataTable, CustomizableColumn } from "@/components/CommonDataTable";
import { CommonCodeBadge } from "@/components/CommonCodeBadge";
import { CommonStatusTag } from "@/components/CommonStatusTag";
import { useThemeTokens } from "@/context/ThemeContext";

const { Text } = Typography;

export const ReportFilterPage: React.FC = () => {
  const { message } = App.useApp();
  const { tokens } = useThemeTokens();
  const [form] = Form.useForm();

  const [results, setResults] = useState<any[]>(MOCK_LEADS);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const buildPayload = () => {
    const raw = form.getFieldsValue();
    return {
      ...raw,
      fromDate: raw.fromDate ? raw.fromDate.format("YYYY-MM-DD") : undefined,
      toDate: raw.toDate ? raw.toDate.format("YYYY-MM-DD") : undefined,
    };
  };

  const handleFilter = async () => {
    setLoading(true);
    try {
      const payload = buildPayload();
      const res = await api.post("/reports/filter", payload);
      setResults(res.data?.data || []);
      message.success("Report filtered successfully");
    } catch {
      message.info("Showing local preview results (connect backend for live DB filter).");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    form.resetFields();
    setResults(MOCK_LEADS);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const payload = buildPayload();
      const res = await api.post("/reports/export", payload, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "jsa_crm_leads_report.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      message.error("Export requires active backend connection.");
    } finally {
      setExporting(false);
    }
  };

  const columns: CustomizableColumn[] = [
    {
      key: "code",
      title: "Code",
      dataIndex: "code",
      width: 125,
      fixed: "left",
      locked: true,
      render: (c: string) => <CommonCodeBadge code={c} />,
    },
    {
      key: "businessOwnerName",
      title: "Business Owner Name",
      dataIndex: "businessOwnerName",
      width: 190,
      render: (v: string) => <Text strong>{v}</Text>,
    },
    { key: "email", title: "Email", dataIndex: "email", width: 210 },
    { key: "whatsappNumber", title: "WhatsApp No", dataIndex: "whatsappNumber", width: 145 },
    { key: "mobileNumber", title: "Contact No2", dataIndex: "mobileNumber", width: 145 },
    { key: "companyName", title: "Company Name", dataIndex: "companyName", width: 210 },
    { key: "bor", title: "BOR", dataIndex: "bor", width: 95 },
    { key: "gstNumber", title: "GST Number", dataIndex: "gstNumber", width: 155 },
    { key: "address", title: "Address", dataIndex: "address", width: 230 },
    { key: "city", title: "City", dataIndex: "city", width: 145 },
    { key: "state", title: "State", dataIndex: "state", width: 145 },
    { key: "country", title: "Country", dataIndex: "country", width: 115 },
    {
      key: "source",
      title: "Source",
      dataIndex: "source",
      width: 165,
      render: (v: string) => <Tag color="geekblue">{v}</Tag>,
    },
    {
      key: "leadType",
      title: "Lead Type",
      dataIndex: "leadType",
      width: 115,
      render: (v: string) => <CommonStatusTag status={v} />,
    },
    { key: "wsCode", title: "WS Code", dataIndex: "wsCode", width: 115 },
    { key: "payThr", title: "Pay Thr.", dataIndex: "payThr", width: 115 },
  ];

  return (
    <div>
      <PageHeader
        title="Report Filter"
        description="Multi-dimensional lead & sales intelligence filter with Excel export"
      />

      {/* Filter Panel matching screenshot fields */}
      <Card
        style={{
          borderRadius: 14,
          border: `1px solid ${tokens.colors.surface.border}`,
          background: tokens.colors.surface.card,
          marginBottom: 20,
        }}
        styles={{ body: { padding: 20 } }}
      >
        <Form form={form} layout="vertical" initialValues={{ type: "All", leadStage: "All", salesPerson: "All", showRow: 10 }}>
          <Row gutter={[14, 4]}>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="code" label={<Text strong style={{ fontSize: 12 }}>Code</Text>}>
                <Input placeholder="e.g. JSA-14415" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="keyword" label={<Text strong style={{ fontSize: 12 }}>Name / Email / Contact No</Text>}>
                <Input placeholder="Search keyword..." />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="type" label={<Text strong style={{ fontSize: 12 }}>Type</Text>}>
                <Select
                  options={[
                    { label: "All", value: "All" },
                    { label: "LEAD", value: "LEAD" },
                    { label: "DIRECT", value: "DIRECT" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="workshop" label={<Text strong style={{ fontSize: 12 }}>Workshop</Text>}>
                <Select
                  allowClear
                  placeholder="Select"
                  options={[
                    { label: "CFH Workshop", value: "CFH" },
                    { label: "FC21 Workshop", value: "FC21" },
                  ]}
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} md={6}>
              <Form.Item name="leadStage" label={<Text strong style={{ fontSize: 12 }}>Lead Stage</Text>}>
                <Select
                  options={[
                    { label: "All", value: "All" },
                    { label: "New", value: "New" },
                    { label: "Qualified", value: "Qualified" },
                    { label: "Converted", value: "Converted" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="salesPerson" label={<Text strong style={{ fontSize: 12 }}>Sales Person</Text>}>
                <Select
                  options={[
                    { label: "All", value: "All" },
                    ...MOCK_SALES_AGENTS.map((u) => ({
                      label: u.fullName,
                      value: u._id,
                    })),
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="fromDate" label={<Text strong style={{ fontSize: 12 }}>From Date</Text>}>
                <DatePicker style={{ width: "100%" }} format="DD-MM-YYYY" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="toDate" label={<Text strong style={{ fontSize: 12 }}>To Date</Text>}>
                <DatePicker style={{ width: "100%" }} format="DD-MM-YYYY" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} md={6}>
              <Form.Item name="dataSource" label={<Text strong style={{ fontSize: 12 }}>Data Source</Text>}>
                <Input placeholder="e.g. Lead, Paid, Webinar" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="city" label={<Text strong style={{ fontSize: 12 }}>City</Text>}>
                <Input placeholder="City" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="state" label={<Text strong style={{ fontSize: 12 }}>State</Text>}>
                <Input placeholder="State" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="country" label={<Text strong style={{ fontSize: 12 }}>Country</Text>}>
                <Input placeholder="Country" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} md={6}>
              <Form.Item name="showRow" label={<Text strong style={{ fontSize: 12 }}>Show Row</Text>}>
                <Select
                  options={[
                    { label: "10", value: 10 },
                    { label: "25", value: 25 },
                    { label: "50", value: 50 },
                    { label: "100", value: 100 },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="designation" label={<Text strong style={{ fontSize: 12 }}>Designation</Text>}>
                <Select
                  allowClear
                  placeholder="--Select--"
                  options={[
                    { label: "Director", value: "Director" },
                    { label: "Proprietor", value: "Proprietor" },
                    { label: "Partner", value: "Partner" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="annualTurnover" label={<Text strong style={{ fontSize: 12 }}>Annual Turnover</Text>}>
                <Select
                  allowClear
                  placeholder="--Select--"
                  options={[
                    { label: "1 Cr - 5 Cr", value: "1 Cr - 5 Cr" },
                    { label: "5 Cr - 10 Cr", value: "5 Cr - 10 Cr" },
                    { label: "10 Cr - 25 Cr", value: "10 Cr - 25 Cr" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="gm" label={<Text strong style={{ fontSize: 12 }}>GM</Text>}>
                <Input placeholder="GM" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} md={6}>
              <Form.Item name="te" label={<Text strong style={{ fontSize: 12 }}>TE</Text>}>
                <Input placeholder="TE" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="wsCode" label={<Text strong style={{ fontSize: 12 }}>WS Code</Text>}>
                <Input placeholder="WS Code" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="payThr" label={<Text strong style={{ fontSize: 12 }}>Pay Thr.</Text>}>
                <Input placeholder="Payment Mode" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Item name="businessCategory" label={<Text strong style={{ fontSize: 12 }}>Business Category</Text>}>
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="--Select--"
                  options={MOCK_BUSINESS_CATEGORIES.map((b) => ({
                    label: b.categoryName,
                    value: b._id,
                  }))}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item name="tags" label={<Text strong style={{ fontSize: 12 }}>Tag (Multi-Select)</Text>}>
                <Select
                  mode="multiple"
                  allowClear
                  placeholder="Select Tags..."
                  options={MOCK_TAGS.map((t) => ({ label: t.name, value: t._id }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="categories" label={<Text strong style={{ fontSize: 12 }}>Category (Multi-Select)</Text>}>
                <Select
                  mode="multiple"
                  allowClear
                  placeholder="Select Categories..."
                  options={MOCK_CATEGORIES.map((c) => ({ label: c.name, value: c._id }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8} style={{ display: "flex", alignItems: "flex-end", paddingBottom: 24 }}>
              <Space>
                <Tooltip title="Apply Filters">
                  <Button
                    type="primary"
                    icon={<FilterOutlined />}
                    onClick={handleFilter}
                    loading={loading}
                    style={{ background: "#10B981", borderColor: "#10B981", fontWeight: 600 }}
                  >
                    Filter
                  </Button>
                </Tooltip>
                <Tooltip title="Reset Filters">
                  <Button
                    danger
                    type="primary"
                    icon={<ReloadOutlined />}
                    onClick={handleReset}
                  >
                    Reset
                  </Button>
                </Tooltip>
                <Tooltip title="Export Filtered Report to Excel">
                  <Button
                    type="primary"
                    icon={<DownloadOutlined />}
                    loading={exporting}
                    onClick={handleExport}
                    style={{ background: tokens.colors[600], borderColor: tokens.colors[600] }}
                  >
                    Export Excel
                  </Button>
                </Tooltip>
              </Space>
            </Col>
          </Row>
        </Form>
      </Card>

      <Card
        style={{
          borderRadius: 14,
          border: `1px solid ${tokens.colors.surface.border}`,
          background: tokens.colors.surface.card,
        }}
        styles={{ body: { padding: 20 } }}
      >
        <CommonDataTable
          tableId="jsa_report_filter_table"
          columns={columns}
          dataSource={results}
          loading={loading}
          scrollX={2400}
        />
      </Card>
    </div>
  );
};
