const STATUS_STYLES = {
  APPROVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  EXTRACTED: 'bg-blue-100 text-blue-800 border-blue-200',
  NEEDS_REVIEW: 'bg-amber-100 text-amber-800 border-amber-200',
  DUPLICATE_FLAGGED: 'bg-red-100 text-red-800 border-red-200',
  REJECTED: 'bg-rose-100 text-rose-800 border-rose-200',
  FAILED: 'bg-red-100 text-red-900 border-red-300',
  PROCESSING: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  const label = status ? status.replace(/_/g, ' ') : 'UNKNOWN';

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}>
      {label}
    </span>
  );
}