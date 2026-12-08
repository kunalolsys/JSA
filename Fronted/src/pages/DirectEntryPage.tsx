import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileText,
  Hash,
  Mail,
  MapPin,
  Phone,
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

export const DirectEntryPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [nextCode, setNextCode] = useState("JSA-14420");
  const [dropdownLoading, setDropdownLoading] = useState(true);
  const [bizCategories, setBizCategories] = useState<any[]>(MOCK_BUSINESS_CATEGORIES);
  const [categories, setCategories] = useState<any[]>(MOCK_CATEGORIES);
  const [tags, setTags] = useState<any[]>(MOCK_TAGS);

  const [submitting, setSubmitting] = useState(false);
  const [submitMode, setSubmitMode] = useState<"exit" | "another">("exit");
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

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

  const setField = (key: string, val: any) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: "" }));
    }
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

  const isWhatsappValid = /^[0-9+\s-]{8,15}$/.test(form.whatsappNumber.trim());

  const validate = () => {
    const nextErrors: Record<string, string> = {};

    if (!form.businessOwnerName.trim()) {
      nextErrors.businessOwnerName = "Business Owner Name is required";
    }
    if (!form.whatsappNumber.trim()) {
      nextErrors.whatsappNumber = "WhatsApp Number is required";
    } else if (!isWhatsappValid) {
      nextErrors.whatsappNumber = "Enter a valid 10-digit WhatsApp number";
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = "Invalid email address";
    }
    if (!form.designation) {
      nextErrors.designation = "Designation is required";
    }
    if (
      form.gstNumber.trim() &&
      !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i.test(
        form.gstNumber.trim()
      )
    ) {
      nextErrors.gstNumber = "Invalid 15-character GSTIN format";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const buildSanitizedPayload = () => ({
    source: form.source.trim() || undefined,
    businessOwnerName: form.businessOwnerName.trim(),
    email: form.email.trim() || undefined,
    whatsappNumber: form.whatsappNumber.trim(),
    mobileNumber: form.mobileNumber.trim() || undefined,
    companyName: form.companyName.trim() || undefined,
    designation: form.designation || undefined,
    descriptionOfBusiness: form.descriptionOfBusiness.trim() || undefined,
    // Send undefined instead of "" so Mongoose ObjectId casting never fails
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
    if (!validate()) {
      toast.error("Please fix the highlighted fields.");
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
        description="Structured lead capture with auto-generated sequential JSA code & live validation"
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
        onSubmit={(e) => handleSubmit(e, "exit")}
        className="max-w-5xl flex flex-col gap-5"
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
              error={errors.businessOwnerName}
              rightElement={
                form.businessOwnerName.trim().length > 2 ? (
                  <CheckCircle2 size={15} className="text-[#10B981]" />
                ) : undefined
              }
            />

            <CommonInput
              label="Email Address"
              type="email"
              placeholder="owner@company.com"
              leftIcon={<Mail size={14} />}
              clearable
              value={form.email}
              onChange={(e) => setField("email", e.target.value)}
              error={errors.email}
            />

            <CommonInput
              label="WhatsApp Number"
              required
              prefixText="+91"
              placeholder="e.g. 9625222601"
              value={form.whatsappNumber}
              onChange={(e) => setField("whatsappNumber", e.target.value)}
              error={errors.whatsappNumber}
              rightElement={
                isWhatsappValid ? (
                  <CheckCircle2 size={15} className="text-[#10B981]" />
                ) : undefined
              }
            />

            <CommonInput
              label="Alternate Mobile"
              prefixText="+91"
              placeholder="Alternate contact"
              clearable
              value={form.mobileNumber}
              onChange={(e) => setField("mobileNumber", e.target.value)}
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
              onChange={(val) => setField("designation", val)}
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

        {/* STICKY / BOTTOM ACTION BAR */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              setForm(INITIAL_FORM);
              setErrors({});
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer transition-colors"
          >
            <RotateCcw size={13} />
            <span>Reset Form</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/leads")}
              className={`${COMMON_UI.pillBtnGhost} px-5 py-2.5 text-xs`}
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
              className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 hover:bg-[#10B981]/20 px-5 py-2.5 text-xs font-bold text-[#059669] dark:text-[#34D399] transition-all cursor-pointer disabled:opacity-50"
            >
              <PlusCircle size={14} />
              <span>Save & Add Another</span>
            </button>

            <button
              type="submit"
              disabled={submitting}
              onClick={() => setSubmitMode("exit")}
              className={`${COMMON_UI.pillBtnPrimary} px-6 py-2.5 text-xs`}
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