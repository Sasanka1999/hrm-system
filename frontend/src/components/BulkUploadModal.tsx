import { useState } from 'react';
import axiosClient from '../api/axiosClient';
import {
  X,
  Upload,
  Download,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  RefreshCw,
} from 'lucide-react';

interface Props {
  companies: { id: number; name: string }[];
  onClose: () => void;
  onSuccess: () => void;
}

interface BulkUploadResult {
  successCount: number;
  skippedCount: number;
  failedCount: number;
  errors: string[];
  warnings: string[];
}

const MAX_FILE_SIZE_MB = 10;

export default function BulkUploadModal({ companies, onClose, onSuccess }: Props) {
  const [companyId, setCompanyId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [result, setResult] = useState<BulkUploadResult | null>(null);

  const handleDownloadTemplate = async () => {
    setDownloading(true);
    try {
      const res = await axiosClient.get('/employees/bulk-upload/template', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Employee_Upload_Template.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Failed to download template. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    if (selected && selected.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      alert(`File is too large. Maximum size is ${MAX_FILE_SIZE_MB} MB.`);
      e.target.value = '';
      setFile(null);
      return;
    }
    setFile(selected);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) {
      alert('Please select a company');
      return;
    }
    if (!file) {
      alert('Please select a file');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('companyId', companyId);
    formData.append('file', file);

    try {
      const res = await axiosClient.post<BulkUploadResult>('/employees/bulk-upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res.data);
      onSuccess();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    if (uploading) return;
    onClose();
  };

  const hasErrors = result && result.errors.length > 0;
  const hasWarnings = result && result.warnings.length > 0;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-3 sm:p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[92vh] flex flex-col">
        {/* ===== Header ===== */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b shrink-0">
          <h2 className="text-base sm:text-lg font-bold text-gray-800 flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-green-600" />
            Bulk Upload Employees
          </h2>
          <button
            onClick={handleClose}
            disabled={uploading}
            className="p-2 hover:bg-gray-100 rounded disabled:opacity-40"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* ===== Body (scrollable) ===== */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          {result ? (
            /* ===== RESULT VIEW ===== */
            <div className="space-y-4">
              <div className="text-center">
                <CheckCircle2 className="h-14 w-14 text-green-500 mx-auto" />
                <h3 className="text-lg sm:text-xl font-bold text-gray-800 mt-2">
                  Upload Complete
                </h3>
              </div>

              {/* Summary Cards */}
              {/* Summary Cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
                  <p className="text-xs text-green-700 font-medium">Imported</p>
                  <p className="text-2xl font-bold text-green-700">{result.successCount}</p>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
                  <p className="text-xs text-blue-700 font-medium">Skipped</p>
                  <p className="text-2xl font-bold text-blue-700">{result.skippedCount}</p>
                </div>

                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
                  <p className="text-xs text-red-700 font-medium">Failed</p>
                  <p className="text-2xl font-bold text-red-700">{result.failedCount}</p>
                </div>
              </div>

              {/* Warnings */}
              {hasWarnings && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0" />
                    <p className="text-sm font-semibold text-amber-800">
                      Warnings ({result.warnings.length})
                    </p>
                  </div>
                  <p className="text-xs text-amber-700 mb-2">
                    These rows were saved but some secondary actions were skipped.
                  </p>
                  <div className="max-h-32 overflow-y-auto space-y-1">
                    {result.warnings.map((w, i) => (
                      <div
                        key={i}
                        className="text-xs text-amber-800 bg-white/60 rounded px-2 py-1"
                      >
                        {w}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Errors */}
              {hasErrors && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
                    <p className="text-sm font-semibold text-red-800">
                      Errors ({result.errors.length})
                    </p>
                  </div>
                  <p className="text-xs text-red-700 mb-2">
                    These rows were not saved. Fix the data and re-upload.
                  </p>
                  <div className="max-h-40 overflow-y-auto space-y-1">
                    {result.errors.map((err, i) => (
                      <div
                        key={i}
                        className="text-xs text-red-800 bg-white/60 rounded px-2 py-1"
                      >
                        {err}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!hasErrors && !hasWarnings && (
                <div className="bg-gray-50 rounded-lg p-3 text-center text-sm text-gray-600">
                  Upload completed successfully. All new employees were imported.
                  Existing employees were skipped.
                </div>
              )}
            </div>
          ) : (
            /* ===== UPLOAD FORM ===== */
            <form onSubmit={handleUpload} className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-blue-800 space-y-1">
                  <p className="font-semibold">How to upload:</p>
                  <ol className="list-decimal list-inside space-y-0.5 ml-1">
                    <li>Download the Excel template below.</li>
                    <li>Fill in employee data (50 columns).</li>
                    <li>
                      Do <strong>not</strong> change column headers or their order.
                    </li>
                    <li>Save as .xlsx and upload here.</li>
                  </ol>
                </div>
              </div>

              {/* Template Download */}
              <button
                type="button"
                onClick={handleDownloadTemplate}
                disabled={downloading}
                className="w-full border-2 border-dashed border-gray-300 rounded-lg p-3 text-sm text-gray-600 hover:bg-gray-50 hover:border-green-400 transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {downloading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Downloading...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    Download Excel Template
                  </>
                )}
              </button>

              {/* Company Select */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Target Company <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={companyId}
                  onChange={(e) => setCompanyId(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2.5 text-sm bg-white focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                >
                  <option value="">-- Select Company --</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* File Input */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Upload Excel File <span className="text-red-500">*</span>
                </label>
                <input
                  type="file"
                  accept=".xlsx, .xls"
                  required
                  onChange={handleFileChange}
                  className="w-full text-sm file:mr-3 file:py-2 file:px-4 file:rounded file:border-0 file:bg-green-50 file:text-green-700 file:cursor-pointer hover:file:bg-green-100"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Max file size: {MAX_FILE_SIZE_MB} MB · Format: .xlsx / .xls
                </p>
                {file && (
                  <p className="text-xs text-green-700 mt-1 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    {file.name} ({(file.size / 1024).toFixed(1)} KB)
                  </p>
                )}
              </div>
            </form>
          )}
        </div>

        {/* ===== Footer (sticky) ===== */}
        <div className="px-4 sm:px-6 py-3 border-t bg-gray-50 rounded-b-xl shrink-0 flex justify-end gap-2">
          {result ? (
            <>
              <button
                onClick={() => {
                  setResult(null);
                  setFile(null);
                  setCompanyId('');
                }}
                className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 rounded-lg flex items-center gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Upload Another
              </button>
              <button
                onClick={onClose}
                className="px-6 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Close
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={uploading}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                type="submit"
                form=""
                onClick={handleUpload}
                disabled={uploading || !file || !companyId}
                className="px-6 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Upload Data
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}