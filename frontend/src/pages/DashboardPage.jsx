import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  CopyX,
  AlertTriangle,
  Upload,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { invoiceApi } from '../api/invoiceApi';
import StatusBadge from '../components/StatusBadge';

const PIE_COLORS = {
  APPROVED: '#10b981',
  EXTRACTED: '#3b82f6',
  NEEDS_REVIEW: '#f59e0b',
  DUPLICATE_FLAGGED: '#ef4444',
  REJECTED: '#f43f5e',
  FAILED: '#991b1b',
  PROCESSING: '#64748b',
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [distribution, setDistribution] = useState([]);
  const [recentInvoices, setRecentInvoices] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        const [sumData, distData, recentData, actData] = await Promise.all([
          invoiceApi.getSummary(),
          invoiceApi.getStatusDistribution(),
          invoiceApi.getRecentInvoices(),
          invoiceApi.getRecentActivity(),
        ]);
        setSummary(sumData);
        setDistribution(
          Object.entries(distData).map(([name, value]) => ({
            name: name.replace(/_/g, ' '),
            rawKey: name,
            value,
          }))
        );
        setRecentInvoices(recentData);
        setActivity(actData);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard data from backend.');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  if (loading) {
    return <div className="text-sm text-slate-500 p-6">Loading dashboard metrics...</div>;
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 text-sm">
        {error}
      </div>
    );
  }

  const cards = [
    { label: 'Total Processed', value: summary?.totalInvoices ?? 0, icon: FileText, color: 'text-[#0f2544]' },
    { label: 'Awaiting Review', value: summary?.awaitingReview ?? 0, icon: Clock, color: 'text-blue-700' },
    { label: 'Approved', value: summary?.approvedInvoices ?? 0, icon: CheckCircle2, color: 'text-emerald-700' },
    { label: 'Rejected', value: summary?.rejectedInvoices ?? 0, icon: XCircle, color: 'text-rose-700' },
    { label: 'Potential Duplicates', value: summary?.potentialDuplicates ?? 0, icon: CopyX, color: 'text-red-700' },
    { label: 'Requiring Attention', value: summary?.requiringAttention ?? 0, icon: AlertTriangle, color: 'text-amber-700' },
  ];

  const nonZeroPie = distribution.filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0f2544]">Accounts Payable Dashboard</h2>
          <p className="text-sm text-slate-500">Live invoice extraction, validation, and approval metrics</p>
        </div>
        <button
          onClick={() => navigate('/upload')}
          className="inline-flex items-center gap-2 bg-[#0f2544] hover:bg-[#1a3a66] text-white text-sm font-medium px-4 py-2 rounded-lg cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          Quick Upload
        </button>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{label}</span>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <div className={`text-2xl font-bold mt-2 ${color}`}>{value}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#0f2544] mb-4">Invoice Processing Overview</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distribution}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={50} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#0f2544" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#0f2544] mb-4">Invoice Status Distribution</h3>
          <div className="h-64">
            {nonZeroPie.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No invoices uploaded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={nonZeroPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {nonZeroPie.map((entry) => (
                      <Cell key={entry.rawKey} fill={PIE_COLORS[entry.rawKey] || '#64748b'} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Recent Invoices & Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0f2544]">Recent Invoices</h3>
            <button onClick={() => navigate('/review')} className="text-xs font-medium text-blue-700 hover:underline cursor-pointer">
              View all
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Vendor</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentInvoices.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-4 py-8 text-center text-slate-400">
                      No invoices found. Upload your first invoice to begin.
                    </td>
                  </tr>
                ) : (
                  recentInvoices.map((inv) => (
                    <tr
                      key={inv.id}
                      onClick={() => navigate(`/invoices/${inv.id}`)}
                      className="hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="px-4 py-3 font-medium text-[#0f2544]">{inv.invoiceNumber || `#${inv.id}`}</td>
                      <td className="px-4 py-3">{inv.vendorName || 'Unknown Vendor'}</td>
                      <td className="px-4 py-3 text-slate-500">{inv.invoiceDate || '—'}</td>
                      <td className="px-4 py-3 text-right font-medium">
                        {inv.invoiceTotal != null ? `${inv.currency || ''} ${inv.invoiceTotal}` : '—'}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#0f2544] mb-4">Recent Activity</h3>
          {activity.length === 0 ? (
            <p className="text-sm text-slate-400">No activity recorded yet.</p>
          ) : (
            <ul className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {activity.slice(0, 10).map((item) => (
                <li key={item.id} className="text-xs border-l-2 border-[#0f2544] pl-3 py-0.5">
                  <div className="font-semibold text-slate-800">
                    {item.action} <span className="font-normal text-slate-500">by {item.performedBy}</span>
                  </div>
                  <div className="text-slate-600 mt-0.5">{item.comments}</div>
                  <div className="text-slate-400 mt-0.5">
                    {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}