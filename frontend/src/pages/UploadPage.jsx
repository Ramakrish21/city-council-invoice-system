import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, FileText, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { invoiceApi } from '../api/invoiceApi';

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

export default function UploadPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const validateAndSelect = (selected) => {
    setError('');
    setStatusMessage('');
    if (!selected) return;

    if (!ALLOWED_TYPES.includes(selected.type.toLowerCase())) {
      setError('Unsupported file format. Please upload a PDF, JPG, JPEG, or PNG invoice.');
      setFile(null);
      return;
    }
    if (selected.size > MAX_SIZE_BYTES) {
      setError('File exceeds the 10 MB size limit.');
      setFile(null);
      return;
    }
    setFile(selected);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    validateAndSelect(e.dataTransfer.files?.[0]);
  };

  const handleUpload = async () => {
    if (!file) return;
    setError('');
    setProcessing(true);
    setUploadProgress(0);
    setStatusMessage('Uploading invoice to server...');

    try {
      const processedInvoice = await invoiceApi.uploadInvoice(file, (evt) => {
        if (evt.total) {
          const pct = Math.round((evt.loaded * 100) / evt.total);
          setUploadProgress(pct);
          if (pct === 100) {
            setStatusMessage('Extracting invoice fields with AI & running validation...');
          }
        }
      });

      setStatusMessage('Extraction complete! Redirecting to invoice details...');
      setTimeout(() => navigate(`/invoices/${processedInvoice.id}`), 600);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process invoice. Please check the backend server.');
      setStatusMessage('');
    } finally {
      setProcessing(false);
    }
  };

  const formatBytes = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#0f2544]">Upload Supplier Invoice</h2>
        <p className="text-sm text-slate-500">
          Upload a PDF or scanned image. AI will extract fields, validate totals, and check for duplicates.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        {/* Drop Zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
            dragging ? 'border-[#0f2544] bg-blue-50/50' : 'border-slate-300 hover:border-[#0f2544] bg-slate-50/50'
          }`}
        >
          <UploadCloud className="w-10 h-10 text-[#0f2544] mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-700">
            Drag and drop an invoice here, or <span className="text-blue-700 underline">browse files</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">Accepted formats: PDF, JPG, JPEG, PNG (Max 10 MB)</p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="hidden"
            onChange={(e) => validateAndSelect(e.target.files?.[0])}
          />
        </div>

        {/* Selected File Preview */}
        {file && (
          <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-5 h-5 text-[#0f2544] shrink-0" />
              <div className="truncate">
                <div className="text-sm font-medium text-slate-800 truncate">{file.name}</div>
                <div className="text-xs text-slate-500">{formatBytes(file.size)}</div>
              </div>
            </div>
            {!processing && (
              <button
                onClick={() => setFile(null)}
                className="text-xs text-slate-500 hover:text-red-600 cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>
        )}

        {/* Progress Bar */}
        {processing && (
          <div className="space-y-2">
            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-[#0f2544] h-2 transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0f2544]" />
              {statusMessage} ({uploadProgress}%)
            </div>
          </div>
        )}

        {/* Success / Error Alerts */}
        {!processing && statusMessage && (
          <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg px-4 py-3 text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {statusMessage}
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Submit Button */}
        <button
          disabled={!file || processing}
          onClick={handleUpload}
          className="w-full bg-[#0f2544] hover:bg-[#1a3a66] disabled:bg-slate-300 text-white font-medium text-sm py-2.5 rounded-lg cursor-pointer disabled:cursor-not-allowed"
        >
          {processing ? 'Processing Invoice...' : 'Process Invoice'}
        </button>
      </div>
    </div>
  );
}