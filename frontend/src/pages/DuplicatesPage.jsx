
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CopyX, ExternalLink, CheckCircle2, XCircle } from 'lucide-react';
import { invoiceApi } from '../api/invoiceApi';
import StatusBadge from '../components/StatusBadge';

export default function DuplicatesPage() {
  const navigate = useNavigate();

  const [duplicates, setDuplicates] = useState([]);
  const [reasons, setReasons] = useState({});
  const [clerkName, setClerkName] = useState('Accounts Clerk');
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadDuplicates = useCallback(async () => {
    try {
      setLoading(true);

      const data = await invoiceApi.getDuplicates();

      setDuplicates(Array.isArray(data) ? data : []);
      return true;
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to load duplicate alerts.'
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDuplicates();
  }, [loadDuplicates]);

  const validateClerkName = () => {
    if (!clerkName.trim()) {
      setFeedback({
        type: 'error',
        text: 'Please enter the clerk name before performing this action.'
      });
      return false;
    }

    return true;
  };

  const handleConfirmDuplicate = async (id) => {
    if (!validateClerkName()) return;

    try {
      setProcessingId(id);
      setFeedback({ type: '', text: '' });

      await invoiceApi.confirmDuplicate(
        id,
        clerkName.trim(),
        reasons[id]?.trim() || 'Confirmed duplicate invoice.'
      );

      const refreshed = await loadDuplicates();

      if (refreshed) {
        setFeedback({
          type: 'success',
          text: `Invoice #${id} confirmed as duplicate and rejected.`
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to confirm duplicate.'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleDismiss = async (id) => {
    if (!validateClerkName()) return;

    const reason = (reasons[id] || '').trim();

    if (!reason) {
      setFeedback({
        type: 'error',
        text: 'Please enter a reason before dismissing a duplicate alert.'
      });
      return;
    }

    try {
      setProcessingId(id);
      setFeedback({ type: '', text: '' });

      await invoiceApi.dismissDuplicate(id, clerkName.trim(), reason);

      const refreshed = await loadDuplicates();

      if (refreshed) {
        setFeedback({
          type: 'success',
          text: `Duplicate alert dismissed for Invoice #${id}.`
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to dismiss duplicate alert.'
      });
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0f2544]">
            Potential Duplicate Invoices
          </h2>
          <p className="text-sm text-slate-500">
            Duplicate-flagged invoices are blocked from approval until a clerk
            confirms or dismisses the alert.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-600">
            Clerk Name:
          </label>
          <input
            type="text"
            value={clerkName}
            onChange={(e) => setClerkName(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
          />
        </div>
      </div>

      {feedback.text && (
        <div
          role="alert"
          className={`px-4 py-3 rounded-lg text-sm border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {loading ? (
        <div className="p-6 text-sm text-slate-500">
          Checking for duplicate alerts...
        </div>
      ) : duplicates.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
          <div className="text-sm font-semibold text-slate-800">
            No Duplicate Alerts Pending
          </div>
          <p className="text-xs text-slate-500 mt-1">
            All flagged duplicates have been resolved.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {duplicates.map((inv) => {
            const isProcessing = processingId === inv.id;

            return (
              <div
                key={inv.id}
                className="bg-white border border-red-200 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <CopyX className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#0f2544]">
                          Invoice {inv.invoiceNumber || `#${inv.id}`}
                        </span>
                        <StatusBadge status={inv.status} />
                      </div>

                      <div className="text-xs text-slate-600 mt-1">
                        Vendor: <strong>{inv.vendorName || 'Unknown'}</strong>
                        {' • '}Date: {inv.invoiceDate || '—'}
                        {' • '}Total:{' '}
                        <strong>
                          {inv.invoiceTotal != null
                            ? `${inv.currency || ''} ${inv.invoiceTotal}`
                            : '—'}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/invoices/${inv.id}`)}
                      className="inline-flex items-center gap-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-lg"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      View Flagged (#{inv.id})
                    </button>

                    {inv.duplicateOfInvoiceId && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/invoices/${inv.duplicateOfInvoiceId}`)
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium bg-blue-50 hover:bg-blue-100 text-blue-800 px-3 py-1.5 rounded-lg"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        View Original (#{inv.duplicateOfInvoiceId})
                      </button>
                    )}
                  </div>
                </div>

                <div className="bg-red-50 border border-red-100 rounded-lg px-3 py-2 text-xs text-red-800">
                  <strong>Detection Reason:</strong>{' '}
                  {inv.validationSummary || 'Potential duplicate detected.'}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <input
                    type="text"
                    placeholder="Enter reason (required to dismiss false positive)..."
                    value={reasons[inv.id] || ''}
                    disabled={isProcessing}
                    onChange={(e) =>
                      setReasons((prev) => ({
                        ...prev,
                        [inv.id]: e.target.value
                      }))
                    }
                    className="flex-1 min-w-[240px] border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                  />

                  <button
                    type="button"
                    disabled={processingId !== null}
                    onClick={() => handleConfirmDuplicate(inv.id)}
                    className="inline-flex items-center gap-1.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium px-3.5 py-2 rounded-lg"
                  >
                    <XCircle className="w-4 h-4" />
                    {isProcessing ? 'Processing...' : 'Confirm Duplicate (Reject)'}
                  </button>

                  <button
                    type="button"
                    disabled={processingId !== null}
                    onClick={() => handleDismiss(inv.id)}
                    className="inline-flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium px-3.5 py-2 rounded-lg"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {isProcessing ? 'Processing...' : 'Dismiss False Positive'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
