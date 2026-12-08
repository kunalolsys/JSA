import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { FolderKanban, KeyRound, Tags } from "lucide-react";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { AuthProvider } from "@/context/AuthContext";
import { ProtectedRoute, PublicOnlyRoute } from "@/components/RouteGuards";
import { SyneticaShell } from "@/layouts/SyneticaShell";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { ResetPasswordPage } from "@/pages/ResetPasswordPage";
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
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Auth Routes (Redirect to / if already logged in) */}
              <Route element={<PublicOnlyRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
              </Route>

              {/* Protected CRM Routes (Redirect to /login if no token) */}
              <Route element={<ProtectedRoute />}>
                <Route element={<SyneticaShell />}>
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
                        gridId="synetica_v3_permissions"
                        eyebrow="RBAC Master"
                        title="Permission Management"
                        description="Define granular access permission keys"
                        endpoint="/permissions"
                        fieldKey="name"
                        fieldLabel="Permission Name"
                        placeholder="e.g. campaign-list"
                        icon={<KeyRound size={18} />}
                        fallbackData={MOCK_PERMISSIONS}
                      />
                    }
                  />
                  <Route
                    path="/settings/tags"
                    element={
                      <GenericMasterPage
                        gridId="synetica_v3_tags"
                        eyebrow="Classification Master"
                        title="Tag Management"
                        description="Manage lead segmentation tags"
                        endpoint="/tags"
                        fieldKey="name"
                        fieldLabel="Tag"
                        placeholder="e.g. 5AM List, CFH - Active"
                        icon={<Tags size={18} />}
                        fallbackData={MOCK_TAGS}
                      />
                    }
                  />
                  <Route
                    path="/settings/categories"
                    element={
                      <GenericMasterPage
                        gridId="synetica_v3_categories"
                        eyebrow="Program Master"
                        title="Category Management"
                        description="Manage workshop & cohort categories"
                        endpoint="/categories"
                        fieldKey="name"
                        fieldLabel="Category Name"
                        placeholder="e.g. CFH - Active"
                        icon={<FolderKanban size={18} />}
                        fallbackData={MOCK_CATEGORIES}
                      />
                    }
                  />
                  <Route
                    path="/settings/business-categories"
                    element={
                      <GenericMasterPage
                        gridId="synetica_v3_biz_categories"
                        eyebrow="Industry Master"
                        title="Business Category Management"
                        description="Configure industry verticals for leads"
                        endpoint="/business-categories"
                        fieldKey="categoryName"
                        fieldLabel="Category Name"
                        placeholder="e.g. B2B (Business-To-Business)"
                        icon={<FolderKanban size={18} />}
                        fallbackData={MOCK_BUSINESS_CATEGORIES}
                      />
                    }
                  />
                </Route>
              </Route>

              {/* Fallback: unauthenticated users go to /login, authenticated go to / */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;