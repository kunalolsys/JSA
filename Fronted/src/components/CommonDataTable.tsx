import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Checkbox,
  Divider,
  Dropdown,
  Input,
  Popover,
  Segmented,
  Space,
  Table,
  Tooltip,
  Typography,
} from "antd";
import type { ColumnsType, TableProps } from "antd/es/table";
import {
  ColumnHeightOutlined,
  HolderOutlined,
  ReloadOutlined,
  SearchOutlined,
  SettingOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import { useThemeTokens } from "@/context/ThemeContext";

const { Text } = Typography;

export interface CustomizableColumn<T = any> {
  key: string;
  title: string;
  dataIndex?: string | string[];
  width?: number;
  align?: "left" | "center" | "right";
  fixed?: "left" | "right";
  defaultVisible?: boolean;
  locked?: boolean; // Cannot be hidden (e.g., Sr. No., Actions)
  render?: (value: any, record: T, index: number) => React.ReactNode;
}

interface SavedTablePrefs {
  order: string[];
  hiddenKeys: string[];
  density: "small" | "middle" | "large";
}

interface CommonDataTableProps<T extends Record<string, any>> {
  tableId: string; // Unique localStorage persistence key per table
  columns: CustomizableColumn<T>[];
  dataSource: T[];
  rowKey?: string;
  loading?: boolean;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  toolbarLeft?: React.ReactNode;
  toolbarRight?: React.ReactNode;
  onRefresh?: () => void;
  pagination?: TableProps<T>["pagination"];
  onChange?: TableProps<T>["onChange"];
  scrollX?: number;
}

export function CommonDataTable<T extends Record<string, any>>({
  tableId,
  columns,
  dataSource,
  rowKey = "_id",
  loading = false,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search records...",
  toolbarLeft,
  toolbarRight,
  onRefresh,
  pagination,
  onChange,
  scrollX = 1100,
}: CommonDataTableProps<T>) {
  const { tokens } = useThemeTokens();
  const storageKey = `jsa_crm_table_prefs_${tableId}`;

  const defaultOrder = useMemo(() => columns.map((c) => c.key), [columns]);
  const defaultHidden = useMemo(
    () => columns.filter((c) => c.defaultVisible === false).map((c) => c.key),
    [columns]
  );

  const [prefs, setPrefs] = useState<SavedTablePrefs>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Merge any new columns added later
        const existingSet = new Set(parsed.order || []);
        const mergedOrder = [
          ...(parsed.order || []).filter((k: string) => defaultOrder.includes(k)),
          ...defaultOrder.filter((k) => !existingSet.has(k)),
        ];
        return {
          order: mergedOrder,
          hiddenKeys: parsed.hiddenKeys || defaultHidden,
          density: parsed.density || "middle",
        };
      }
    } catch {
      // ignore storage error
    }
    return {
      order: defaultOrder,
      hiddenKeys: defaultHidden,
      density: "middle",
    };
  });

  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(prefs));
  }, [prefs, storageKey]);

  const reorderColumns = (fromKey: string, toKey: string) => {
    if (!fromKey || !toKey || fromKey === toKey) return;
    setPrefs((prev) => {
      const nextOrder = [...prev.order];
      const fromIdx = nextOrder.indexOf(fromKey);
      const toIdx = nextOrder.indexOf(toKey);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = nextOrder.splice(fromIdx, 1);
      nextOrder.splice(toIdx, 0, moved);
      return { ...prev, order: nextOrder };
    });
  };

  const toggleColumnVisibility = (key: string) => {
    setPrefs((prev) => {
      const exists = prev.hiddenKeys.includes(key);
      return {
        ...prev,
        hiddenKeys: exists
          ? prev.hiddenKeys.filter((k) => k !== key)
          : [...prev.hiddenKeys, key],
      };
    });
  };

  const resetPreferences = () => {
    const fresh: SavedTablePrefs = {
      order: defaultOrder,
      hiddenKeys: defaultHidden,
      density: "middle",
    };
    setPrefs(fresh);
    localStorage.removeItem(storageKey);
  };

  const orderedColumns = useMemo(() => {
    const map = new Map(columns.map((c) => [c.key, c]));
    return prefs.order.map((k) => map.get(k)).filter(Boolean) as CustomizableColumn<T>[];
  }, [columns, prefs.order]);

  const visibleAntdColumns: ColumnsType<T> = useMemo(() => {
    return orderedColumns
      .filter((col) => col.locked || !prefs.hiddenKeys.includes(col.key))
      .map((col) => ({
        key: col.key,
        dataIndex: col.dataIndex,
        width: col.width,
        align: col.align,
        fixed: col.fixed,
        render: col.render,
        onHeaderCell: () => ({
          draggable: !col.fixed,
          className: `crm-draggable-th ${
            dragOverKey === col.key ? "drag-over" : ""
          }`,
          onDragStart: () => setDraggedKey(col.key),
          onDragOver: (e: React.DragEvent) => {
            e.preventDefault();
            if (draggedKey && draggedKey !== col.key) {
              setDragOverKey(col.key);
            }
          },
          onDragLeave: () => {
            if (dragOverKey === col.key) setDragOverKey(null);
          },
          onDrop: (e: React.DragEvent) => {
            e.preventDefault();
            if (draggedKey) {
              reorderColumns(draggedKey, col.key);
            }
            setDraggedKey(null);
            setDragOverKey(null);
          },
          onDragEnd: () => {
            setDraggedKey(null);
            setDragOverKey(null);
          },
        }),
        title: (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              whiteSpace: "nowrap",
              fontSize: 11.5,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.03em",
            }}
          >
            {!col.fixed && (
              <HolderOutlined
                style={{
                  color: tokens.colors.surface.textMuted,
                  fontSize: 12,
                }}
              />
            )}
            <span>{col.title}</span>
          </div>
        ),
      }));
  }, [orderedColumns, prefs.hiddenKeys, draggedKey, dragOverKey, tokens]);

  const columnCustomizerContent = (
    <div style={{ width: 270 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <Text strong style={{ fontSize: 13 }}>
          Customize & Reorder Columns
        </Text>
        <Button
          type="link"
          size="small"
          icon={<UndoOutlined />}
          onClick={resetPreferences}
          style={{ padding: 0, fontSize: 12 }}
        >
          Reset
        </Button>
      </div>
      <Text type="secondary" style={{ fontSize: 11.5, display: "block", marginBottom: 10 }}>
        Drag headers directly on the table or drag items below to reorder.
      </Text>
      <div
        style={{
          maxHeight: 280,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 4,
          paddingRight: 4,
        }}
      >
        {orderedColumns.map((col) => {
          const isVisible = col.locked || !prefs.hiddenKeys.includes(col.key);
          return (
            <div
              key={col.key}
              draggable={!col.fixed}
              onDragStart={() => setDraggedKey(col.key)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggedKey) reorderColumns(draggedKey, col.key);
                setDraggedKey(null);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "6px 8px",
                borderRadius: 8,
                background: tokens.colors.surface.subtle,
                border: `1px solid ${tokens.colors.surface.border}`,
                cursor: col.fixed ? "default" : "grab",
              }}
            >
              <Space size={8}>
                <HolderOutlined style={{ color: tokens.colors.surface.textMuted }} />
                <Checkbox
                  checked={isVisible}
                  disabled={col.locked}
                  onChange={() => toggleColumnVisibility(col.key)}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 500 }}>{col.title}</span>
                </Checkbox>
              </Space>
              {col.locked && (
                <Text type="secondary" style={{ fontSize: 10.5 }}>
                  Pinned
                </Text>
              )}
            </div>
          );
        })}
      </div>
      <Divider style={{ margin: "10px 0" }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ fontSize: 12, fontWeight: 600 }}>Row Density</Text>
        <Segmented
          size="small"
          value={prefs.density}
          onChange={(val) =>
            setPrefs((prev) => ({
              ...prev,
              density: val as "small" | "middle" | "large",
            }))
          }
          options={[
            { label: "Compact", value: "small" },
            { label: "Default", value: "middle" },
            { label: "Spacious", value: "large" },
          ]}
        />
      </div>
    </div>
  );

  return (
    <div>
      {/* Unified Table Control Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <Space wrap size="middle">
          {onSearchChange && (
            <Input
              prefix={<SearchOutlined style={{ color: tokens.colors.surface.textMuted }} />}
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              style={{ width: 280, borderRadius: 8 }}
              allowClear
            />
          )}
          {toolbarLeft}
        </Space>

        <Space wrap size="small">
          {toolbarRight}
          {onRefresh && (
            <Tooltip title="Refresh Data">
              <Button icon={<ReloadOutlined spin={loading} />} onClick={onRefresh} />
            </Tooltip>
          )}
          <Popover
            content={columnCustomizerContent}
            trigger="click"
            placement="bottomRight"
          >
            <Button icon={<SettingOutlined />}>
              Columns ({visibleAntdColumns.length}/{columns.length})
            </Button>
          </Popover>
        </Space>
      </div>

      <Table<T>
        rowKey={rowKey}
        loading={loading}
        size={prefs.density}
        columns={visibleAntdColumns}
        dataSource={dataSource}
        onChange={onChange}
        pagination={
          pagination !== undefined
            ? pagination
            : {
                pageSize: 10,
                showSizeChanger: true,
                showTotal: (t, range) =>
                  `Showing ${range[0]} to ${range[1]} of ${t} results`,
              }
        }
        scroll={{ x: scrollX }}
      />
    </div>
  );
}
