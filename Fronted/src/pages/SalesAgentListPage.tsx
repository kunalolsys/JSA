import React, { useEffect, useMemo, useState } from "react";
import {
  CheckSquare,
  KeyRound,
  Lock,
  Mail,
  Pencil,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  SquarePen,
  Trash2,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import { GridColumn, CommonDataGrid } from "@/components/CommonDataGrid";
import { SlideOverDrawer } from "@/components/SlideOverDrawer";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PermissionGuard } from "@/components/PermissionGuard";
import { CommonInput } from "@/components/CommonInput";
import { CommonSelect, SelectOption } from "@/components/CommonSelect";
import { COMMON_UI } from "@/theme/tokens";

const ACTION_COLUMNS = [
  { key: "view", label: "View" },
  { key: "list", label: "List" },
  { key: "create", label: "Create" },
  { key: "edit", label: "Edit" },
  { key: "delete", label: "Delete" },
  { key: "restore", label: "Restore" },
  { key: "import", label: "Import" },
  { key: "export", label: "Export" },
];

const SOURCE_OPTIONS: SelectOption[] = [
  { label: "Lead", value: "Lead" },
  { label: "Paid", value: "Paid" },
  { label: "Webinar", value: "Webinar" },
  { label: "All", value: "All" },
];

const PHONE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SalesAgentListPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [agents, setAgents] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [modules, setModules] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const [editing, setEditing] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [permSearch, setPermSearch] = useState("");
  const [onlyOverridden, setOnlyOverridden] = useState(false);

  const [editForm, setEditForm] = useState({
    role: "",
    fullName: "",
    email: "",
    phoneNumber: "",
    password: "",
    confirmPassword: "",
    sources: ["All"] as string[],
    grantedPermissions: [] as string[],
    revokedPermissions: [] as string[],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const fetchData = async (q = search) => {
    setLoading(true);
    try {
      const [uRes, rRes, mRes] = await Promise.all([
        api.get("/sales-agents", {
          params: { page: 1, limit: 100, search: q || undefined },
        }),
        api.get("/roles", { params: { page: 1, limit: 100 } }),
        api.get("/roles/matrix"),
      ]);
      setAgents(
        (uRes.data?.data || []).filter(
          (u: any) => !/^super\s*admin$/i.test(String(u.role?.name || ""))
        )
      );
      setRoles(rRes.data?.data || []);
      setModules(mRes.data?.data?.modules || []);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to load sales agents");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchData(search), 220);
    return () => clearTimeout(t);
  }, [search]);

  const roleOptions: SelectOption[] = useMemo(
    () =>
      roles
        .filter((r) => !/^super\s*admin$/i.test(String(r.name || "")))
        .map((r) => ({
          label: r.name,
          value: r._id,
          subLabel: `${(r.permissions || []).length} base permissions`,
        })),
    [roles]
  );

  const validateField = (
    name: string,
    val: any,
    currentForm = editForm
  ): string => {
    switch (name) {
      case "role":
        return !val ? "Please select a role" : "";
      case "fullName":
        if (!String(val || "").trim()) return "Full Name is required";
        if (String(val).trim().length < 2) return "Minimum 2 characters required";
        return "";
      case "email":
        if (!String(val || "").trim()) return "Email Address is required";
        if (!EMAIL_REGEX.test(String(val).trim()))
          return "Enter a valid email address";
        return "";
      case "phoneNumber":
        if (val && !PHONE_REGEX.test(String(val).replace(/\D/g, "")))
          return "Enter a valid 10-digit Indian mobile number";
        return "";
      case "password":
        if (val && String(val).length < 6)
          return "New password must be at least 6 characters";
        return "";
      case "confirmPassword":
        if (currentForm.password && val !== currentForm.password)
          return "Passwords do not match";
        return "";
      case "sources":
        return !Array.isArray(val) || val.length === 0
          ? "Select at least one lead source"
          : "";
      default:
        return "";
    }
  };

  const handleFieldChange = (name: keyof typeof editForm, val: any) => {
    const nextForm =
      name === "role"
        ? { ...editForm, role: val, grantedPermissions: [], revokedPermissions: [] }
        : { ...editForm, [name]: val };
    setEditForm(nextForm);

    if (touched[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, val, nextForm),
      }));
    }
    if (name === "password" && touched.confirmPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: validateField(
          "confirmPassword",
          nextForm.confirmPassword,
          nextForm
        ),
      }));
    }
  };

  const handleFieldBlur = (name: keyof typeof editForm) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, editForm[name], editForm),
    }));
  };

  const validateAll = () => {
    const fields: Array<keyof typeof editForm> = [
      "role",
      "fullName",
      "email",
      "phoneNumber",
      "password",
      "confirmPassword",
      "sources",
    ];
    const nextErrors: Record<string, string> = {};
    const nextTouched: Record<string, boolean> = {};
    for (const f of fields) {
      nextTouched[f] = true;
      const err = validateField(f, editForm[f], editForm);
      if (err) nextErrors[f] = err;
    }
    setTouched(nextTouched);
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const selectedRoleObj = roles.find((r) => r._id === editForm.role);
  const roleInheritedPerms = useMemo(
    () =>
      new Set<string>(
        (selectedRoleObj?.permissions || []).map((p: any) =>
          typeof p === "object" ? p.name : String(p)
        )
      ),
    [selectedRoleObj]
  );
  const isSuperAdminRole =
    String(selectedRoleObj?.name || "").toLowerCase() === "super admin";

  const hasUserCustomPerms =
    editForm.grantedPermissions.length > 0 ||
    editForm.revokedPermissions.length > 0;

  const isEffectiveChecked = (permName: string) => {
    if (isSuperAdminRole) return true;
    if (hasUserCustomPerms) {
      return (
        editForm.grantedPermissions.includes(permName) &&
        !editForm.revokedPermissions.includes(permName)
      );
    }
    return roleInheritedPerms.has(permName);
  };

  const toggleUserPerm = (permName: string) => {
    if (isSuperAdminRole) return;

    const currentSet = new Set<string>(
      hasUserCustomPerms
        ? editForm.grantedPermissions.filter(
          (x) => !editForm.revokedPermissions.includes(x)
        )
        : Array.from(roleInheritedPerms)
    );

    if (currentSet.has(permName)) {
      currentSet.delete(permName);
    } else {
      currentSet.add(permName);
    }

    setEditForm((prev) => ({
      ...prev,
      grantedPermissions: Array.from(currentSet),
      revokedPermissions: currentSet.size === 0 ? ["__CUSTOM_EMPTY__"] : [],
    }));
  };

  const toggleModuleRow = (mod: any) => {
    if (isSuperAdminRole) return;
    const rowPerms = mod.actions.map((act: string) => `${mod.key}-${act}`);
    const allChecked = rowPerms.every((p: string) => isEffectiveChecked(p));

    const currentSet = new Set<string>(
      hasUserCustomPerms
        ? editForm.grantedPermissions.filter(
          (x) => !editForm.revokedPermissions.includes(x)
        )
        : Array.from(roleInheritedPerms)
    );

    for (const permName of rowPerms) {
      if (allChecked) {
        currentSet.delete(permName);
      } else {
        currentSet.add(permName);
      }
    }

    setEditForm((prev) => ({
      ...prev,
      grantedPermissions: Array.from(currentSet),
      revokedPermissions: currentSet.size === 0 ? ["__CUSTOM_EMPTY__"] : [],
    }));
  };

  const resetToRoleDefaults = () => {
    setEditForm((prev) => ({
      ...prev,
      grantedPermissions: [],
      revokedPermissions: [],
    }));
    toast.info("Permissions reset to base Role defaults.");
  };

  const filteredModules = useMemo(() => {
    return modules.filter((mod: any) => {
      const matchesSearch =
        !permSearch.trim() ||
        mod.label.toLowerCase().includes(permSearch.trim().toLowerCase());
      if (!matchesSearch) return false;
      if (!onlyOverridden || !hasUserCustomPerms) return true;
      return mod.actions.some((act: string) => {
        const permName = `${mod.key}-${act}`;
        return isEffectiveChecked(permName) !== roleInheritedPerms.has(permName);
      });
    });
  }, [
    modules,
    permSearch,
    onlyOverridden,
    hasUserCustomPerms,
    editForm.grantedPermissions,
    editForm.revokedPermissions,
    roleInheritedPerms,
  ]);

  const openEdit = (row: any) => {
    setEditing(row);
    setPermSearch("");
    setOnlyOverridden(false);
    setErrors({});
    setTouched({});
    setEditForm({
      role: row.role?._id || row.role || "",
      fullName: row.fullName || "",
      email: row.email || "",
      phoneNumber: row.phoneNumber === "NA" ? "" : row.phoneNumber || "",
      password: "",
      confirmPassword: "",
      sources: row.sources || ["All"],
      grantedPermissions: row.grantedPermissions || [],
      revokedPermissions: row.revokedPermissions || [],
    });
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    if (!validateAll()) {
      toast.error("Please fix the highlighted validation errors.");
      return;
    }

    setSaving(true);
    try {
      const payload: any = {
        role: editForm.role,
        fullName: editForm.fullName.trim(),
        email: editForm.email.trim().toLowerCase(),
        phoneNumber: editForm.phoneNumber.trim() || null,
        sources: editForm.sources,
        grantedPermissions: editForm.grantedPermissions,
        revokedPermissions: editForm.revokedPermissions,
      };
      if (editForm.password) {
        payload.password = editForm.password;
        payload.confirmPassword = editForm.confirmPassword;
      }

      await api.put(`/sales-agents/${editing._id}`, payload);
      toast.success("User profile & custom permissions updated!");
      setEditing(null);
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to update user");
    } finally {
      setSaving(false);
    }
  };

  const noAutofillProps = {
    autoComplete: "new-password",
    autoCorrect: "off",
    autoCapitalize: "off",
    spellCheck: false,
    "data-lpignore": "true",
    "data-1p-ignore": "true",
    "data-bwignore": "true",
    "data-form-type": "other",
    readOnly: true,
    onPointerDown: (e: React.PointerEvent<HTMLInputElement>) =>
      e.currentTarget.removeAttribute("readOnly"),
    onFocus: (e: React.FocusEvent<HTMLInputElement>) =>
      e.currentTarget.removeAttribute("readOnly"),
  };

  const columns: GridColumn[] = [
    {
      key: "srNo",
      title: "#",
      width: 65,
      locked: true,
      accessor: (_, idx) => (
        <span className="font-mono text-xs text-[var(--text-muted)]">
          {String(idx + 1).padStart(2, "0")}
        </span>
      ),
    },
    {
      key: "fullName",
      title: "Agent",
      width: 220,
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#10B981] text-white font-bold text-xs flex items-center justify-center shrink-0">
            {r.fullName.charAt(0).toUpperCase()}
          </div>
          <span className="font-bold">{r.fullName}</span>
        </div>
      ),
    },
    {
      key: "role",
      title: "Role",
      width: 150,
      render: (r) => (
        <span className="rounded-full bg-[#111827] dark:bg-emerald-500/15 text-[#34D399] px-2.5 py-1 text-[11px] font-bold leading-none whitespace-nowrap">
          {r.role?.name || "Sales Person"}
        </span>
      ),
    },
    { key: "email", title: "Email", width: 225 },
    {
      key: "overrides",
      title: "User-Wise Permissions",
      width: 205,
      render: (r) => {
        const g = (r.grantedPermissions || []).length;
        const rev = (r.revokedPermissions || []).length;
        if (!g && !rev)
          return (
            <span className="text-xs text-[var(--text-muted)]">
              Inherited from Role
            </span>
          );
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 text-[11px] font-bold">
            Custom ({g} {g === 1 ? "permission" : "permissions"})
          </span>
        );
      },
    },
    {
      key: "sources",
      title: "Sources",
      width: 180,
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {(r.sources || ["All"]).map((s: string, i: number) => (
            <span
              key={`${s}-${i}`}
              className="rounded-full bg-[var(--bg-subtle)] border border-[var(--border-color)] px-2.5 py-1 text-[11px] font-semibold leading-none whitespace-nowrap"
            >
              {s}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: "actions",
      title: "Actions",
      width: 110,
      align: "right",
      locked: true,
      render: (r) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <PermissionGuard permission="user-edit" fallback={null}>
            <button
              type="button"
              onClick={() => openEdit(r)}
              title="Edit User & Module Permissions"
              aria-label="Edit User & Module Permissions"
              className="group/edit h-8 w-8 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#10B981]/50 hover:bg-[#10B981]/10 text-[var(--text-secondary)] hover:text-[#059669] dark:hover:text-[#34D399] inline-flex items-center justify-center shadow-2xs transition-all duration-150 cursor-pointer active:scale-95"
            >
              <SquarePen
                size={14}
                strokeWidth={2.2}
                className="transition-transform duration-150 group-hover/edit:scale-110"
              />
            </button>
          </PermissionGuard>

          <PermissionGuard permission="user-delete" fallback={null}>
            <button
              type="button"
              onClick={() => setDeleteTarget(r)}
              title="Delete User"
              aria-label="Delete User"
              className="group/del h-8 w-8 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-rose-500/40 hover:bg-rose-500/10 text-[var(--text-secondary)] hover:text-rose-500 inline-flex items-center justify-center shadow-2xs transition-all duration-150 cursor-pointer active:scale-95"
            >
              <Trash2
                size={14}
                strokeWidth={2.2}
                className="transition-transform duration-150 group-hover/del:scale-110"
              />
            </button>
          </PermissionGuard>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Team & User-Wise RBAC"
        title="Sales Agent Directory"
        description="Manage CRM team members, role assignments, lead sources, and user-wise module permissions"
        actions={
          <PermissionGuard permission="user-create" fallback={null}>
            <button
              type="button"
              onClick={() => navigate("/sales-agents/add")}
              className={COMMON_UI.pillBtnPrimary}
            >
              <UserPlus size={15} />
              <span>Add Sales Agent</span>
            </button>
          </PermissionGuard>
        }
      />

      <div className={`${COMMON_UI.bentoCard} p-5`}>
        <CommonDataGrid
          gridId="jsa_sales_agents"
          columns={columns}
          data={agents}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search agent name, email, mobile..."
          onRefresh={() => fetchData()}
        />
      </div>

      <SlideOverDrawer
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Sales Agent & User Permissions"
        subtitle={`${editing?.fullName || ""} • ${editing?.email || ""}`}
        icon={<Users size={18} />}
        widthClass="max-w-4xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className={COMMON_UI.pillBtnGhost}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveEdit}
              className={COMMON_UI.pillBtnPrimary}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSaveEdit();
          }}
          autoComplete="off"
          noValidate
          className="flex flex-col gap-5"
        >
          {/* Hidden credential decoy inputs so browser autofill stops here */}
          <input
            type="text"
            name="edit_fake_username_trap"
            autoComplete="username"
            tabIndex={-1}
            aria-hidden="true"
            className="hidden"
          />
          <input
            type="password"
            name="edit_fake_password_trap"
            autoComplete="current-password"
            tabIndex={-1}
            aria-hidden="true"
            className="hidden"
          />

          {/* Basic Profile Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CommonSelect
              label="Assigned Role"
              required
              placeholder="Select CRM Role..."
              options={roleOptions}
              value={editForm.role}
              icon={<ShieldCheck size={14} />}
              error={errors.role}
              onChange={(val) => handleFieldChange("role", val || "")}
              onBlur={() => handleFieldBlur("role")}
            />

            <CommonInput
              label="Full Name"
              required
              name="edit_agent_full_name"
              placeholder="Agent full name"
              value={editForm.fullName}
              leftIcon={<User size={14} />}
              clearable
              error={errors.fullName}
              {...noAutofillProps}
              onChange={(e) => {
                if (document.activeElement !== e.currentTarget) return;
                handleFieldChange("fullName", e.target.value);
              }}
              onBlur={(e) => {
                e.currentTarget.setAttribute("readOnly", "true");
                handleFieldBlur("fullName");
              }}
            />

            <CommonInput
              label="Email Address"
              required
              type="email"
              name="edit_agent_email"
              placeholder="agent@openlogicsys.com"
              value={editForm.email}
              leftIcon={<Mail size={14} />}
              clearable
              error={errors.email}
              {...noAutofillProps}
              onChange={(e) => {
                if (document.activeElement !== e.currentTarget) return;
                handleFieldChange("email", e.target.value);
              }}
              onBlur={(e) => {
                e.currentTarget.setAttribute("readOnly", "true");
                handleFieldBlur("email");
              }}
            />

            <CommonInput
              label="Mobile Number"
              type="tel"
              name="edit_agent_phone"
              maxLength={10}
              placeholder="10-digit mobile number"
              value={editForm.phoneNumber}
              leftIcon={<Phone size={14} />}
              clearable
              error={errors.phoneNumber}
              {...noAutofillProps}
              onChange={(e) => {
                if (document.activeElement !== e.currentTarget) return;
                handleFieldChange(
                  "phoneNumber",
                  e.target.value.replace(/\D/g, "").slice(0, 10)
                );
              }}
              onBlur={(e) => {
                e.currentTarget.setAttribute("readOnly", "true");
                handleFieldBlur("phoneNumber");
              }}
            />

            <div className="md:col-span-2">
              <CommonSelect
                label="Allowed Lead Sources"
                required
                multiple
                placeholder="Select lead sources..."
                options={SOURCE_OPTIONS}
                value={editForm.sources}
                error={errors.sources}
                onChange={(vals) => handleFieldChange("sources", vals)}
                onBlur={() => handleFieldBlur("sources")}
              />
            </div>

            {/* Optional Password Reset Fields */}
            <CommonInput
              label="Reset Password (Optional)"
              type="password"
              name="edit_agent_new_pass"
              placeholder="Leave blank to keep existing password"
              value={editForm.password}
              leftIcon={<Lock size={14} />}
              error={errors.password}
              {...noAutofillProps}
              onChange={(e) => {
                if (document.activeElement !== e.currentTarget) return;
                handleFieldChange("password", e.target.value);
              }}
              onBlur={(e) => {
                e.currentTarget.setAttribute("readOnly", "true");
                handleFieldBlur("password");
              }}
            />

            <CommonInput
              label="Confirm New Password"
              type="password"
              name="edit_agent_confirm_pass"
              placeholder="Re-enter new password"
              disabled={!editForm.password}
              value={editForm.confirmPassword}
              leftIcon={<Lock size={14} />}
              error={errors.confirmPassword}
              {...noAutofillProps}
              onChange={(e) => {
                if (document.activeElement !== e.currentTarget) return;
                handleFieldChange("confirmPassword", e.target.value);
              }}
              onBlur={(e) => {
                e.currentTarget.setAttribute("readOnly", "true");
                handleFieldBlur("confirmPassword");
              }}
            />
          </div>

          {/* User-Wise Module Action Matrix */}
          <div className="border-t border-[var(--border-color)] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div>
                <div className="text-xs font-extrabold flex items-center gap-1.5">
                  <KeyRound size={14} className="text-[#10B981]" />
                  <span>User-Wise Module Permissions</span>
                  {hasUserCustomPerms && (
                    <span className="ml-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 text-[10.5px] font-bold">
                      Custom ({editForm.grantedPermissions.length} active)
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  {hasUserCustomPerms ? (
                    <>
                      User-wise override active — only checked permissions below will apply to this user (ignoring extra{" "}
                      <strong>{selectedRoleObj?.name || "Role"}</strong> permissions).
                    </>
                  ) : (
                    <>
                      Inheriting base permissions from{" "}
                      <strong>{selectedRoleObj?.name || "Role"}</strong>. Toggle any
                      action below to switch to user-wise permissions.
                    </>
                  )}
                </p>
              </div>

              {!isSuperAdminRole && hasUserCustomPerms && (
                <button
                  type="button"
                  onClick={resetToRoleDefaults}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-card)] px-3 py-1.5 text-[11px] font-bold text-[var(--text-secondary)] cursor-pointer transition-colors"
                >
                  <RotateCcw size={12} className="text-[#10B981]" />
                  <span>Reset to Role Defaults</span>
                </button>
              )}
            </div>

            {/* Legend & Quick Search Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 p-2.5 rounded-2xl bg-[var(--bg-subtle)]/70 border border-[var(--border-color)]">
              <div className="relative w-56">
                <Search
                  size={13}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />
                <input
                  type="text"
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                  placeholder="Filter modules..."
                  className="w-full rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] pl-8 pr-3 py-1 text-xs outline-none focus:border-[#10B981]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981]" />
                  <span>Active Permission</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-600 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/40 border border-amber-500" />
                  <span>Changed from Role</span>
                </span>

                {hasUserCustomPerms && (
                  <label className="inline-flex items-center gap-1.5 pl-2 border-l border-[var(--border-color)] font-bold text-[var(--text-primary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyOverridden}
                      onChange={(e) => setOnlyOverridden(e.target.checked)}
                      className="accent-[#10B981] rounded cursor-pointer"
                    />
                    <span>Changes Only</span>
                  </label>
                )}
              </div>
            </div>

            {isSuperAdminRole && (
              <div className="mb-2.5 px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-semibold text-[#059669] dark:text-[#34D399] flex items-center gap-2">
                <Sparkles size={14} />
                <span>
                  Super Admin has unrestricted access to all modules and actions.
                </span>
              </div>
            )}

            <div className="overflow-x-auto rounded-2xl border border-[var(--border-color)] max-h-72">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-[var(--grid-header)] text-[#065F46] dark:text-[#A7F3D0]">
                  <tr>
                    <th className="p-2.5 font-bold">
                      Module (Click to toggle row)
                    </th>
                    {ACTION_COLUMNS.map((col) => (
                      <th
                        key={col.key}
                        className="p-2 text-center font-bold uppercase text-[10px]"
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {filteredModules.length === 0 ? (
                    <tr>
                      <td
                        colSpan={ACTION_COLUMNS.length + 1}
                        className="py-8 text-center text-xs text-[var(--text-muted)]"
                      >
                        No matching modules found.
                      </td>
                    </tr>
                  ) : (
                    filteredModules.map((mod: any) => (
                      <tr
                        key={mod.key}
                        className="hover:bg-[var(--bg-subtle)]/50"
                      >
                        <td className="p-2.5 font-semibold whitespace-nowrap">
                          <button
                            type="button"
                            disabled={isSuperAdminRole}
                            onClick={() => toggleModuleRow(mod)}
                            className="inline-flex items-center gap-1.5 hover:text-[#10B981] disabled:cursor-default cursor-pointer"
                          >
                            <CheckSquare
                              size={13}
                              className="text-[#10B981] shrink-0"
                            />
                            <span>{mod.label}</span>
                          </button>
                        </td>
                        {ACTION_COLUMNS.map((col) => {
                          const supported = mod.actions.includes(col.key);
                          const permName = `${mod.key}-${col.key}`;
                          const checked = supported
                            ? isEffectiveChecked(permName)
                            : false;
                          const isCustomDiff =
                            hasUserCustomPerms &&
                            checked !== roleInheritedPerms.has(permName);

                          return (
                            <td
                              key={col.key}
                              className={`p-2 text-center ${isCustomDiff ? "bg-amber-500/12" : ""
                                }`}
                            >
                              {supported ? (
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={isSuperAdminRole}
                                  title={
                                    isCustomDiff
                                      ? "Customized for this user"
                                      : checked
                                        ? "Active permission"
                                        : "Not granted"
                                  }
                                  onChange={() => toggleUserPerm(permName)}
                                  className="accent-[#10B981] w-3.5 h-3.5 rounded cursor-pointer"
                                />
                              ) : (
                                <span className="text-[var(--text-muted)] opacity-30">
                                  —
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </form>
      </SlideOverDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          try {
            await api.delete(`/sales-agents/${deleteTarget._id}`);
            toast.success("Sales Agent removed.");
            setDeleteTarget(null);
            fetchData();
          } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to delete");
          } finally {
            setDeleting(false);
          }
        }}
        loading={deleting}
        title="Delete Sales Agent?"
        confirmText="Yes, Remove User"
        description={
          <>
            Are you sure you want to remove{" "}
            <strong className="font-bold text-[var(--text-primary)]">
              {deleteTarget?.fullName}
            </strong>
            ?
          </>
        }
      />
    </div>
  );
};