import React, { useEffect, useState } from "react";
import {
  App,
  Button,
  Card,
  Form,
  Input,
  Popconfirm,
  Select,
  Space,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import {
  DeleteOutlined,
  EditOutlined,
  TeamOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { MOCK_ROLES, MOCK_SALES_AGENTS } from "@/lib/mockData";
import { PageHeader } from "@/components/PageHeader";
import { CommonDataTable, CustomizableColumn } from "@/components/CommonDataTable";
import { CommonDrawerForm } from "@/components/CommonDrawerForm";
import { useThemeTokens } from "@/context/ThemeContext";

const { Text } = Typography;

export const SalesAgentListPage: React.FC = () => {
  const { message } = App.useApp();
  const { tokens } = useThemeTokens();
  const navigate = useNavigate();

  const [agents, setAgents] = useState<any[]>(MOCK_SALES_AGENTS);
  const [roles, setRoles] = useState<any[]>(MOCK_ROLES);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const fetchAgents = async (q = search) => {
    setLoading(true);
    try {
      const [agentsRes, rolesRes] = await Promise.allSettled([
        api.get("/sales-agents", {
          params: { page: 1, limit: 100, search: q || undefined },
        }),
        api.get("/roles/dropdown"),
      ]);
      if (agentsRes.status === "fulfilled") {
        setAgents(agentsRes.value.data?.data || []);
      }
      if (rolesRes.status === "fulfilled") {
        setRoles(rolesRes.value.data?.data || MOCK_ROLES);
      }
    } catch {
      const query = q.trim().toLowerCase();
      setAgents(
        query
          ? MOCK_SALES_AGENTS.filter(
              (a) =>
                a.fullName.toLowerCase().includes(query) ||
                a.email.toLowerCase().includes(query)
            )
          : MOCK_SALES_AGENTS
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchAgents(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const handleOpenEdit = (record: any) => {
    setEditingAgent(record);
    form.setFieldsValue({
      role: record.role?._id || record.role,
      fullName: record.fullName,
      email: record.email,
      phoneNumber: record.phoneNumber === "NA" ? "" : record.phoneNumber,
      sources: record.sources || ["All"],
    });
    setDrawerOpen(true);
  };

  const handleUpdate = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      await api.put(`/sales-agents/${editingAgent._id}`, values);
      message.success("Sales Agent updated successfully!");
      setDrawerOpen(false);
      fetchAgents();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to update agent.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/sales-agents/${id}`);
      message.success("Sales Agent deleted successfully!");
      fetchAgents();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to delete agent.");
    }
  };

  const columns: CustomizableColumn[] = [
    {
      key: "srNo",
      title: "#",
      width: 70,
      align: "center",
      locked: true,
      render: (_: any, __: any, idx: number) => idx + 1,
    },
    {
      key: "role",
      title: "Role",
      width: 150,
      render: (_: any, r: any) => (
        <Tag color="purple" style={{ fontWeight: 600 }}>
          {r.role?.name || "Sales Person"}
        </Tag>
      ),
    },
    {
      key: "fullName",
      title: "Name",
      dataIndex: "fullName",
      width: 200,
      render: (name: string) => <Text strong>{name}</Text>,
    },
    {
      key: "email",
      title: "Email",
      dataIndex: "email",
      width: 230,
    },
    {
      key: "phoneNumber",
      title: "Mobile No",
      dataIndex: "phoneNumber",
      width: 150,
      render: (p: string) => p || "NA",
    },
    {
      key: "sources",
      title: "Source",
      dataIndex: "sources",
      width: 220,
      render: (srcs: string[]) => (
        <Space wrap size={4}>
          {(srcs && srcs.length > 0 ? srcs : ["All"]).map((s, idx) => (
            <Tag key={`${s}-${idx}`} color="blue">
              {s}
            </Tag>
          ))}
        </Space>
      ),
    },
    {
      key: "actions",
      title: "Action",
      width: 120,
      align: "center",
      fixed: "right",
      locked: true,
      render: (_: any, record: any) => (
        <Space size="small">
          <Tooltip title="Edit Sales Agent">
            <Button
              type="text"
              icon={<EditOutlined style={{ color: tokens.colors[600] }} />}
              onClick={() => handleOpenEdit(record)}
            />
          </Tooltip>
          <Popconfirm
            title={`Delete "${record.fullName}"?`}
            onConfirm={() => handleDelete(record._id)}
            okButtonProps={{ danger: true }}
          >
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Sales Agent List"
        description="Manage CRM users, assign roles, and control lead source visibility"
        actions={
          <Button
            type="primary"
            icon={<UserAddOutlined />}
            onClick={() => navigate("/sales-agents/add")}
            style={{
              background: "#EAB308",
              borderColor: "#EAB308",
              color: "#0F172A",
              borderRadius: 8,
              fontWeight: 700,
            }}
          >
            New Agent Register
          </Button>
        }
      />

      <Card
        style={{
          borderRadius: 14,
          border: `1px solid ${tokens.colors.surface.border}`,
          background: tokens.colors.surface.card,
        }}
        styles={{ body: { padding: 20 } }}
      >
        <CommonDataTable
          tableId="jsa_sales_agents_table"
          columns={columns}
          dataSource={agents}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search users by name, email, mobile..."
          onRefresh={() => fetchAgents()}
          scrollX={1100}
        />
      </Card>

      <CommonDrawerForm
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Edit Sales Agent"
        subtitle={editingAgent ? `Updating ${editingAgent.fullName}` : ""}
        icon={<TeamOutlined />}
        loading={saving}
        submitLabel="Save Changes"
        onSubmit={handleUpdate}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="role" label={<Text strong>Role</Text>} rules={[{ required: true }]}>
            <Select
              options={roles.map((r) => ({ label: r.name, value: r._id }))}
            />
          </Form.Item>
          <Form.Item name="fullName" label={<Text strong>Full Name</Text>} rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label={<Text strong>Email Address</Text>} rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phoneNumber" label={<Text strong>Phone Number</Text>}>
            <Input />
          </Form.Item>
          <Form.Item name="sources" label={<Text strong>Assigned Sources</Text>}>
            <Select
              mode="multiple"
              options={[
                { label: "All", value: "All" },
                { label: "Lead", value: "Lead" },
                { label: "Paid", value: "Paid" },
                { label: "Webinar", value: "Webinar" },
              ]}
            />
          </Form.Item>
        </Form>
      </CommonDrawerForm>
    </div>
  );
};
