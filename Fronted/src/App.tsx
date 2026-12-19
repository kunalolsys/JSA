import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { FolderKanban, Tags } from "lucide-react";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { AuthProvider } from "@/context/AuthContext";
import { ProtectedRoute, PublicOnlyRoute } from "@/components/RouteGuards";
import { PermissionGuard } from "@/components/PermissionGuard";
import { MainShell } from "@/layouts/MainShell";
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
import { PermissionsPage } from "@/pages/PermissionsPage";
import { GenericMasterPage } from "@/components/GenericMasterPage";
import { AuditLogsPage } from "@/pages/AuditLogsPage";
import { FormBuilderListPage } from "@/pages/FormBuilderListPage";
import { FormBuilderEditorPage } from "@/pages/FormBuilderEditorPage";
import { EmbedFormPage } from "@/pages/EmbedFormPage";
import {
  MOCK_BUSINESS_CATEGORIES,
  MOCK_CATEGORIES,
  MOCK_TAGS,
} from "@/lib/mockData";

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Iframe Embed Route (No Auth, No MainShell) */}
              <Route path="/embed/form/:slug" element={<EmbedFormPage />} />

              {/* Public Auth Routes (Redirect to / if already logged in) */}
              <Route element={<PublicOnlyRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
              </Route>

              {/* Protected CRM Routes (Redirect to /login if no token) */}
              <Route element={<ProtectedRoute />}>
                <Route element={<MainShell />}>
                  <Route
                    path="/"
                    element={
                      <PermissionGuard permission="dashboard-view">
                        <DashboardPage />
                      </PermissionGuard>
                    }
                  />
                  <Route
                    path="/leads"
                    element={
                      <PermissionGuard permission="lead-list">
                        <LeadListPage />
                      </PermissionGuard>
                    }
                  />
                  <Route
                    path="/leads/direct-entry"
                    element={
                      <PermissionGuard permission="lead-create">
                        <DirectEntryPage />
                      </PermissionGuard>
                    }
                  />

                  {/* Form Builder Routes */}
                  <Route path="/form-builder" element={<FormBuilderListPage />} />
                  <Route path="/form-builder/new" element={<FormBuilderEditorPage />} />
                  <Route path="/form-builder/:id/edit" element={<FormBuilderEditorPage />} />

                  <Route
                    path="/sales-agents"
                    element={
                      <PermissionGuard permission="user-list">
                        <SalesAgentListPage />
                      </PermissionGuard>
                    }
                  />
                  <Route
                    path="/sales-agents/add"
                    element={
                      <PermissionGuard permission="user-create">
                        <AddSalesAgentPage />
                      </PermissionGuard>
                    }
                  />
                  <Route
                    path="/reports/filter"
                    element={
                      <PermissionGuard permission="report-view">
                        <ReportFilterPage />
                      </PermissionGuard>
                    }
                  />
                  <Route
                    path="/reports/due-payments"
                    element={
                      <PermissionGuard permission="report-view">
                        <DuePaymentsPage />
                      </PermissionGuard>
                    }
                  />
                  <Route
                    path="/settings/roles"
                    element={
                      <PermissionGuard permission="role-list">
                        <RolesPage />
                      </PermissionGuard>
                    }
                  />
                  <Route
                    path="/audit-logs"
                    element={
                      <PermissionGuard permission="audit-list">
                        <AuditLogsPage />
                      </PermissionGuard>
                    }
                  />
                  <Route
                    path="/settings/permissions"
                    element={
                      <PermissionGuard permission="permission-list">
                        <PermissionsPage />
                      </PermissionGuard>
                    }
                  />
                  <Route
                    path="/settings/tags"
                    element={
                      <PermissionGuard permission="tag-list">
                        <GenericMasterPage
                          gridId="jsa_tags"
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
                      </PermissionGuard>
                    }
                  />
                  <Route
                    path="/settings/categories"
                    element={
                      <PermissionGuard permission="category-list">
                        <GenericMasterPage
                          gridId="jsa_categories"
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
                      </PermissionGuard>
                    }
                  />
                  <Route
                    path="/settings/business-categories"
                    element={
                      <PermissionGuard permission="business-category-list">
                        <GenericMasterPage
                          gridId="jsa_biz_categories"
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
                      </PermissionGuard>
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