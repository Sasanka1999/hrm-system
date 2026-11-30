import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import {
  X, Upload, FileText, CheckCircle2, XCircle, Trash2,
  Download, AlertCircle, Eye, Shield, ShieldCheck
} from 'lucide-react';

// ============================================================
// TYPES
// ============================================================
interface Document {
  id: number;
  employeeId: number;
  employeeName: string;
  empNo: string;
  documentType: string;
  documentName: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  contentType: string;
  expiryDate: string | null;
  verified: boolean;
  verifiedBy: string | null;
  verifiedAt: string | null;
  notes: string | null;
  createdAt: string;
}

interface Props {
  employeeId: number | null;   // null = self-service (uses /me endpoints)
  employeeName?: string;
  canVerify?: boolean;          // true for HR
  canUpload?: boolean;          // default true
  onClose: () => void;
}

const DOC_TYPES = [
  { value: 'NIC', label: 'National ID (NIC)' },
  { value: 'PASSPORT', label: 'Passport' },
  { value: 'DRIVING_LICENSE', label: 'Driving License' },
  { value: 'BIRTH_CERTIFICATE', label: 'Birth Certificate' },
  { value: 'DEGREE', label: 'Degree Certificate' },
  { value: 'DIPLOMA', label: 'Diploma Certificate' },
  { value: 'AL_CERTIFICATE', label: 'A/L Certificate' },
  { value: 'OL_CERTIFICATE', label: 'O/L Certificate' },
  { value: 'PROFESSIONAL', label: 'Professional Cert (CIMA/ACCA/CA)' },
  { value: 'CONTRACT', label: 'Employment Contract' },
  { value: 'OFFER_LETTER', label: 'Offer Letter' },
  { value: 'MEDICAL', label: 'Medical Certificate' },
  { value: 'OTHER', label: 'Other' },
];

const DOC_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  DOC_TYPES.map(d => [d.value, d.label])
);

// ============================================================
// COMPONENT
// ============================================================
export default function DocumentsModal({
  employeeId, employeeName, canVerify = false, canUpload = true, onClose
}: Props) {
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  // Upload form state
  const [file, setFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState('NIC');
  const [documentName, setDocumentName] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);

  const isSelfMode = employeeId === null;
  const baseUrl = isSelfMode ? '/documents/me' : `/documents/employee/${employeeId}`;

  const loadDocs = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get(baseUrl);
      setDocs(res.data);
    } catch (err) {
      console.error(err);
      alert('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadDocs(); }, [employeeId]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) { alert('Please select a file'); return; }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('documentType', documentType);
      if (documentName) fd.append('documentName', documentName);
      if (expiryDate) fd.append('expiryDate', expiryDate);
      if (notes) fd.append('notes', notes);

      const url = isSelfMode
        ? '/documents/me'
        : `/documents/employee/${employeeId}`;

      await axiosClient.post(url, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      // reset
      setFile(null); setDocumentName(''); setExpiryDate(''); setNotes('');
      setDocumentType('NIC');
      (document.getElementById('doc-file-input') as HTMLInputElement).value = '';
      loadDocs();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const toggleVerify = async (doc: Document) => {
    try {
      await axiosClient.put(`/documents/${doc.id}/verify`, {
        verified: !doc.verified,
        notes: doc.notes
      });
      loadDocs();
    } catch { alert('Failed to update verification'); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this document?')) return;
    try {
      await axiosClient.delete(`/documents/${id}`);
      loadDocs();
    } catch { alert('Delete failed'); }
  };

  const formatBytes = (bytes: number) => {
    if (!bytes) return '-';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const isExpiringSoon = (expiry: string | null) => {
    if (!expiry) return false;
    const days = (new Date(expiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    return days >= 0 && days <= 60;
  };

  const isExpired = (expiry: string | null) => {
    if (!expiry) return false;
    return new Date(expiry).getTime() < Date.now();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 backdrop-blur-sm overflow-y-auto py-10">
      <div className="bg-white rounded-xl shadow-xl w-[950px] my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div>
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              {isSelfMode ? 'My Documents' : `Documents — ${employeeName}`}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {docs.length} document{docs.length !== 1 ? 's' : ''} on file
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* Upload Form */}
        {canUpload && (
          <div className="px-6 py-4 bg-blue-50 border-b border-blue-100">
            <h3 className="text-sm font-bold text-blue-900 mb-3 flex items-center gap-2">
              <Upload className="h-4 w-4" /> Upload New Document
            </h3>
            <form onSubmit={handleUpload} className="grid grid-cols-5 gap-2 items-end">
              <div className="col-span-2">
                <label className="block text-[10px] text-gray-600 mb-1">File *</label>
                <input
                  id="doc-file-input"
                  type="file"
                  required
                  onChange={e => setFile(e.target.files?.[0] || null)}
                  className="w-full text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-blue-600 file:text-white file:text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-600 mb-1">Type *</label>
                <select
                  value={documentType}
                  onChange={e => setDocumentType(e.target.value)}
                  className="w-full border rounded p-1.5 text-xs bg-white"
                >
                  {DOC_TYPES.map(dt => (
                    <option key={dt.value} value={dt.value}>{dt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-gray-600 mb-1">Display Name</label>
                <input
                  value={documentName}
                  onChange={e => setDocumentName(e.target.value)}
                  placeholder="Optional"
                  className="w-full border rounded p-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-600 mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={e => setExpiryDate(e.target.value)}
                  className="w-full border rounded p-1.5 text-xs"
                />
              </div>
              <div className="col-span-4">
                <label className="block text-[10px] text-gray-600 mb-1">Notes</label>
                <input
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Optional notes"
                  className="w-full border rounded p-1.5 text-xs"
                />
              </div>
              <div>
                <button
                  type="submit"
                  disabled={uploading || !file}
                  className="w-full bg-blue-600 text-white text-xs font-bold py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Document List */}
        <div className="p-6">
          {loading ? (
            <p className="text-center text-gray-500 text-sm py-8">Loading...</p>
          ) : docs.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500 text-sm">No documents uploaded yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {docs.map(doc => (
                <div
                  key={doc.id}
                  className="border rounded-lg p-3 hover:bg-gray-50 flex items-center gap-3"
                >
                  <div className="p-2 bg-blue-50 rounded">
                    <FileText className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-gray-800 truncate">
                        {doc.documentName}
                      </span>
                      <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-medium">
                        {DOC_TYPE_LABELS[doc.documentType] || doc.documentType}
                      </span>
                      {doc.verified ? (
                        <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded font-bold flex items-center gap-1">
                          <ShieldCheck className="h-3 w-3" /> Verified
                        </span>
                      ) : (
                        <span className="text-[10px] bg-orange-100 text-orange-700 px-2 py-0.5 rounded font-bold flex items-center gap-1">
                          <Shield className="h-3 w-3" /> Unverified
                        </span>
                      )}
                      {doc.expiryDate && isExpired(doc.expiryDate) && (
                        <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded font-bold">
                          EXPIRED
                        </span>
                      )}
                      {doc.expiryDate && !isExpired(doc.expiryDate) && isExpiringSoon(doc.expiryDate) && (
                        <span className="text-[10px] bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded font-bold flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" /> Expiring
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {doc.fileName} • {formatBytes(doc.fileSize)}
                      {doc.expiryDate && <> • Expires: {new Date(doc.expiryDate).toLocaleDateString()}</>}
                      {doc.verified && doc.verifiedBy && <> • by {doc.verifiedBy}</>}
                    </div>
                    {doc.notes && (
                      <div className="text-xs text-gray-400 mt-0.5 italic">{doc.notes}</div>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <a
                      href={`http://localhost:8080${doc.fileUrl}`}
                      target="_blank" rel="noopener noreferrer"
                      className="p-2 text-gray-600 hover:bg-gray-100 rounded"
                      title="View / Download"
                    >
                      <Eye className="h-4 w-4" />
                    </a>
                    <a
                      href={`http://localhost:8080${doc.fileUrl}`}
                      download={doc.fileName}
                      className="p-2 text-gray-600 hover:bg-gray-100 rounded"
                      title="Download"
                    >
                      <Download className="h-4 w-4" />
                    </a>
                    {canVerify && (
                      <button
                        onClick={() => toggleVerify(doc)}
                        className={`p-2 rounded ${
                          doc.verified
                            ? 'text-green-600 hover:bg-green-50'
                            : 'text-orange-600 hover:bg-orange-50'
                        }`}
                        title={doc.verified ? 'Unverify' : 'Verify'}
                      >
                        {doc.verified ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t bg-gray-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded-lg"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}