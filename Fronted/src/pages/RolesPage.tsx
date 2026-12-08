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
  PlusOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import api from "@/lib/api";
import { MOCK_PERMISSIONS, MOCK_ROLES } from "@/lib/mockData";
import { PageHeader } from "@/components/PageHeader";
import { CommonDataTable, CustomizableColumn } from "@/components/CommonDataTable";
import { CommonDrawerForm } from "@/components/CommonDrawerForm";
import { useThemeTokens } from "@/context/ThemeContext";

const { Text } = Typography;

export const RolesPage: React.FC = () => {
  const { message } = App.useApp();
  const { tokens } = useThemeTokens();

  const [roles, setRoles] = useState<any[]>(MOCK_ROLES);
  const [permissions, setPermissions] = useState<any[]>(MOCK_PERMISSIONS);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const fetchRoles = async (q = search) => {
    setLoading(true);
    try {
      const [rolesRes, permRes] = await Promise.allSettled([
        api.get("/roles", { params: { page: 1, limit: 100, search: q || undefined } }),
        api.get("/permissions/dropdown"),
      ]);
      if (rolesRes.status === "fulfilled") setRoles(rolesRes.value.data?.data || []);
      if (permRes.status === "fulfilled")
        setPermissions(permRes.value.data?.data || MOCK_PERMISSIONS);
    } catch {
      setRoles(MOCK_ROLES);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchRoles(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const openCreate = () => {
    setEditingRole(null);
    form.resetFields();
    setDrawerOpen(true);
  };

  const openEdit = (record: any) => {
    setEditingRole(record);
    form.setFieldsValue({
      name: record.name,
      permissions: (record.permissions || []).map((p: any) =>
        typeof p === "object" ? p._id : p
      ),
    });
    setDrawerOpen(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      if (editingRole) {
        await api.put(`/roles/${editingRole._id}`, values);
        message.success("Role updated successfully!");
      } else {
        await api.post("/roles", values);
        message.success("Role created successfully!");
      }
      setDrawerOpen(false);
      fetchRoles();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to save role.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/roles/${id}`);
      message.success("Role deleted successfully!");
      fetchRoles();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to delete role.");
    }
  };

  const columns: CustomizableColumn[] = [
    {
      key: "srNo",
      title: "#",
      width: 75,
      align: "center",
      locked: true,
      render: (_: any, __: any, idx: number) => idx + 1,
    },
    {
      key: "name",
      title: "Role Name",
      dataIndex: "name",
      width: 220,
      render: (name: string) => <Text strong>{name}</Text>,
    },
    {
      key: "permissions",
      title: "Assigned Permissions",
      render: (_: any, r: any) => {
        const list = r.permissions || [];
        if (String(r.name).toLowerCase() === "super admin") {
          return <Tag color="gold">All System Permissions</Tag>;
        }
        return list.length > 0 ? (
          <Space wrap size={4}>
            {list.slice(0, 5).map((p: any) => (
              <Tag key={p._id || p} color="blue">
                {p.name || p}
              </Tag>
            ))}
            {list.length > 5 && <Tag>+{list.length - 5} more</Tag>}
          </Space>
        ) : (
          <Text type="secondary">None assigned</Text>
        );
      },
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
          <Tooltip title="Edit Role">
            <Button
              type="text"
              icon={<EditOutlined style={{ color: tokens.colors[600] }} />}
              onClick={() => openEdit(record)}
            />
          </Tooltip>
          <Popconfirm
            title={`Delete "${record.name}"?`}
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
        title="Manage Roles"
        description="Configure system roles and map granular permission keys"
        actions={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={openCreate}
            style={{
              background: tokens.colors[600],
              borderColor: tokens.colors[600],
              borderRadius: 8,
              fontWeight: 600,
            }}
          >
            Add New Role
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
          tableId="jsa_roles_table"
          columns={columns}
          dataSource={roles}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search roles..."
          onRefresh={() => fetchRoles()}
          scrollX={750}
        />
      </Card>

      <CommonDrawerForm
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingRole ? "Edit Role" : "Create New Role"}
        icon={<SafetyCertificateOutlined />}
        loading={saving}
        onSubmit={handleSave}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label={<Text strong>Role Name</Text>} rules={[{ required: true }]}>
            <Input placeholder="e.g. Sales Manager" style={{ height: 40, borderRadius: 8 }} />
          </Form.Item>
          <Form.Item name="permissions" label={<Text strong>Permissions</Text>}>
            <Select
              mode="multiple"
              allowClear
              optionFilterProp="label"
              placeholder="Select permissions..."
              options={permissions.map((p) => ({ label: p.name, value: p._id }))}
            />
          </Form.Item>
        </Form>
      </CommonDrawerForm>
    </div>
  );
};
