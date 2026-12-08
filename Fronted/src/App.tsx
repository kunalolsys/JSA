import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { App as AntdApp } from "antd";
import { AppstoreOutlined, FolderOutlined, KeyOutlined, TagsOutlined } from "@ant-design/icons";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthProvider } from "@/context/AuthContext";
import { MainLayout } from "@/layouts/MainLayout";
import { LoginPage } from "@/pages/LoginPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LeadListPage } from "@/pages/LeadListPage";
import { DirectEntryPage } from "@/pages/DirectEntryPage";
import { ReportFilterPage } from "@/pages/ReportFilterPage";
import { DuePaymentsPage } from "@/pages/DuePaymentsPage";
import { SalesAgentListPage } from "@/pages/SalesAgentListPage";
import { AddSalesAgentPage } from "@/pages/AddSalesAgentPage";
import { RolesPage } from "@/pages/RolesPage";
import { GenericMasterPage } from "@/components/GenericMasterPage";
import {
  MOCK_BUSINESS_CATEGORIES,
  MOCK_CATEGORIES,
  MOCK_PERMISSIONS,
  MOCK_TAGS,
} from "@/lib/mockData";

export function App() {
  return (
    <ThemeProvider>
      <AntdApp>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<MainLayout />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/leads" element={<LeadListPage />} />
                <Route path="/leads/direct-entry" element={<DirectEntryPage />} />
                <Route path="/sales-agents" element={<SalesAgentListPage />} />
                <Route path="/sales-agents/add" element={<AddSalesAgentPage />} />
                <Route path="/reports/filter" element={<ReportFilterPage />} />
                <Route path="/reports/due-payments" element={<DuePaymentsPage />} />
                <Route path="/settings/roles" element={<RolesPage />} />
                <Route
                  path="/settings/permissions"
                  element={
                    <GenericMasterPage
                      tableId="jsa_permissions_master"
                      title="Permission Management"
                      description="Define granular RBAC permission keys across JSA CRM modules"
                      endpoint="/permissions"
                      fieldKey="name"
                      fieldLabel="Permission Name"
                      placeholder="e.g. campaign-list, lead-detail"
                      icon={<KeyOutlined />}
                      fallbackData={MOCK_PERMISSIONS}
                    />
                  }
                />
                <Route
                  path="/settings/tags"
                  element={
                    <GenericMasterPage
                      tableId="jsa_tags_master"
                      title="Tag Management"
                      description="Manage lead classification tags used in Direct Entry and Report Filters"
                      endpoint="/tags"
                      fieldKey="name"
                      fieldLabel="Tag"
                      placeholder="e.g. 5AM List, CFH - Active"
                      icon={<TagsOutlined />}
                      fallbackData={MOCK_TAGS}
                    />
                  }
                />
                <Route
                  path="/settings/categories"
                  element={
                    <GenericMasterPage
                      tableId="jsa_categories_master"
                      title="Category Management"
                      description="Manage workshop and program categories"
                      endpoint="/categories"
                      fieldKey="name"
                      fieldLabel="Category Name"
                      placeholder="e.g. CFH - Active, FC21 Completed"
                      icon={<FolderOutlined />}
                      fallbackData={MOCK_CATEGORIES}
                    />
                  }
                />
                <Route
                  path="/settings/business-categories"
                  element={
                    <GenericMasterPage
                      tableId="jsa_business_categories_master"
                      title="Business Category Management"
                      description="Configure industry verticals for CRM leads"
                      endpoint="/business-categories"
                      fieldKey="categoryName"
                      fieldLabel="Category Name"
                      placeholder="e.g. B2B (Business-To-Business), Architect"
                      icon={<AppstoreOutlined />}
                      fallbackData={MOCK_BUSINESS_CATEGORIES}
                    />
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </AntdApp>
    </ThemeProvider>
  );
}

export default App;
