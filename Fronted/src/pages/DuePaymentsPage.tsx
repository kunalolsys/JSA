import React, { useEffect, useState } from "react";
import { Card, Typography } from "antd";
import api from "@/lib/api";
import { MOCK_LEADS } from "@/lib/mockData";
import { PageHeader } from "@/components/PageHeader";
import { CommonDataTable, CustomizableColumn } from "@/components/CommonDataTable";
import { CommonCodeBadge } from "@/components/CommonCodeBadge";
import { CommonStatusTag } from "@/components/CommonStatusTag";
import { useThemeTokens } from "@/context/ThemeContext";

const { Text } = Typography;

export const DuePaymentsPage: React.FC = () => {
  const { tokens } = useThemeTokens();
  const [items, setItems] = useState<any[]>(
    MOCK_LEADS.filter((l) => l.paymentStatus === "Due" || l.dueAmount > 0)
  );
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const fetchDuePayments = async (q = search) => {
    setLoading(true);
    try {
      const res = await api.get("/reports/due-payments", {
        params: { page: 1, limit: 100, search: q || undefined },
      });
      setItems(res.data?.data || []);
    } catch {
      const due = MOCK_LEADS.filter(
        (l) => l.paymentStatus === "Due" || l.dueAmount > 0
      );
      setItems(
        q
          ? due.filter((d) =>
              d.businessOwnerName.toLowerCase().includes(q.toLowerCase())
            )
          : due
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchDuePayments(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  const columns: CustomizableColumn[] = [
    {
      key: "code",
      title: "Code",
      dataIndex: "code",
      width: 130,
      locked: true,
      render: (c: string) => <CommonCodeBadge code={c} />,
    },
    {
      key: "businessOwnerName",
      title: "Business Owner Name",
      dataIndex: "businessOwnerName",
      width: 200,
      render: (v: string) => <Text strong>{v}</Text>,
    },
    {
      key: "companyName",
      title: "Company Name",
      dataIndex: "companyName",
      width: 220,
    },
    {
      key: "whatsappNumber",
      title: "WhatsApp No",
      dataIndex: "whatsappNumber",
      width: 150,
    },
    {
      key: "salesPerson",
      title: "Sales Person",
      width: 170,
      render: (_: any, r: any) => r.assignedSalesPerson?.fullName || "—",
    },
    {
      key: "dueAmount",
      title: "Due Amount (₹)",
      dataIndex: "dueAmount",
      width: 150,
      render: (amt: number) => (
        <Text strong style={{ color: tokens.colors.semantic.danger }}>
          ₹{(amt || 0).toLocaleString("en-IN")}
        </Text>
      ),
    },
    {
      key: "paymentStatus",
      title: "Payment Status",
      dataIndex: "paymentStatus",
      width: 140,
      render: (st: string) => <CommonStatusTag status={st} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Due Payment List"
        description="Track pending receivables and follow up with assigned sales agents"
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
          tableId="jsa_due_payments_table"
          columns={columns}
          dataSource={items}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search owner, code, company..."
          onRefresh={() => fetchDuePayments()}
          scrollX={1150}
        />
      </Card>
    </div>
  );
};
