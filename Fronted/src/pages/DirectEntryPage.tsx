import React, { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Save } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import {
  MOCK_BUSINESS_CATEGORIES,
  MOCK_CATEGORIES,
  MOCK_TAGS,
} from "@/lib/mockData";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import { COMMON_UI } from "@/theme/tokens";

export const DirectEntryPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [nextCode, setNextCode] = useState("JSA-14420");
  const [bizCategories, setBizCategories] = useState<any[]>(MOCK_BUSINESS_CATEGORIES);
  const [categories, setCategories] = useState<any[]>(MOCK_CATEGORIES);
  const [tags, setTags] = useState<any[]>(MOCK_TAGS);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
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
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    Promise.allSettled([
      api.get("/leads/next-code"),
      api.get("/business-categories/dropdown"),
      api.get("/categories/dropdown"),
      api.get("/tags/dropdown"),
    ]).then(([codeRes, bcRes, catRes, tagRes]) => {
      if (codeRes.status === "fulfilled")
        setNextCode(codeRes.value.data?.data?.nextCode || "JSA-14420");
      if (bcRes.status === "fulfilled")
        setBizCategories(bcRes.value.data?.data || MOCK_BUSINESS_CATEGORIES);
      if (catRes.status === "fulfilled")
        setCategories(catRes.value.data?.data || MOCK_CATEGORIES);
      if (tagRes.status === "fulfilled")
        setTags(tagRes.value.data?.data || MOCK_TAGS);
    });
  }, []);

  const setField = (key: string, val: any) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const toggleTag = (id: string) => {
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(id)
        ? prev.tags.filter((t) => t !== id)
        : [...prev.tags, id],
    }));
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!form.businessOwnerName.trim())
      nextErrors.businessOwnerName = "Business Owner Name is required";
    if (!form.whatsappNumber.trim())
      nextErrors.whatsappNumber = "WhatsApp Number is required";
    else if (!/^[0-9+\s-]{8,15}$/.test(form.whatsappNumber.trim()))
      nextErrors.whatsappNumber = "Enter a valid 10-digit WhatsApp number";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      nextErrors.email = "Invalid email address";
    if (!form.designation) nextErrors.designation = "Designation is required";

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post("/leads", form);
      toast.success(`Lead ${res.data?.data?.code || nextCode} created!`);
      navigate("/leads");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Saved in preview mode.");
      navigate("/leads");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Lead Ingestion"
        title="Direct Entry Form"
        description="Structured lead capture with auto-generated sequential JSA code & live validation"
        actions={
          <button
            type="button"
            onClick={() => navigate("/leads")}
            className={COMMON_UI.pillBtnGhost}
          >
            <ArrowLeft size={14} />
            <span>Back to Lead List</span>
          </button>
        }
      />

      <form onSubmit={handleSubmit} className="max-w-5xl flex flex-col gap-5">
        <div className={`${COMMON_UI.bentoCard} p-6`}>
          <div className={`${COMMON_UI.sectionEyebrow} mb-4`}>
            01 • Identity & Primary Contact
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">Auto Code</label>
              <input
                type="text"
                value={nextCode}
                disabled
                className={`${COMMON_UI.inputBase} font-mono font-bold opacity-85`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">Source</label>
              <input
                type="text"
                value={form.source}
                onChange={(e) => setField("source", e.target.value)}
                placeholder="e.g. Lead, Paid, Webinar"
                className={COMMON_UI.inputBase}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                Business Owner Name *
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={form.businessOwnerName}
                  onChange={(e) => setField("businessOwnerName", e.target.value)}
                  placeholder="Full name"
                  className={COMMON_UI.inputBase}
                />
                {form.businessOwnerName.trim().length > 2 && (
                  <CheckCircle2
                    size={15}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#10B981]"
                  />
                )}
              </div>
              {errors.businessOwnerName && (
                <p className="text-xs text-rose-500 mt-1">{errors.businessOwnerName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setField("email", e.target.value)}
                placeholder="owner@company.com"
                className={COMMON_UI.inputBase}
              />
              {errors.email && (
                <p className="text-xs text-rose-500 mt-1">{errors.email}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                WhatsApp Number *
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={form.whatsappNumber}
                  onChange={(e) => setField("whatsappNumber", e.target.value)}
                  placeholder="e.g. 9625222601"
                  className={COMMON_UI.inputBase}
                />
                {/^[0-9+\s-]{8,15}$/.test(form.whatsappNumber.trim()) && (
                  <CheckCircle2
                    size={15}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#10B981]"
                  />
                )}
              </div>
              {errors.whatsappNumber && (
                <p className="text-xs text-rose-500 mt-1">{errors.whatsappNumber}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">Mobile Number</label>
              <input
                type="text"
                value={form.mobileNumber}
                onChange={(e) => setField("mobileNumber", e.target.value)}
                placeholder="Alternate contact"
                className={COMMON_UI.inputBase}
              />
            </div>
          </div>
        </div>

        <div className={`${COMMON_UI.bentoCard} p-6`}>
          <div className={`${COMMON_UI.sectionEyebrow} mb-4`}>
            02 • Organization & Classification
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">Company Name</label>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => setField("companyName", e.target.value)}
                placeholder="Company Pvt. Ltd."
                className={COMMON_UI.inputBase}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">Designation *</label>
              <select
                value={form.designation}
                onChange={(e) => setField("designation", e.target.value)}
                className={COMMON_UI.inputBase}
              >
                <option value="">-- Select --</option>
                <option value="Proprietor">Proprietor</option>
                <option value="Director">Director</option>
                <option value="Partner">Partner</option>
                <option value="CEO / Founder">CEO / Founder</option>
                <option value="Manager">Manager</option>
              </select>
              {errors.designation && (
                <p className="text-xs text-rose-500 mt-1">{errors.designation}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">Business Category</label>
              <select
                value={form.businessCategory}
                onChange={(e) => setField("businessCategory", e.target.value)}
                className={COMMON_UI.inputBase}
              >
                <option value="">-- Select --</option>
                {bizCategories.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name || b.categoryName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">Annual Turnover</label>
              <select
                value={form.annualTurnover}
                onChange={(e) => setField("annualTurnover", e.target.value)}
                className={COMMON_UI.inputBase}
              >
                <option value="">-- Select --</option>
                <option value="Below 1 Cr">Below 1 Cr</option>
                <option value="1 Cr - 5 Cr">1 Cr - 5 Cr</option>
                <option value="5 Cr - 10 Cr">5 Cr - 10 Cr</option>
                <option value="10 Cr - 25 Cr">10 Cr - 25 Cr</option>
                <option value="25 Cr+">25 Cr+</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">Category</label>
              <select
                value={form.category}
                onChange={(e) => setField("category", e.target.value)}
                className={COMMON_UI.inputBase}
              >
                <option value="">-- Select --</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-bold mb-1.5">
                Assign Tags (Click to Toggle)
              </label>
              <div className="flex flex-wrap gap-2">
                {tags.map((t) => {
                  const active = form.tags.includes(t._id);
                  return (
                    <button
                      key={t._id}
                      type="button"
                      onClick={() => toggleTag(t._id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold leading-none whitespace-nowrap transition-all cursor-pointer ${
                        active
                          ? "bg-[#10B981] text-white shadow-xs"
                          : "border border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-bold mb-1.5">
                Description of Business
              </label>
              <textarea
                rows={2}
                value={form.descriptionOfBusiness}
                onChange={(e) => setField("descriptionOfBusiness", e.target.value)}
                placeholder="Describe business activities..."
                className={COMMON_UI.inputBase}
              />
            </div>
          </div>
        </div>

        <div className={`${COMMON_UI.bentoCard} p-6`}>
          <div className={`${COMMON_UI.sectionEyebrow} mb-4`}>
            03 • Internal Codes & Location
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">GM</label>
              <input
                type="text"
                value={form.gm}
                onChange={(e) => setField("gm", e.target.value)}
                className={COMMON_UI.inputBase}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">TE</label>
              <input
                type="text"
                value={form.te}
                onChange={(e) => setField("te", e.target.value)}
                className={COMMON_UI.inputBase}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">WS Code</label>
              <input
                type="text"
                value={form.wsCode}
                onChange={(e) => setField("wsCode", e.target.value)}
                className={COMMON_UI.inputBase}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">GST Number</label>
              <input
                type="text"
                value={form.gstNumber}
                onChange={(e) => setField("gstNumber", e.target.value)}
                className={COMMON_UI.inputBase}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setField("city", e.target.value)}
                className={COMMON_UI.inputBase}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">State</label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setField("state", e.target.value)}
                className={COMMON_UI.inputBase}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1.5">Full Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setField("address", e.target.value)}
                className={COMMON_UI.inputBase}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className={`${COMMON_UI.pillBtnPrimary} px-6 py-3 text-sm`}
          >
            <Save size={15} />
            <span>{submitting ? "Submitting..." : "Save Direct Entry"}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/leads")}
            className={`${COMMON_UI.pillBtnGhost} px-5 py-3 text-sm`}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};
