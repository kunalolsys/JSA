import React, { useState } from "react";
import { Alert, App, Button, Modal, Space, Tag, Typography, Upload } from "antd";
import {
  DownloadOutlined,
  FileExcelOutlined,
  InboxOutlined,
} from "@ant-design/icons";
import api from "@/lib/api";

const { Dragger } = Upload;
const { Text } = Typography;

interface CommonImportModalProps {
  open: boolean;
  onClose: () => void;
  onSuccessRefresh: () => void;
}

export const CommonImportModal: React.FC<CommonImportModalProps> = ({
  open,
  onClose,
  onSuccessRefresh,
}) => {
  const { message } = App.useApp();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleDownloadTemplate = async () => {
    try {
      const res = await api.get("/leads/import/template", {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "jsa_crm_lead_import_template.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      message.error("Failed to download template.");
    }
  };

  const handleUpload = async () => {
    if (!file) {
      message.warning("Please select a CSV or Excel file first.");
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await api.post("/leads/import", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResult(res.data?.data);
      message.success("CRM Lead import completed!");
      onSuccessRefresh();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Import failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={
        <Space>
          <FileExcelOutlined style={{ color: "#10B981" }} />
          <span>CRM Lead Bulk Import (CSV / XLSX)</span>
        </Space>
      }
      footer={[
        <Button key="tpl" icon={<DownloadOutlined />} onClick={handleDownloadTemplate}>
          Sample Template
        </Button>,
        <Button key="close" onClick={onClose}>
          Close
        </Button>,
        <Button
          key="submit"
          type="primary"
          loading={uploading}
          onClick={handleUpload}
          style={{ background: "#4F46E5", borderColor: "#4F46E5" }}
        >
          Start Import
        </Button>,
      ]}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Dragger
          maxCount={1}
          accept=".csv,.xlsx,.xls"
          beforeUpload={(f) => {
            setFile(f);
            setResult(null);
            return false;
          }}
          onRemove={() => setFile(null)}
        >
          <p className="ant-upload-drag-icon">
            <InboxOutlined style={{ color: "#4F46E5" }} />
          </p>
          <p className="ant-upload-text">Click or drag CSV/XLSX spreadsheet here</p>
          <p className="ant-upload-hint">
            Auto-generates JSA-XXXXX codes for rows with blank Code column.
          </p>
        </Dragger>

        {result && (
          <Alert
            type="success"
            showIcon
            message={
              <Space wrap>
                <Text strong>Import Summary:</Text>
                <Tag color="blue">Total: {result.totalRows}</Tag>
                <Tag color="green">Inserted: {result.insertedCount}</Tag>
                <Tag color="red">Skipped: {result.skippedCount}</Tag>
              </Space>
            }
          />
        )}
      </div>
    </Modal>
  );
};
