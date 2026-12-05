
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  RotateCcw,
  Eye,
  Trash2,
  AlertTriangle
} from 'lucide-react';

import { invoiceApi } from '../api/invoiceApi';
import StatusBadge from '../components/StatusBadge';

const STATUS_TABS = [
  '',
  'NEEDS_REVIEW',
  'DUPLICATE_FLAGGED',
  'EXTRACTED',
  'APPROVED',
  'REJECTED',
  'FAILED',
];

const EMPTY_FILTERS = {
  status: '',
  vendorName: '',
  invoiceNumber: '',
  fromDate: '',
  toDate: '',
  minTotal: '',
  maxTotal: '',
};

export default function ReviewPage() {
  const navigate = useNavigate();

  const [invoices, setInvoices] = useState([]);

  const [pageInfo, setPageInfo] = useState({
    number: 0,
    totalPages: 0,
    totalElements: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState(EMPTY_FILTERS);

  // Prevent older API requests from overwriting newer results.
  const requestId = useRef(0);

  // Fetch invoices using the supplied filters and page number.
  const fetchInvoices = useCallback(async (
    activeFilters = EMPTY_FILTERS,
    page = 0
  ) => {
    const currentRequest = ++requestId.current;

    try {
      setLoading(true);
      setError('');

      const params = {
        page,
        size: 15
      };

      Object.entries(activeFilters).forEach(([key, value]) => {
        if (value !== '' && value !== null && value !== undefined) {
          params[key] = value;
        }
      });

      const data = await invoiceApi.getInvoices(params);

      // Ignore results from older requests.
      if (currentRequest !== requestId.current) return;

      setInvoices(data.content || []);

      setPageInfo({
        number: data.number ?? 0,
        totalPages: data.totalPages ?? 0,
        totalElements: data.totalElements ?? 0
      });

    } catch (err) {
      if (currentRequest !== requestId.current) return;

      setError(
        err.response?.data?.message ||
        'Failed to load invoices.'
      );

      setInvoices([]);

      setPageInfo({
        number: 0,
        totalPages: 0,
        totalElements: 0
      });

    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, []);

  // Initial invoice loading.
  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (active) {
        fetchInvoices(EMPTY_FILTERS, 0);
      }
    });

    return () => {
      active = false;
      // Invalidate pending requests when the page unmounts.
      requestId.current++;
    };
  }, [fetchInvoices]);

  // Handle individual filter changes.
  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  // Status tabs fetch immediately.
  const handleStatusChange = (status) => {
    const updatedFilters = {
      ...filters,
      status
    };

    setFilters(updatedFilters);
    fetchInvoices(updatedFilters, 0);
  };

  // Validate filters before submitting.
  const validateFilters = () => {
    if (
      filters.fromDate &&
      filters.toDate &&
      filters.fromDate > filters.toDate
    ) {
      setError('From date cannot be later than To date.');
      return false;
    }

    if (
      filters.minTotal !== '' &&
      filters.maxTotal !== '' &&
      Number(filters.minTotal) > Number(filters.maxTotal)
    ) {
      setError('Minimum total cannot be greater than maximum total.');
      return false;
    }

    if (
      (filters.minTotal !== '' && Number(filters.minTotal) < 0) ||
      (filters.maxTotal !== '' && Number(filters.maxTotal) < 0)
    ) {
      setError('Invoice amounts cannot be negative.');
      return false;
    }

    return true;
  };

  // Apply filters.
  const handleApplyFilters = () => {
    if (!validateFilters()) return;

    fetchInvoices(filters, 0);
  };

  // Reset filters.
  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    fetchInvoices(EMPTY_FILTERS, 0);
  };

  // Delete an invoice.
  const handleDelete = async (e, inv) => {
    e.stopPropagation();

    if (inv.status === 'APPROVED') {
      setError('Approved invoices cannot be deleted.');
      return;
    }

    const confirmed = window.confirm(
      `Delete unapproved invoice ${
        inv.invoiceNumber || `#${inv.id}`
      }?`
    );

    if (!confirmed) return;

    try {
      setError('');

      await invoiceApi.deleteInvoice(inv.id);

      // If the deleted invoice was the only record on this page,
      // navigate to the previous page.
      const nextPage =
        invoices.length === 1 && pageInfo.number > 0
          ? pageInfo.number - 1
          : pageInfo.number;

      await fetchInvoices(filters, nextPage);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not delete invoice. Check whether related records prevent deletion.'
      );
    }
  };

  // Navigate to invoice details.
  const handleReview = (e, invoiceId) => {
    e.stopPropagation();
    navigate(`/invoices/${invoiceId}`);
  };

  // Navigate between pages.
  const handlePageChange = (page) => {
    if (page < 0 || page >= pageInfo.totalPages) return;

    fetchInvoices(filters, page);
  };

  return (
    <div className="space-y-5">

      {/* Page Heading */}
      <div>
        <h2 className="text-xl font-bold text-[#0f2544]">
          Invoice Review Queue
        </h2>

        <p className="text-sm text-slate-500">
          Filter invoices by status, vendor, date range, or amount
          and open any record for human verification.
        </p>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((status) => (
          <button
            key={status || 'ALL'}
            onClick={() => handleStatusChange(status)}
            disabled={loading}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors disabled:opacity-50 ${
              filters.status === status
                ? 'bg-[#0f2544] text-white border-[#0f2544]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {status
              ? status.replace(/_/g, ' ')
              : 'ALL INVOICES'}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">

          <input
            type="text"
            placeholder="Vendor name..."
            value={filters.vendorName}
            onChange={(e) =>
              handleFilterChange('vendorName', e.target.value)
            }
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
          />

          <input
            type="text"
            placeholder="Invoice #..."
            value={filters.invoiceNumber}
            onChange={(e) =>
              handleFilterChange('invoiceNumber', e.target.value)
            }
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
          />

          <input
            type="date"
            value={filters.fromDate}
            onChange={(e) =>
              handleFilterChange('fromDate', e.target.value)
            }
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
            title="From Date"
          />

          <input
            type="date"
            value={filters.toDate}
            onChange={(e) =>
              handleFilterChange('toDate', e.target.value)
            }
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
            title="To Date"
          />

          <input
            type="number"
            min="0"
            step="any"
            placeholder="Min total"
            value={filters.minTotal}
            onChange={(e) =>
              handleFilterChange('minTotal', e.target.value)
            }
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
          />

          <input
            type="number"
            min="0"
            step="any"
            placeholder="Max total"
            value={filters.maxTotal}
            onChange={(e) =>
              handleFilterChange('maxTotal', e.target.value)
            }
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
          />

        </div>

        <div className="flex flex-wrap items-center gap-2 mt-3">

          <button
            onClick={handleApplyFilters}
            disabled={loading}
            className="inline-flex items-center gap-1.5 bg-[#0f2544] hover:bg-[#1a3a66] disabled:opacity-50 text-white text-xs font-medium px-3.5 py-2 rounded-lg cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            Apply Filters
          </button>

          <button
            onClick={handleReset}
            disabled={loading}
            className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 text-xs font-medium px-3.5 py-2 rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>

          <span className="ml-auto text-xs text-slate-500">
            Showing {invoices.length} of {pageInfo.totalElements} invoices
          </span>

        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Invoices Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">

            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Validation Notes</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {loading ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    Loading invoices...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    No invoices match your filters.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr
                    key={inv.id}
                    onClick={() => navigate(`/invoices/${inv.id}`)}
                    className="hover:bg-slate-50 cursor-pointer"
                  >

                    <td className="px-4 py-3 font-medium text-[#0f2544]">
                      {inv.invoiceNumber || `#${inv.id}`}
                    </td>

                    <td className="px-4 py-3">
                      {inv.vendorName || 'Unknown Vendor'}
                    </td>

                    <td className="px-4 py-3 text-slate-500">
                      {inv.invoiceDate || '—'}
                    </td>

                    <td className="px-4 py-3 text-right font-medium">
                      {inv.invoiceTotal != null
                        ? `${inv.currency || ''} ${inv.invoiceTotal}`
                        : '—'}
                    </td>

                    <td className="px-4 py-3">
                      <StatusBadge status={inv.status} />
                    </td>

                    <td
                      className="px-4 py-3 text-xs text-slate-600 max-w-xs truncate"
                      title={inv.validationSummary || ''}
                    >
                      {inv.status === 'NEEDS_REVIEW' ||
                      inv.status === 'DUPLICATE_FLAGGED' ? (
                        <span className="inline-flex items-center gap-1 text-amber-800">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          {inv.validationSummary || 'Review required'}
                        </span>
                      ) : (
                        inv.validationSummary || '—'
                      )}
                    </td>

                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">

                      <button
                        onClick={(e) => handleReview(e, inv.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Review
                      </button>

                      {inv.status !== 'APPROVED' && (
                        <button
                          onClick={(e) => handleDelete(e, inv)}
                          disabled={loading}
                          title="Delete invoice"
                          className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                    </td>
                  </tr>
                ))
              )}

            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pageInfo.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs">

            <span className="text-slate-500">
              Page {pageInfo.number + 1} of {pageInfo.totalPages}
            </span>

            <div className="flex items-center gap-2">

              <button
                disabled={loading || pageInfo.number === 0}
                onClick={() =>
                  handlePageChange(pageInfo.number - 1)
                }
                className="px-3 py-1 rounded border border-slate-300 disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>

              <button
                disabled={
                  loading ||
                  pageInfo.number + 1 >= pageInfo.totalPages
                }
                onClick={() =>
                  handlePageChange(pageInfo.number + 1)
                }
                className="px-3 py-1 rounded border border-slate-300 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
