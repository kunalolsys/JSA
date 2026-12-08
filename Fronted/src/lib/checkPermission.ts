import { useAuth } from "@/context/AuthContext";

export const useCan = () => {
  const { hasPermission } = useAuth();

  const getModulePerms = (moduleKey: string) => {
    const canView = hasPermission(`${moduleKey}-list`);
    const canCreate = hasPermission(`${moduleKey}-create`);
    const canEdit = hasPermission(`${moduleKey}-edit`);
    const canDelete = hasPermission(`${moduleKey}-delete`);
    const canImport = hasPermission(`${moduleKey}-import`);
    const canExport = hasPermission(`${moduleKey}-export`);

    return {
      canView,
      canCreate,
      canEdit,
      canDelete,
      canImport,
      canExport,
      canImportOrExport: canImport || canExport,
      canEditOrDelete: canEdit || canDelete,
    };
  };

  return { can: hasPermission, getModulePerms };
};
