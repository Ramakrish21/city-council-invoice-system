
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Save,
  CopyX
} from 'lucide-react';

import { invoiceApi } from '../api/invoiceApi';
import StatusBadge from '../components/StatusBadge';

// Keep form values consistent with the invoice returned by the API.
const mapInvoiceToForm = (data) => ({
  vendorName: data.vendorName || '',
  vendorAddress: data.vendorAddress || '',
  vendorTaxId: data.vendorTaxId || '',
  invoiceNumber: data.invoiceNumber || '',
  invoiceDate: data.invoiceDate || '',
  dueDate: data.dueDate || '',
  purchaseOrderNumber: data.purchaseOrderNumber || '',
  subtotal: data.subtotal ?? '',
  taxAmount: data.taxAmount ?? '',
  invoiceTotal: data.invoiceTotal ?? '',
  amountDue: data.amountDue ?? '',
  currency: data.currency || '',
});

export default function InvoiceDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState(null);
  const [form, setForm] = useState({});
  const [editedFields, setEditedFields] = useState(new Set());

  const [clerkName, setClerkName] = useState('Accounts Clerk');
  const [comments, setComments] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [feedback, setFeedback] = useState({
    type: '',
    text: ''
  });

  // Load invoice details whenever the ID changes.
  useEffect(() => {
    let cancelled = false;

    const loadInvoice = async () => {
      setLoading(true);
      setInvoice(null);
      setEditedFields(new Set());
      setFeedback({ type: '', text: '' });

      try {
        const data = await invoiceApi.getInvoiceById(id);

        if (cancelled) return;

        setInvoice(data);
        setForm(mapInvoiceToForm(data));
      } catch (err) {
        if (cancelled) return;

        setFeedback({
          type: 'error',
          text:
            err.response?.data?.message ||
            'Could not load invoice.'
        });
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadInvoice();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Handle changes to invoice fields.
  const handleChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value
    }));

    setEditedFields((prev) => {
      const updated = new Set(prev);
      updated.add(field);
      return updated;
    });
  };

  // Validate clerk information.
  const validateClerk = () => {
    if (!clerkName.trim()) {
      setFeedback({
        type: 'error',
        text: 'Please enter the clerk name.'
      });

      return false;
    }

    return true;
  };

  // Save manually corrected invoice information.
  const handleSaveEdits = async () => {
    if (!validateClerk()) return;

    try {
      setSaving(true);
      setFeedback({ type: '', text: '' });

      const payload = {
        ...form,

        subtotal:
          form.subtotal === '' ? null : Number(form.subtotal),

        taxAmount:
          form.taxAmount === '' ? null : Number(form.taxAmount),

        invoiceTotal:
          form.invoiceTotal === '' ? null : Number(form.invoiceTotal),

        amountDue:
          form.amountDue === '' ? null : Number(form.amountDue),

        invoiceDate: form.invoiceDate || null,
        dueDate: form.dueDate || null
      };

      const updated = await invoiceApi.updateInvoice(
        id,
        payload,
        clerkName.trim(),
        comments.trim() || 'Manual correction'
      );

      setInvoice(updated);
      setForm(mapInvoiceToForm(updated));

      // Clear manually edited indicators after successful save.
      setEditedFields(new Set());

      setFeedback({
        type: 'success',
        text: 'Changes saved and re-validated.'
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err.response?.data?.message ||
          'Failed to save edits.'
      });
    } finally {
      setSaving(false);
    }
  };

  // Approve invoice after saving all manual corrections.
  const handleApprove = async () => {
    if (!validateClerk()) return;

    if (editedFields.size > 0) {
      setFeedback({
        type: 'error',
        text: 'Please save your manual corrections before approving.'
      });

      return;
    }

    try {
      setSaving(true);
      setFeedback({ type: '', text: '' });

      const updated = await invoiceApi.approveInvoice(
        id,
        clerkName.trim(),
        comments.trim()
      );

      setInvoice(updated);
      setForm(mapInvoiceToForm(updated));

      setFeedback({
        type: 'success',
        text: 'Invoice approved successfully.'
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err.response?.data?.message ||
          'Approval blocked.'
      });
    } finally {
      setSaving(false);
    }
  };

  // Reject invoice with a mandatory reason.
  const handleReject = async () => {
    if (!validateClerk()) return;

    if (!comments.trim()) {
      setFeedback({
        type: 'error',
        text: 'Please enter a rejection reason in the comments box.'
      });

      return;
    }

    try {
      setSaving(true);
      setFeedback({ type: '', text: '' });

      const updated = await invoiceApi.rejectInvoice(
        id,
        clerkName.trim(),
        comments.trim()
      );

      setInvoice(updated);

      setFeedback({
        type: 'success',
        text: 'Invoice rejected successfully.'
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err.response?.data?.message ||
          'Rejection failed.'
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-sm text-slate-500">
        Loading invoice details...
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="p-6 space-y-3">
        <p className="text-sm text-red-600">
          {feedback.text || 'Invoice not found.'}
        </p>

        <button
          onClick={() => navigate(-1)}
          className="text-sm text-blue-700 underline"
        >
          Go back
        </button>
      </div>
    );
  }

  const isPdf = invoice.originalFileName
    ?.toLowerCase()
    .endsWith('.pdf');

  const docUrl = invoiceApi.getDocumentUrl(invoice.id);

  const isApproved = invoice.status === 'APPROVED';

  const hasUnsavedChanges = editedFields.size > 0;

  // Reusable invoice input field.
  const renderInput = (label, field, type = 'text') => (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-xs font-medium text-slate-600">
          {label}
        </label>

        <span
          className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
            editedFields.has(field)
              ? 'bg-blue-100 text-blue-800'
              : 'bg-slate-100 text-slate-500'
          }`}
        >
          {editedFields.has(field)
            ? 'Manually Edited'
            : 'AI Extracted'}
        </span>
      </div>

      <input
        type={type}
        step={type === 'number' ? 'any' : undefined}
        disabled={isApproved || saving}
        value={form[field] ?? ''}
        onChange={(e) => handleChange(field, e.target.value)}
        className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm disabled:bg-slate-100"
      />
    </div>
  );

  return (
    <div className="space-y-5">

      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">

          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-[#0f2544]">
                Invoice {invoice.invoiceNumber || `#${invoice.id}`}
              </h2>

              <StatusBadge status={invoice.status} />
            </div>

            <p className="text-xs text-slate-500">
              {invoice.originalFileName}
            </p>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback.text && (
        <div
          className={`px-4 py-3 rounded-lg text-sm border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Validation / Duplicate Alert */}
      {invoice.validationSummary && (
        <div
          className={`px-4 py-3 rounded-xl border flex items-start gap-3 text-sm ${
            invoice.status === 'DUPLICATE_FLAGGED'
              ? 'bg-red-50 border-red-200 text-red-800'
              : invoice.status === 'NEEDS_REVIEW' ||
                invoice.status === 'FAILED'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {invoice.status === 'DUPLICATE_FLAGGED' ? (
            <CopyX className="w-5 h-5 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          )}

          <div>
            <div className="font-semibold">
              Validation Summary
            </div>

            <div>{invoice.validationSummary}</div>

            {invoice.duplicateOfInvoiceId && (
              <button
                onClick={() =>
                  navigate(`/invoices/${invoice.duplicateOfInvoiceId}`)
                }
                className="mt-1 text-xs font-semibold underline cursor-pointer"
              >
                View Matching Invoice #{invoice.duplicateOfInvoiceId}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Original Document + Extracted Data */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* Original Document Preview */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col min-h-[650px]">

          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
            Original Uploaded Document
          </div>

          <div className="flex-1 bg-slate-100 flex items-center justify-center p-2">

            {isPdf ? (
              <iframe
                src={docUrl}
                title="Invoice Preview"
                className="w-full h-full min-h-[600px] border-0 bg-white"
              />
            ) : (
              <img
                src={docUrl}
                alt="Invoice Preview"
                className="max-w-full max-h-[620px] object-contain"
              />
            )}

          </div>
        </div>

        {/* Extracted Data + Actions */}
        <div className="space-y-5">

          {/* Vendor & Invoice Information */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">

            <h3 className="text-sm font-semibold text-[#0f2544] border-b border-slate-100 pb-2">
              Vendor & Invoice Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

              {renderInput('Vendor Name', 'vendorName')}

              {renderInput('Vendor Tax ID', 'vendorTaxId')}

              <div className="sm:col-span-2">
                {renderInput('Vendor Address', 'vendorAddress')}
              </div>

              {renderInput('Invoice Number', 'invoiceNumber')}

              {renderInput('Purchase Order #', 'purchaseOrderNumber')}

              {renderInput('Invoice Date', 'invoiceDate', 'date')}

              {renderInput('Due Date', 'dueDate', 'date')}

            </div>

            <h3 className="text-sm font-semibold text-[#0f2544] border-b border-slate-100 pb-2 pt-2">
              Financial Information
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">

              {renderInput('Subtotal', 'subtotal', 'number')}

              {renderInput('Tax Amount', 'taxAmount', 'number')}

              {renderInput('Invoice Total', 'invoiceTotal', 'number')}

              {renderInput('Amount Due', 'amountDue', 'number')}

              {renderInput('Currency', 'currency')}

            </div>
          </div>

          {/* Line Items */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">

            <div className="px-5 py-3 border-b border-slate-200 text-sm font-semibold text-[#0f2544]">
              Line Items ({invoice.items?.length || 0})
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">

                <thead className="bg-slate-50 text-slate-600 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2">Product Code</th>
                    <th className="px-3 py-2">Description</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Unit Price</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {(!invoice.items || invoice.items.length === 0) ? (
                    <tr>
                      <td
                        colSpan="5"
                        className="px-3 py-4 text-center text-slate-400"
                      >
                        No line items extracted.
                      </td>
                    </tr>
                  ) : (
                    invoice.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2">
                          {item.productCode || '—'}
                        </td>

                        <td className="px-3 py-2">
                          {item.description || '—'}
                        </td>

                        <td className="px-3 py-2 text-right">
                          {item.quantity ?? '—'}
                        </td>

                        <td className="px-3 py-2 text-right">
                          {item.unitPrice ?? '—'}
                        </td>

                        <td className="px-3 py-2 text-right font-medium">
                          {item.amount ?? '—'}
                        </td>
                      </tr>
                    ))
                  )}

                </tbody>
              </table>
            </div>
          </div>

          {/* Human Review & Approval */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">

            <h3 className="text-sm font-semibold text-[#0f2544]">
              Human Review & Approval
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">
                  Clerk Name
                </label>

                <input
                  type="text"
                  value={clerkName}
                  disabled={saving || isApproved}
                  onChange={(e) => setClerkName(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">
                  Review Comments (Required for Rejection)
                </label>

                <input
                  type="text"
                  placeholder="e.g., Verified against PO-CC-2026-441"
                  value={comments}
                  disabled={saving || isApproved}
                  onChange={(e) => setComments(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm disabled:bg-slate-100"
                />
              </div>

            </div>

            {hasUnsavedChanges && (
              <p className="text-xs text-amber-700">
                You have unsaved corrections. Save them before approving.
              </p>
            )}

            <div className="flex flex-wrap gap-3 pt-2">

              <button
                disabled={saving || isApproved || !hasUnsavedChanges}
                onClick={handleSaveEdits}
                className="inline-flex items-center gap-1.5 bg-[#0f2544] hover:bg-[#1a3a66] disabled:bg-slate-300 text-white text-sm font-medium px-4 py-2 rounded-lg cursor-pointer"
              >
                <Save className="w-4 h-4" />

                {saving ? 'Saving...' : 'Save Edits'}
              </button>

              <button
                disabled={
                  saving ||
                  isApproved ||
                  hasUnsavedChanges ||
                  invoice.status === 'DUPLICATE_FLAGGED'
                }
                onClick={handleApprove}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-sm font-medium px-4 py-2 rounded-lg cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Approve
              </button>

              <button
                disabled={saving || isApproved}
                onClick={handleReject}
                className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white text-sm font-medium px-4 py-2 rounded-lg cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                Reject
              </button>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
