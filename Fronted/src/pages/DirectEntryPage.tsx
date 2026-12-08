import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileText,
  Hash,
  Mail,
  MapPin,
  PlusCircle,
  RotateCcw,
  Save,
  Sparkles,
  Tag,
  User,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import {
  MOCK_BUSINESS_CATEGORIES,
  MOCK_CATEGORIES,
  MOCK_TAGS,
} from "@/lib/mockData";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import { CommonInput } from "@/components/CommonInput";
import { CommonSelect, SelectOption } from "@/components/CommonSelect";
import { CommonTextarea } from "@/components/CommonTextarea";
import { COMMON_UI } from "@/theme/tokens";

const DESIGNATION_OPTIONS: SelectOption[] = [
  { label: "Proprietor", value: "Proprietor" },
  { label: "Director", value: "Director" },
  { label: "Partner", value: "Partner" },
  { label: "CEO / Founder", value: "CEO / Founder" },
  { label: "Managing Director", value: "Managing Director" },
  { label: "Manager", value: "Manager" },
];

const TURNOVER_OPTIONS: SelectOption[] = [
  { label: "Below 1 Cr", value: "Below 1 Cr", badge: "Micro" },
  { label: "1 Cr - 5 Cr", value: "1 Cr - 5 Cr", badge: "SME" },
  { label: "5 Cr - 10 Cr", value: "5 Cr - 10 Cr", badge: "Growth" },
  { label: "10 Cr - 25 Cr", value: "10 Cr - 25 Cr", badge: "Mid-Market" },
  { label: "25 Cr+", value: "25 Cr+", badge: "Enterprise" },
];

const SOURCE_OPTIONS: SelectOption[] = [
  { label: "Direct Lead", value: "Lead" },
  { label: "Paid Campaign", value: "Paid" },
  { label: "Webinar / Workshop", value: "Webinar" },
  { label: "Referral", value: "Referral" },
  { label: "Website / Organic", value: "Organic" },
];

const INITIAL_FORM = {
  source: "",
  businessOwnerName: "",
  email: "",
  whatsappNumber: "",
  mobileNumber: "",
  companyName: "",
  designation: "",
  descriptionOfBusiness: "",
  businessCategory: "",
  annualTurnover: "",
  category: "",
  tags: [] as string[],
  gm: "",
  te: "",
  wsCode: "",
  gstNumber: "",
  city: "",
  state: "",
  country: "INDIA",
  address: "",
};

const PHONE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i;

export const DirectEntryPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  const [nextCode, setNextCode] = useState("JSA-14420");
  const [dropdownLoading, setDropdownLoading] = useState(true);
  const [bizCategories, setBizCategories] = useState<any[]>(MOCK_BUSINESS_CATEGORIES);
  const [categories, setCategories] = useState<any[]>(MOCK_CATEGORIES);
  const [tags, setTags] = useState<any[]>(MOCK_TAGS);

  const [submitting, setSubmitting] = useState(false);
  const [submitMode, setSubmitMode] = useState<"exit" | "another">("exit");
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const loadBootstrapData = async () => {
    setDropdownLoading(true);
    const [codeRes, bcRes, catRes, tagRes] = await Promise.allSettled([
      api.get("/leads/next-code"),
      api.get("/business-categories/dropdown"),
      api.get("/categories/dropdown"),
      api.get("/tags/dropdown"),
    ]);

    if (codeRes.status === "fulfilled") {
      setNextCode(codeRes.value.data?.data?.nextCode || "JSA-14420");
    }
    if (bcRes.status === "fulfilled" && Array.isArray(bcRes.value.data?.data)) {
      setBizCategories(bcRes.value.data.data);
    }
    if (catRes.status === "fulfilled" && Array.isArray(catRes.value.data?.data)) {
      setCategories(catRes.value.data.data);
    }
    if (tagRes.status === "fulfilled" && Array.isArray(tagRes.value.data?.data)) {
      setTags(tagRes.value.data.data);
    }
    setDropdownLoading(false);
  };

  useEffect(() => {
    loadBootstrapData();
  }, []);

  const getFieldError = (key: string, val: any): string => {
    const str = typeof val === "string" ? val.trim() : val;

    switch (key) {
      case "businessOwnerName":
        if (!str) return "Business Owner Name is required";
        if (str.length < 2) return "Enter at least 2 characters";
        return "";

      case "whatsappNumber": {
        const digits = String(str || "").replace(/\D/g, "");
        if (!digits) return "WhatsApp Number is required";
        if (!PHONE_REGEX.test(digits))
          return "Enter a valid 10-digit Indian mobile number";
        return "";
      }

      case "mobileNumber": {
        const digits = String(str || "").replace(/\D/g, "");
        if (digits && !PHONE_REGEX.test(digits))
          return "Enter a valid 10-digit alternate mobile number";
        return "";
      }

      case "email":
        if (str && !EMAIL_REGEX.test(str)) return "Enter a valid email address";
        return "";

      case "designation":
        if (!str) return "Please select a designation";
        return "";

      case "gstNumber":
        if (str && !GST_REGEX.test(str))
          return "Invalid 15-character GSTIN (e.g. 27AABCU9603R1ZM)";
        return "";

      default:
        return "";
    }
  };

  const setField = (key: string, val: any) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    if (touched[key] || errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: getFieldError(key, val) }));
    }
  };

  const handleBlur = (key: string) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
    setErrors((prev) => ({ ...prev, [key]: getFieldError(key, (form as any)[key]) }));
  };

  const bizCategoryOptions: SelectOption[] = useMemo(
    () =>
      bizCategories.map((b) => ({
        label: b.name || b.categoryName,
        value: b._id,
      })),
    [bizCategories]
  );

  const categoryOptions: SelectOption[] = useMemo(
    () =>
      categories.map((c) => ({
        label: c.name,
        value: c._id,
      })),
    [categories]
  );

  const tagOptions: SelectOption[] = useMemo(
    () =>
      tags.map((t) => ({
        label: t.name,
        value: t._id,
      })),
    [tags]
  );

  const whatsappDigits = form.whatsappNumber.replace(/\D/g, "");
  const isWhatsappValid = PHONE_REGEX.test(whatsappDigits);

  const validateAll = () => {
    const fieldsToCheck = [
      "businessOwnerName",
      "whatsappNumber",
      "mobileNumber",
      "email",
      "designation",
      "gstNumber",
    ];
    const nextErrors: Record<string, string> = {};
    const nextTouched: Record<string, boolean> = {};

    for (const key of fieldsToCheck) {
      nextTouched[key] = true;
      const err = getFieldError(key, (form as any)[key]);
      if (err) nextErrors[key] = err;
    }

    setTouched((prev) => ({ ...prev, ...nextTouched }));
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setTimeout(() => {
        const firstInvalid = formRef.current?.querySelector('[aria-invalid="true"]');
        firstInvalid?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 40);
      return false;
    }
    return true;
  };

  const buildSanitizedPayload = () => ({
    source: form.source.trim() || undefined,
    businessOwnerName: form.businessOwnerName.trim(),
    email: form.email.trim() || undefined,
    whatsappNumber: whatsappDigits,
    mobileNumber: form.mobileNumber.replace(/\D/g, "") || undefined,
    companyName: form.companyName.trim() || undefined,
    designation: form.designation || undefined,
    descriptionOfBusiness: form.descriptionOfBusiness.trim() || undefined,
    businessCategory: form.businessCategory || undefined,
    annualTurnover: form.annualTurnover || undefined,
    category: form.category || undefined,
    tags: form.tags.length > 0 ? form.tags : undefined,
    gm: form.gm.trim() || undefined,
    te: form.te.trim() || undefined,
    wsCode: form.wsCode.trim() || undefined,
    gstNumber: form.gstNumber.trim().toUpperCase() || undefined,
    city: form.city.trim() || undefined,
    state: form.state.trim() || undefined,
    country: form.country.trim() || "INDIA",
    address: form.address.trim() || undefined,
  });

  const handleSubmit = async (
    e?: React.FormEvent,
    mode: "exit" | "another" = submitMode
  ) => {
    if (e) e.preventDefault();
    if (!validateAll()) {
      toast.error("Please fix the highlighted fields below.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = buildSanitizedPayload();
      const res = await api.post("/leads", payload);
      const createdCode = res.data?.data?.code || nextCode;
      toast.success(`Lead ${createdCode} created successfully!`);

      if (mode === "another") {
        setForm(INITIAL_FORM);
        setErrors({});
        setTouched({});
        await loadBootstrapData();
      } else {
        navigate("/leads");
      }
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.errors && typeof data.errors === "object") {
        setErrors((prev) => ({ ...prev, ...data.errors }));
      }
      toast.error(data?.message || "Failed to create lead.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Lead Ingestion"
        title="Direct Entry Form"
        description="Structured lead capture with auto-generated sequential JSA code & inline validation"
        actions={
          <div className="flex items-center gap-2">
            <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-1.5 font-mono text-xs font-bold text-[#059669] dark:text-[#34D399]">
              <Sparkles size={13} />
              <span>Next ID: {nextCode}</span>
            </div>

            <button
              type="button"
              onClick={() => navigate("/leads")}
              className={COMMON_UI.pillBtnGhost}
            >
              <ArrowLeft size={14} />
              <span>Back to Lead List</span>
            </button>
          </div>
        }
      />

      <form
        ref={formRef}
        noValidate
        onKeyDown={(e) => {
          if (
            e.key === "Enter" &&
            (e.target as HTMLElement).tagName !== "TEXTAREA"
          ) {
            e.preventDefault();
          }
        }}
        onSubmit={(e) => handleSubmit(e, "exit")}
        className="flex flex-col gap-5 pb-4"
      >
        {/* SECTION 01: IDENTITY & PRIMARY CONTACT */}
        <div className={`${COMMON_UI.bentoCard} p-6`}>
          <div className="flex items-center justify-between mb-4">
            <span className={COMMON_UI.sectionEyebrow}>
              01 • Identity & Primary Contact
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">
              Fields marked <span className="text-rose-500 font-bold">*</span> are required
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <CommonInput
              label="Auto Code"
              value={nextCode}
              disabled
              leftIcon={<Hash size={14} />}
              className="font-mono font-bold"
            />

            <CommonSelect
              label="Lead Source"
              placeholder="Select or search source..."
              value={form.source}
              onChange={(val) => setField("source", val)}
              options={SOURCE_OPTIONS}
            />

            <CommonInput
              label="Business Owner Name"
              required
              placeholder="Full name"
              leftIcon={<User size={14} />}
              value={form.businessOwnerName}
              onChange={(e) => setField("businessOwnerName", e.target.value)}
              onBlur={() => handleBlur("businessOwnerName")}
              error={errors.businessOwnerName}
              rightElement={
                form.businessOwnerName.trim().length >= 2 &&
                  !errors.businessOwnerName ? (
                  <CheckCircle2 size={15} className="text-[#10B981]" />
                ) : undefined
              }
            />

            <CommonInput
              label="Email Address"
              type="text"
              inputMode="email"
              placeholder="owner@company.com"
              leftIcon={<Mail size={14} />}
              clearable
              value={form.email}
              onChange={(e) => setField("email", e.target.value)}
              onBlur={() => handleBlur("email")}
              error={errors.email}
            />

            <CommonInput
              label="WhatsApp Number"
              required
              type="tel"
              inputMode="numeric"
              maxLength={10}
              prefixText="+91"
              placeholder="10-digit WhatsApp number"
              value={form.whatsappNumber}
              onChange={(e) =>
                setField("whatsappNumber", e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              onBlur={() => handleBlur("whatsappNumber")}
              error={errors.whatsappNumber}
              rightElement={
                isWhatsappValid ? (
                  <CheckCircle2 size={15} className="text-[#10B981]" />
                ) : undefined
              }
            />

            <CommonInput
              label="Alternate Mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              prefixText="+91"
              placeholder="Alternate 10-digit number"
              clearable
              value={form.mobileNumber}
              onChange={(e) =>
                setField("mobileNumber", e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              onBlur={() => handleBlur("mobileNumber")}
              error={errors.mobileNumber}
            />
          </div>
        </div>

        {/* SECTION 02: ORGANIZATION & CLASSIFICATION */}
        <div className={`${COMMON_UI.bentoCard} p-6`}>
          <div className={`${COMMON_UI.sectionEyebrow} mb-4`}>
            02 • Organization & Classification
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <CommonInput
              label="Company Name"
              placeholder="Company Pvt. Ltd."
              leftIcon={<Building2 size={14} />}
              clearable
              value={form.companyName}
              onChange={(e) => setField("companyName", e.target.value)}
            />

            <CommonSelect
              label="Designation"
              required
              placeholder="Select designation..."
              value={form.designation}
              onChange={(val) => {
                setTouched((prev) => ({ ...prev, designation: true }));
                setField("designation", val);
              }}
              onBlur={() => handleBlur("designation")}
              options={DESIGNATION_OPTIONS}
              error={errors.designation}
            />

            <CommonSelect
              label="Business Category"
              placeholder="Select industry vertical..."
              loading={dropdownLoading}
              value={form.businessCategory}
              onChange={(val) => setField("businessCategory", val)}
              options={bizCategoryOptions}
            />

            <CommonSelect
              label="Annual Turnover"
              placeholder="Select turnover slab..."
              value={form.annualTurnover}
              onChange={(val) => setField("annualTurnover", val)}
              options={TURNOVER_OPTIONS}
            />

            <CommonSelect
              label="Program Category"
              placeholder="Select cohort / category..."
              loading={dropdownLoading}
              value={form.category}
              onChange={(val) => setField("category", val)}
              options={categoryOptions}
            />

            <CommonSelect
              multiple
              label="Assign Tags"
              placeholder="Select segmentation tags..."
              loading={dropdownLoading}
              icon={<Tag size={14} />}
              maxTagCount={3}
              value={form.tags}
              onChange={(vals) => setField("tags", vals)}
              options={tagOptions}
            />

            <div className="md:col-span-3">
              <CommonTextarea
                label="Description of Business"
                autoResize
                showCount
                maxLength={500}
                rows={2}
                placeholder="Describe core products, services, or business activities..."
                value={form.descriptionOfBusiness}
                onChange={(e) => setField("descriptionOfBusiness", e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* SECTION 03: INTERNAL CODES & LOCATION */}
        <div className={`${COMMON_UI.bentoCard} p-6`}>
          <div className={`${COMMON_UI.sectionEyebrow} mb-4`}>
            03 • Internal Codes & Location
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <CommonInput
              label="GM"
              placeholder="GM code"
              value={form.gm}
              onChange={(e) => setField("gm", e.target.value)}
            />

            <CommonInput
              label="TE"
              placeholder="TE code"
              value={form.te}
              onChange={(e) => setField("te", e.target.value)}
            />

            <CommonInput
              label="WS Code"
              placeholder="Workshop code"
              value={form.wsCode}
              onChange={(e) => setField("wsCode", e.target.value)}
            />

            <CommonInput
              label="GST Number"
              placeholder="22AAAAA0000A1Z5"
              leftIcon={<FileText size={14} />}
              maxLength={15}
              value={form.gstNumber}
              onChange={(e) => setField("gstNumber", e.target.value.toUpperCase())}
              onBlur={() => handleBlur("gstNumber")}
              error={errors.gstNumber}
            />

            <CommonInput
              label="City"
              placeholder="e.g. Mumbai"
              leftIcon={<MapPin size={14} />}
              value={form.city}
              onChange={(e) => setField("city", e.target.value)}
            />

            <CommonInput
              label="State"
              placeholder="e.g. Maharashtra"
              value={form.state}
              onChange={(e) => setField("state", e.target.value)}
            />

            <div className="sm:col-span-2">
              <CommonInput
                label="Full Address"
                placeholder="Street, area, landmark, PIN code"
                clearable
                value={form.address}
                onChange={(e) => setField("address", e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* STICKY FLOATING ACTION BAR */}
        <div className="sticky bottom-4 z-30 mt-2 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)]/90 backdrop-blur-xl px-5 py-3.5 shadow-[0_-8px_30px_-10px_rgba(17,24,39,0.16)] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setForm(INITIAL_FORM);
              setErrors({});
              setTouched({});
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)]/70 hover:bg-[var(--bg-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer transition-colors"
          >
            <RotateCcw size={13} />
            <span>Reset Form</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/leads")}
              className={`${COMMON_UI.pillBtnGhost} px-5 py-2 text-xs`}
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setSubmitMode("another");
                handleSubmit(undefined, "another");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 hover:bg-[#10B981]/20 px-5 py-2 text-xs font-bold text-[#059669] dark:text-[#34D399] transition-all cursor-pointer disabled:opacity-50"
            >
              <PlusCircle size={14} />
              <span>Save & Add Another</span>
            </button>

            <button
              type="submit"
              disabled={submitting}
              onClick={() => setSubmitMode("exit")}
              className={`${COMMON_UI.pillBtnPrimary} px-6 py-2 text-xs shadow-[0_4px_14px_rgba(16,185,129,0.35)]`}
            >
              <Save size={14} />
              <span>
                {submitting && submitMode === "exit"
                  ? "Saving..."
                  : "Save Direct Entry"}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};