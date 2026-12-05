import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { invoiceApi } from '../api/invoiceApi';
import StatusBadge from '../components/StatusBadge';

export default function HistoryPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadHistory = async () => {
      try {
        setLoading(true);
        const page = await invoiceApi.getInvoices({ page: 0, size: 100 });
        const invoices = page.content || [];

        const auditRows = [];
        invoices.forEach((inv) => {
          const histories = inv.approvalHistories || [];
          if (histories.length === 0) {
            auditRows.push({
              key: `inv-${inv.id}`,
              invoiceId: inv.id,
              uploadedDate: inv.createdAt,
              vendorName: inv.vendorName,
              invoiceNumber: inv.invoiceNumber,
              status: inv.status,
              action: 'UPLOADED',
              performedBy: 'SYSTEM',
              actionDate: inv.createdAt,
              comments: inv.validationSummary || '—',
            });
          } else {
            histories.forEach((h) => {
              auditRows.push({
                key: `hist-${h.id}`,
                invoiceId: inv.id,
                uploadedDate: inv.createdAt,
                vendorName: inv.vendorName,
                invoiceNumber: inv.invoiceNumber,
                status: h.newStatus || inv.status,
                action: h.action,
                performedBy: h.performedBy,
                actionDate: h.createdAt,
                comments: h.comments || '—',
              });
            });
          }
        });

        auditRows.sort((a, b) => new Date(b.actionDate) - new Date(a.actionDate));
        setRows(auditRows);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load audit history.');
      } finally {
        setLoading(false);
      }
    };
    loadHistory();
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#0f2544]">Invoice Audit History</h2>
        <p className="text-sm text-slate-500">
          Complete chronological trail of uploads, edits, approvals, rejections, and duplicate resolutions.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Action Date</th>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Clerk / Actor</th>
                <th className="px-4 py-3">Result Status</th>
                <th className="px-4 py-3">Review Comments</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-400">Loading audit trail...</td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-400">No history recorded yet.</td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.key}
                    onClick={() => navigate(`/invoices/${row.invoiceId}`)}
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {row.actionDate ? new Date(row.actionDate).toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#0f2544]">
                      {row.invoiceNumber || `#${row.invoiceId}`}
                    </td>
                    <td className="px-4 py-3">{row.vendorName || 'Unknown'}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">{row.action}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{row.performedBy}</td>
                    <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-sm truncate" title={row.comments}>
                      {row.comments}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}