import React, { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { PageHeader } from "@/components/PageHeader";
import { GridColumn, SyneticaDataGrid } from "@/components/SyneticaDataGrid";
import { SlideOverDrawer } from "@/components/SlideOverDrawer";
import { COMMON_UI } from "@/theme/tokens";

interface GenericMasterPageProps {
  gridId: string;
  eyebrow: string;
  title: string;
  description: string;
  endpoint: string;
  fieldKey: string;
  fieldLabel: string;
  placeholder: string;
  icon: React.ReactNode;
  fallbackData?: any[];
}

export const GenericMasterPage: React.FC<GenericMasterPageProps> = ({
  gridId,
  eyebrow,
  title,
  description,
  endpoint,
  fieldKey,
  fieldLabel,
  placeholder,
  icon,
  fallbackData = [],
}) => {
  const toast = useToast();
  const [items, setItems] = useState<any[]>(fallbackData);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchRecords = async (q = search) => {
    setLoading(true);
    try {
      const res = await api.get(endpoint, {
        params: { page: 1, limit: 100, search: q || undefined },
      });
      setItems(res.data?.data || []);
    } catch {
      const query = q.trim().toLowerCase();
      setItems(
        query
          ? fallbackData.filter((i) =>
              String(i[fieldKey] || "").toLowerCase().includes(query)
            )
          : fallbackData
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchRecords(search), 220);
    return () => clearTimeout(t);
  }, [search, endpoint]);

  const openCreate = () => {
    setEditingItem(null);
    setInputValue("");
    setErrorMsg("");
    setDrawerOpen(true);
  };

  const openEdit = (row: any) => {
    setEditingItem(row);
    setInputValue(row[fieldKey] || "");
    setErrorMsg("");
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || inputValue.trim().length < 2) {
      setErrorMsg(`${fieldLabel} must be at least 2 characters.`);
      return;
    }
    setSaving(true);
    try {
      if (editingItem) {
        await api.put(`${endpoint}/${editingItem._id}`, {
          [fieldKey]: inputValue.trim(),
        });
        toast.success(`${fieldLabel} updated!`);
      } else {
        await api.post(endpoint, { [fieldKey]: inputValue.trim() });
        toast.success(`${fieldLabel} created!`);
      }
      setDrawerOpen(false);
      fetchRecords();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to save record.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete "${row[fieldKey]}"?`)) return;
    try {
      await api.delete(`${endpoint}/${row._id}`);
      toast.success(`${fieldLabel} deleted!`);
      fetchRecords();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to delete.");
    }
  };

  const columns: GridColumn[] = [
    {
      key: "srNo",
      title: "#",
      width: 70,
      locked: true,
      accessor: (_, idx) => (
        <span className="font-mono text-xs text-[var(--text-muted)]">
          {String(idx + 1).padStart(2, "0")}
        </span>
      ),
    },
    {
      key: fieldKey,
      title: fieldLabel,
      render: (row) => (
        <span className="font-semibold text-[var(--text-primary)]">
          {row[fieldKey]}
        </span>
      ),
    },
    {
      key: "actions",
      title: "Actions",
      width: 110,
      align: "right",
      locked: true,
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => openEdit(row)}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[#10B981] cursor-pointer"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(row)}
            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-[var(--text-secondary)] hover:text-rose-500 cursor-pointer"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          <button type="button" onClick={openCreate} className={COMMON_UI.pillBtnPrimary}>
            <Plus size={15} />
            Add {fieldLabel}
          </button>
        }
      />

      <div className={`${COMMON_UI.bentoCard} p-5`}>
        <SyneticaDataGrid
          gridId={gridId}
          columns={columns}
          data={items}
          loading={loading}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder={`Search ${fieldLabel.toLowerCase()}...`}
          onRefresh={() => fetchRecords()}
        />
      </div>

      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingItem ? `Edit ${fieldLabel}` : `Create ${fieldLabel}`}
        subtitle={`Master configuration for ${title}`}
        icon={icon}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className={COMMON_UI.pillBtnGhost}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className={COMMON_UI.pillBtnPrimary}
            >
              {saving ? "Saving..." : editingItem ? "Save Changes" : "Create"}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">{fieldLabel} *</label>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                setErrorMsg("");
              }}
              placeholder={placeholder}
              className={COMMON_UI.inputBase}
            />
            {errorMsg && (
              <p className="text-xs text-rose-500 font-medium mt-1">{errorMsg}</p>
            )}
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
