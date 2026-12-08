import React, { useEffect, useState } from "react";
import { Button, Card, Space, Tag, Typography } from "antd";
import {
  FileAddOutlined,
  ImportOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { MOCK_LEADS } from "@/lib/mockData";
import { PageHeader } from "@/components/PageHeader";
import { CommonDataTable, CustomizableColumn } from "@/components/CommonDataTable";
import { CommonCodeBadge } from "@/components/CommonCodeBadge";
import { CommonStatusTag } from "@/components/CommonStatusTag";
import { CommonImportModal } from "@/components/CommonImportModal";
import { useThemeTokens } from "@/context/ThemeContext";

const { Text } = Typography;

export const LeadListPage: React.FC = () => {
  const { tokens } = useThemeTokens();
  const navigate = useNavigate();

  const [leads, setLeads] = useState<any[]>(MOCK_LEADS);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [importModalOpen, setImportModalOpen] = useState(false);

  const fetchLeads = async (searchQuery = search) => {
    setLoading(true);
    try {
      const res = await api.get("/leads", {
        params: { page: 1, limit: 100, search: searchQuery || undefined },
      });
      setLeads(res.data?.data || []);
    } catch {
      const q = searchQuery.trim().toLowerCase();
      setLeads(
        q
          ? MOCK_LEADS.filter(
              (l) =>
                l.businessOwnerName.toLowerCase().includes(q) ||
                l.email.toLowerCase().includes(q) ||
                l.whatsappNumber.toLowerCase().includes(q) ||
                l.companyName.toLowerCase().includes(q) ||
                l.code.toLowerCase().includes(q)
            )
          : MOCK_LEADS
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchLeads(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  // All 15+ columns from screenshot with drag-and-drop & column visibility support
  const columns: CustomizableColumn[] = [
    {
      key: "code",
      title: "Code",
      dataIndex: "code",
      width: 130,
      fixed: "left",
      locked: true,
      render: (code: string) => <CommonCodeBadge code={code} />,
    },
    {
      key: "businessOwnerName",
      title: "Business Owner Name",
      dataIndex: "businessOwnerName",
      width: 200,
      render: (val: string) => (
        <Text strong style={{ color: tokens.colors.surface.textPrimary }}>
          {val || "—"}
        </Text>
      ),
    },
    {
      key: "email",
      title: "Email",
      dataIndex: "email",
      width: 220,
      render: (val: string) => val || "—",
    },
    {
      key: "whatsappNumber",
      title: "WhatsApp No",
      dataIndex: "whatsappNumber",
      width: 150,
    },
    {
      key: "mobileNumber",
      title: "Contact No2",
      dataIndex: "mobileNumber",
      width: 150,
      render: (val: string) => val || "NA",
    },
    {
      key: "companyName",
      title: "Company Name",
      dataIndex: "companyName",
      width: 220,
      render: (val: string) => val || "—",
    },
    {
      key: "bor",
      title: "BOR",
      dataIndex: "bor",
      width: 100,
      render: (val: string) => val || "NA",
    },
    {
      key: "gstNumber",
      title: "GST Number",
      dataIndex: "gstNumber",
      width: 160,
      render: (val: string) => val || "NA",
    },
    {
      key: "address",
      title: "Address",
      dataIndex: "address",
      width: 250,
      render: (val: string) => val || "NA",
    },
    {
      key: "city",
      title: "City",
      dataIndex: "city",
      width: 150,
      render: (val: string) => val || "NA",
    },
    {
      key: "state",
      title: "State",
      dataIndex: "state",
      width: 150,
      render: (val: string) => val || "NA",
    },
    {
      key: "country",
      title: "Country",
      dataIndex: "country",
      width: 120,
      render: (val: string) => val || "INDIA",
    },
    {
      key: "source",
      title: "Source",
      dataIndex: "source",
      width: 170,
      render: (val: string) => <Tag color="geekblue">{val || "Direct"}</Tag>,
    },
    {
      key: "leadType",
      title: "Lead Type",
      dataIndex: "leadType",
      width: 120,
      render: (val: string) => <CommonStatusTag status={val || "LEAD"} />,
    },
    {
      key: "wsCode",
      title: "WS Code",
      dataIndex: "wsCode",
      width: 120,
      render: (val: string) => val || "NA",
    },
    {
      key: "payThr",
      title: "Pay Thr.",
      dataIndex: "payThr",
      width: 120,
      render: (val: string) => val || "NA",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Lead List"
        description="Drag any column header to reorder or click Columns to show/hide fields"
        actions={
          <Space>
            <Button
              icon={<ImportOutlined />}
              onClick={() => setImportModalOpen(true)}
            >
              CRM Lead Import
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

      <Card
        style={{
          borderRadius: 14,
          border: `1px solid ${tokens.colors.surface.border}`,
          background: tokens.colors.surface.card,
        }}
        styles={{ body: { padding: 20 } }}
      >
        <CommonDataTable
          tableId="jsa_lead_list"
          columns={columns}
          dataSource={leads}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search owner, email, WhatsApp, company..."
          onRefresh={() => fetchLeads()}
          scrollX={2450}
        />
      </Card>

      <CommonImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSuccessRefresh={() => fetchLeads()}
      />
    </div>
  );
};
