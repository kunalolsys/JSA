export const MODULE_MATRIX = [
  { key: "dashboard", label: "Dashboard & KPIs", actions: ["view"] },
  { key: "lead", label: "Leads & Direct Entry", actions: ["view", "list", "create", "update", "delete", "restore", "import", "export"] },
  { key: "report", label: "Reports & Due Payments", actions: ["view", "list", "create", "update", "export"] },
  { key: "user", label: "Sales Agents & User Access", actions: ["view", "list", "create", "update", "delete"] },
  { key: "role", label: "Roles & Permission Matrix", actions: ["view", "list", "create", "update", "delete"] },
  { key: "permission", label: "Permissions Master", actions: ["view", "list", "create", "update", "delete"] },
  { key: "tag", label: "Tags Master", actions: ["view", "list", "create", "update", "delete"] },
  { key: "category", label: "Categories Master", actions: ["view", "list", "create", "update", "delete"] },
  { key: "business-category", label: "Business Categories Master", actions: ["view", "list", "create", "update", "delete"] },
  { key: "audit", label: "Audit Logs", actions: ["view", "list"] },
];

export const MODULE_REGISTRY = MODULE_MATRIX;

export const ALLOWED_ACTIONS = [
  { key: "view", label: "View" },
  { key: "list", label: "List" },
  { key: "create", label: "Create" },
  { key: "update", label: "Update" },
  { key: "delete", label: "Delete" },
  { key: "restore", label: "Restore" },
  { key: "import", label: "Import" },
  { key: "export", label: "Export" },
];

export const ACTION_ALIASES = {
  edit: "update",
};

export const MODULE_BY_KEY = new Map(MODULE_MATRIX.map((m) => [m.key, m]));
export const VALID_ACTION_KEYS = new Set(ALLOWED_ACTIONS.map((a) => a.key));

export const VALID_PERMISSION_MAP = new Map();
for (const mod of MODULE_MATRIX) {
  for (const act of mod.actions) {
    const canonical = `${mod.key}-${act}`;
    VALID_PERMISSION_MAP.set(canonical, {
      name: canonical,
      module: mod.key,
      moduleLabel: mod.label,
      action: act,
    });
  }
}

export const PERMISSIONS = Array.from(VALID_PERMISSION_MAP.keys());

export function normalizePermissionInput(input) {
  let rawModule = "";
  let rawAction = "";

  if (typeof input === "object" && input !== null) {
    rawModule = String(input.module || "").trim().toLowerCase();
    rawAction = String(input.action || "").trim().toLowerCase();
  } else {
    const str = String(input || "").trim().toLowerCase();
    const lastDash = str.lastIndexOf("-");
    if (lastDash === -1) {
      const err = new Error(
        `Invalid permission format: "${input}". Expected "<module>-<action>".`
      );
      err.statusCode = 400;
      throw err;
    }
    rawModule = str.slice(0, lastDash);
    rawAction = str.slice(lastDash + 1);
  }

  const normalizedAction = ACTION_ALIASES[rawAction] || rawAction;
  const modObj = MODULE_BY_KEY.get(rawModule);

  if (!modObj) {
    const err = new Error(`Invalid module "${rawModule}".`);
    err.statusCode = 400;
    throw err;
  }

  if (!VALID_ACTION_KEYS.has(normalizedAction)) {
    const err = new Error(
      `Invalid action "${rawAction}". Allowed actions: ${Array.from(VALID_ACTION_KEYS).join(", ")}.`
    );
    err.statusCode = 400;
    throw err;
  }

  return {
    name: `${modObj.key}-${normalizedAction}`,
    module: modObj.key,
    moduleLabel: modObj.label,
    action: normalizedAction,
  };
}

export function validatePermissionList(list = []) {
  if (!Array.isArray(list)) {
    const err = new Error("Permissions must be an array.");
    err.statusCode = 400;
    throw err;
  }

  const unique = new Set();
  for (const item of list) {
    if (!item) continue;
    if (item === "__CUSTOM_EMPTY__") {
      unique.add("__CUSTOM_EMPTY__");
      continue;
    }
    const normalized = normalizePermissionInput(item);
    unique.add(normalized.name);
  }
  return Array.from(unique);
}
