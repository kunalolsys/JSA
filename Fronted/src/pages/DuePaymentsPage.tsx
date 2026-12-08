import React, { useState } from "react";
import { MOCK_LEADS } from "@/lib/mockData";
import { PageHeader } from "@/components/PageHeader";
import { GridColumn, SyneticaDataGrid } from "@/components/SyneticaDataGrid";
import { CodePill } from "@/components/CodePill";
import { StatusPill } from "@/components/StatusPill";
import { COMMON_UI } from "@/theme/tokens";

export const DuePaymentsPage: React.FC = () => {
  const [search, setSearch] = useState("");
  const dueRows = MOCK_LEADS.filter(
    (l) =>
      (l.paymentStatus === "Due" || l.dueAmount > 0) &&
      `${l.code} ${l.businessOwnerName} ${l.companyName}`
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  const columns: GridColumn[] = [
    {
      key: "code",
      title: "Code",
      width: 130,
      pinned: true,
      locked: true,
      render: (r) => <CodePill code={r.code} />,
    },
    {
      key: "businessOwnerName",
      title: "Business Owner",
      width: 200,
      render: (r) => <span className="font-bold">{r.businessOwnerName}</span>,
    },
    { key: "companyName", title: "Company Name", width: 220 },
    { key: "whatsappNumber", title: "WhatsApp No", width: 150 },
    {
      key: "salesPerson",
      title: "Sales Person",
      width: 170,
      render: (r) => r.assignedSalesPerson?.fullName || "—",
    },
    {
      key: "dueAmount",
      title: "Due Amount (₹)",
      width: 150,
      render: (r) => (
        <span className="font-mono font-bold text-rose-500">
          ₹{(r.dueAmount || 0).toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      key: "paymentStatus",
      title: "Status",
      width: 130,
      render: (r) => <StatusPill status={r.paymentStatus} />,
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Receivables & Reconciliation"
        title="Due Payment List"
        description="Accounts flagged by Synetica AI for pending balance recovery"
      />
      <div className={`${COMMON_UI.bentoCard} p-5`}>
        <SyneticaDataGrid
          gridId="synetica_v3_due_payments"
          columns={columns}
          data={dueRows}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search owner, code, company..."
        />
      </div>
    </div>
  );
};
