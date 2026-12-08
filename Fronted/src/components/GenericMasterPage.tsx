import React, { useEffect, useState } from "react";
import { App, Button, Card, Form, Input, Popconfirm, Space, Tooltip, Typography } from "antd";
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import api from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";
import { CommonDataTable, CustomizableColumn } from "@/components/CommonDataTable";
import { CommonDrawerForm } from "@/components/CommonDrawerForm";
import { useThemeTokens } from "@/context/ThemeContext";

const { Text } = Typography;

interface GenericMasterPageProps {
  tableId: string;
  title: string;
  description: string;
  endpoint: string;
  fieldKey: string;
  fieldLabel: string;
  placeholder: string;
  icon: React.ReactNode;
  fallbackData?: any[];
}

export const GenericMasterPage: React.FC<GenericMasterPageProps> = ({
  tableId,
  title,
  description,
  endpoint,
  fieldKey,
  fieldLabel,
  placeholder,
  icon,
  fallbackData = [],
}) => {
  const { message } = App.useApp();
  const { tokens } = useThemeTokens();
  const [items, setItems] = useState<any[]>(fallbackData);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const fetchRecords = async (searchVal = search) => {
    setLoading(true);
    try {
      const res = await api.get(endpoint, {
        params: { page: 1, limit: 100, search: searchVal || undefined },
      });
      setItems(res.data?.data || []);
    } catch {
      if (fallbackData.length > 0) {
        const q = searchVal.trim().toLowerCase();
        setItems(
          q
            ? fallbackData.filter((item) =>
                String(item[fieldKey] || "")
                  .toLowerCase()
                  .includes(q)
              )
            : fallbackData
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchRecords(search), 250);
    return () => clearTimeout(t);
  }, [search, endpoint]);

  const openCreate = () => {
    setEditingItem(null);
    form.resetFields();
    setDrawerOpen(true);
  };

  const openEdit = (record: any) => {
    setEditingItem(record);
    form.setFieldsValue({ [fieldKey]: record[fieldKey] });
    setDrawerOpen(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      if (editingItem) {
        await api.put(`${endpoint}/${editingItem._id}`, values);
        message.success(`${fieldLabel} updated successfully!`);
      } else {
        await api.post(endpoint, values);
        message.success(`${fieldLabel} created successfully!`);
      }
      setDrawerOpen(false);
      fetchRecords();
    } catch (err: any) {
      if (err?.response) {
        message.error(err.response?.data?.message || "Failed to save record.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`${endpoint}/${id}`);
      message.success(`${fieldLabel} deleted successfully!`);
      fetchRecords();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to delete record.");
    }
  };

  const columns: CustomizableColumn[] = [
    {
      key: "srNo",
      title: "#",
      width: 75,
      align: "center",
      locked: true,
      render: (_: any, __: any, idx: number) => (
        <Text style={{ color: tokens.colors.surface.textSecondary, fontWeight: 600 }}>
          {idx + 1}
        </Text>
      ),
    },
    {
      key: fieldKey,
      title: fieldLabel,
      dataIndex: fieldKey,
      render: (val: string) => (
        <Text strong style={{ color: tokens.colors.surface.textPrimary }}>
          {val}
        </Text>
      ),
    },
    {
      key: "createdAt",
      title: "Created At",
      dataIndex: "createdAt",
      width: 180,
      defaultVisible: false,
      render: (val: string) => (val ? new Date(val).toLocaleDateString() : "—"),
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
          <Tooltip title="Edit">
            <Button
              type="text"
              icon={<EditOutlined style={{ color: tokens.colors[600] }} />}
              onClick={() => openEdit(record)}
            />
          </Tooltip>
          <Popconfirm
            title={`Delete "${record[fieldKey]}"?`}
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
        title={title}
        description={description}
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
            Add New {fieldLabel}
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
          tableId={tableId}
          columns={columns}
          dataSource={items}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder={`Search ${fieldLabel.toLowerCase()}...`}
          onRefresh={() => fetchRecords()}
          scrollX={650}
        />
      </Card>

      <CommonDrawerForm
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingItem ? `Edit ${fieldLabel}` : `Add New ${fieldLabel}`}
        subtitle={
          editingItem
            ? `Updating "${editingItem[fieldKey]}"`
            : `Create a new ${fieldLabel.toLowerCase()} record`
        }
        icon={icon}
        loading={saving}
        submitLabel={editingItem ? "Update" : "Submit"}
        onSubmit={handleSave}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name={fieldKey}
            label={<Text strong>{fieldLabel}</Text>}
            rules={[{ required: true, message: `${fieldLabel} is required` }]}
          >
            <Input
              placeholder={placeholder}
              style={{ height: 42, borderRadius: 8 }}
            />
          </Form.Item>
        </Form>
      </CommonDrawerForm>
    </div>
  );
};
