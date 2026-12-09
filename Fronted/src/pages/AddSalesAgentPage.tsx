import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  KeyRound,
  Lock,
  Mail,
  Phone,
  RotateCcw,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import { CommonInput } from "@/components/CommonInput";
import { CommonSelect, SelectOption } from "@/components/CommonSelect";
import { COMMON_UI } from "@/theme/tokens";

const ACTION_LABELS: Record<string, string> = {
  view: "View",
  list: "List",
  create: "Create",
  update: "Update",
  delete: "Delete",
  restore: "Restore",
  import: "Import",
  export: "Export",
};

const SOURCE_OPTIONS: SelectOption[] = [
  { label: "Lead", value: "Lead" },
  { label: "Paid", value: "Paid" },
  { label: "Webinar", value: "Webinar" },
  { label: "All", value: "All" },
];

const INITIAL_FORM = {
  role: "",
  fullName: "",
  email: "",
  phoneNumber: "",
  password: "",
  confirmPassword: "",
  sources: ["Lead"] as string[],
  grantedPermissions: [] as string[],
  revokedPermissions: [] as string[],
};

const PHONE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AddSalesAgentPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  const [roles, setRoles] = useState<any[]>([]);
  const [modules, setModules] = useState<any[]>([]);
  const [dropdownLoading, setDropdownLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setDropdownLoading(true);
    Promise.all([
      api.get("/roles", { params: { page: 1, limit: 100 } }),
      api.get("/roles/matrix"),
    ])
      .then(([rRes, mRes]) => {
        setRoles(rRes.data?.data || []);
        setModules(mRes.data?.data?.modules || []);
      })
      .catch(() => {})
      .finally(() => setDropdownLoading(false));
  }, []);

  const roleOptions: SelectOption[] = useMemo(
    () =>
      roles
        .filter((r) => !/^super\s*admin$/i.test(String(r.name || "")))
        .map((r) => ({
          label: r.name,
          value: r._id,
          subLabel: `${(r.permissions || []).length} permissions`,
        })),
    [roles]
  );

  const validateField = (name: string, val: any, currentForm = form): string => {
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
        if (!val) return "Password is required";
        if (String(val).length < 6) return "Minimum 6 characters required";
        return "";
      case "confirmPassword":
        if (!val) return "Please confirm your password";
        if (val !== currentForm.password) return "Passwords do not match";
        return "";
      case "sources":
        return !Array.isArray(val) || val.length === 0
          ? "Select at least one lead source"
          : "";
      default:
        return "";
    }
  };

  const handleFieldChange = (name: keyof typeof INITIAL_FORM, val: any) => {
    const nextForm =
      name === "role"
        ? { ...form, role: val, grantedPermissions: [], revokedPermissions: [] }
        : { ...form, [name]: val };
    setForm(nextForm);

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

  const handleFieldBlur = (name: keyof typeof INITIAL_FORM) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, form[name], form),
    }));
  };

  const validateAll = () => {
    const fields: Array<keyof typeof INITIAL_FORM> = [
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
      const err = validateField(f, form[f], form);
      if (err) nextErrors[f] = err;
    }
    setTouched(nextTouched);
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const selectedRoleObj = roles.find((r) => r._id === form.role);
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
    form.grantedPermissions.length > 0 || form.revokedPermissions.length > 0;

  const isEffectiveChecked = (permName: string) => {
    if (isSuperAdminRole) return true;
    if (hasUserCustomPerms) {
      return (
        form.grantedPermissions.includes(permName) &&
        !form.revokedPermissions.includes(permName)
      );
    }
    return roleInheritedPerms.has(permName);
  };

  const toggleUserPerm = (permName: string) => {
    if (isSuperAdminRole) return;

    const currentSet = new Set<string>(
      hasUserCustomPerms
        ? form.grantedPermissions.filter(
            (x) => !form.revokedPermissions.includes(x)
          )
        : Array.from(roleInheritedPerms)
    );

    if (currentSet.has(permName)) {
      currentSet.delete(permName);
    } else {
      currentSet.add(permName);
    }

    setForm((prev) => ({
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
        ? form.grantedPermissions.filter(
            (x) => !form.revokedPermissions.includes(x)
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

    setForm((prev) => ({
      ...prev,
      grantedPermissions: Array.from(currentSet),
      revokedPermissions: currentSet.size === 0 ? ["__CUSTOM_EMPTY__"] : [],
    }));
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setErrors({});
    setTouched({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateAll()) {
      toast.error("Please fix the highlighted validation errors.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/sales-agents", {
        ...form,
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phoneNumber: form.phoneNumber.trim() || null,
      });
      toast.success("Sales Agent account created with custom permissions!");
      navigate("/sales-agents");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to create account");
    } finally {
      setSubmitting(false);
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

  return (
    <div>
      <PageHeader
        eyebrow="Onboarding & User-Wise RBAC"
        title="Add Sales Agent"
        description="Provision a new CRM user with role permissions, user-wise module overrides & multi-source lead routing"
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className={COMMON_UI.pillBtnGhost}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/sales-agents")}
              className={COMMON_UI.pillBtnGhost}
            >
              <ArrowLeft size={14} />
              <span>Back to Agents</span>
            </button>
          </div>
        }
      />

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        autoComplete="off"
        noValidate
        className={`${COMMON_UI.bentoCard} p-6 max-w-4xl`}
      >
        <input
          type="text"
          name="fake_username_trap"
          autoComplete="username"
          tabIndex={-1}
          aria-hidden="true"
          className="hidden"
        />
        <input
          type="password"
          name="fake_password_trap"
          autoComplete="current-password"
          tabIndex={-1}
          aria-hidden="true"
          className="hidden"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CommonSelect
            label="Role"
            required
            placeholder="Select CRM Role..."
            options={roleOptions}
            value={form.role}
            loading={dropdownLoading}
            icon={<ShieldCheck size={14} />}
            error={errors.role}
            onChange={(val) => handleFieldChange("role", val || "")}
            onBlur={() => handleFieldBlur("role")}
          />

          <CommonInput
            label="Full Name"
            required
            name="agent_full_name_new"
            placeholder="Agent full name"
            value={form.fullName}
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
            name="agent_email_new"
            placeholder="agent@openlogicsys.com"
            value={form.email}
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
            label="Phone Number"
            type="tel"
            name="agent_phone_new"
            maxLength={10}
            placeholder="10-digit mobile number"
            value={form.phoneNumber}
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

          <CommonInput
            label="Password"
            required
            type="password"
            name="agent_pass_new"
            placeholder="Minimum 6 characters"
            value={form.password}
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
            label="Confirm Password"
            required
            type="password"
            name="agent_confirm_pass_new"
            placeholder="Re-enter password"
            value={form.confirmPassword}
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

          <div className="md:col-span-2">
            <CommonSelect
              label="Lead Sources"
              required
              multiple
              placeholder="Select allowed lead sources..."
              options={SOURCE_OPTIONS}
              value={form.sources}
              error={errors.sources}
              onChange={(vals) => handleFieldChange("sources", vals)}
              onBlur={() => handleFieldBlur("sources")}
            />
          </div>

          {form.role && (
            <div className="md:col-span-2 border-t border-[var(--border-color)] pt-4 mt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <div className="text-xs font-extrabold flex items-center gap-1.5">
                  <KeyRound size={14} className="text-[#10B981]" />
                  <span>User-Wise Module Permissions</span>
                </div>
                {hasUserCustomPerms && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        grantedPermissions: [],
                        revokedPermissions: [],
                      }))
                    }
                    className="text-[11px] font-bold text-[#059669] dark:text-[#34D399] hover:underline cursor-pointer"
                  >
                    Reset to Role Defaults
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mb-3">
                {hasUserCustomPerms ? (
                  <>
                    Custom user-wise permissions active (
                    <strong>{form.grantedPermissions.length}</strong> selected).
                    Only checked permissions below will apply to this user.
                  </>
                ) : (
                  <>
                    Inheriting default permissions from{" "}
                    <strong>{selectedRoleObj?.name}</strong>. Toggle any action
                    below to customize strictly for this user:
                  </>
                )}
              </p>

              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] divide-y divide-[var(--border-color)] overflow-hidden max-h-80 overflow-y-auto">
                {modules.map((mod: any) => {
                  const rowPerms = mod.actions.map(
                    (act: string) => `${mod.key}-${act}`
                  );
                  const checkedCount = rowPerms.filter((p: string) =>
                    isEffectiveChecked(p)
                  ).length;
                  const allRowChecked =
                    rowPerms.length > 0 && checkedCount === rowPerms.length;

                  return (
                    <div key={mod.key} className="p-3.5">
                      <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[var(--border-color)]/60">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {mod.label}
                        </span>

                        <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#059669] dark:text-[#34D399] cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={allRowChecked}
                            disabled={isSuperAdminRole}
                            onChange={() => toggleModuleRow(mod)}
                            className="accent-[#10B981] w-3.5 h-3.5 rounded cursor-pointer"
                          />
                          <span>All</span>
                        </label>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2">
                        {mod.actions.map((act: string) => {
                          const permName = `${mod.key}-${act}`;
                          const checked = isEffectiveChecked(permName);
                          const isCustomDiff =
                            hasUserCustomPerms &&
                            checked !== roleInheritedPerms.has(permName);

                          return (
                            <label
                              key={permName}
                              className={`inline-flex items-center gap-2 rounded-lg px-2 py-1 text-xs cursor-pointer select-none ${
                                isCustomDiff
                                  ? "bg-amber-500/12 text-[var(--text-primary)] font-semibold"
                                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={isSuperAdminRole}
                                onChange={() => toggleUserPerm(permName)}
                                className="accent-[#10B981] w-3.5 h-3.5 rounded cursor-pointer shrink-0"
                              />
                              <span
                                className={
                                  checked
                                    ? "font-semibold text-[var(--text-primary)]"
                                    : ""
                                }
                              >
                                {ACTION_LABELS[act] || act}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className={`${COMMON_UI.pillBtnPrimary} px-6 py-3 text-sm mt-6`}
        >
          <UserPlus size={15} />
          <span>{submitting ? "Creating..." : "Create New Account"}</span>
        </button>
      </form>
    </div>
  );
};
