import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  Wrench,
  XCircle,
} from 'lucide-react';

type AnyStatus =
  | 'Available'
  | 'Occupied'
  | 'Reserved'
  | 'Maintenance'
  | 'Pending'
  | 'Approved'
  | 'Active'
  | 'Rejected'
  | 'Completed'
  | 'Cancelled'
  | 'Paid'
  | 'Failed'
  | 'Inactive'
  | 'In Progress'
  | 'Overdue';

export function StatusBadge({ status }: { status: AnyStatus }) {
  const config: Record<
    AnyStatus,
    { bg: string; text: string; border: string; icon: React.ReactNode }
  > = {
    Available: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/60',
      text: 'text-emerald-700 dark:text-emerald-300',
      border: 'border-emerald-200 dark:border-emerald-800/80',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
    Active: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/60',
      text: 'text-emerald-700 dark:text-emerald-300',
      border: 'border-emerald-200 dark:border-emerald-800/80',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
    Paid: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/60',
      text: 'text-emerald-700 dark:text-emerald-300',
      border: 'border-emerald-200 dark:border-emerald-800/80',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
    Completed: {
      bg: 'bg-blue-50 dark:bg-blue-950/60',
      text: 'text-blue-700 dark:text-blue-300',
      border: 'border-blue-200 dark:border-blue-800/80',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
    Approved: {
      bg: 'bg-blue-50 dark:bg-blue-950/60',
      text: 'text-blue-700 dark:text-blue-300',
      border: 'border-blue-200 dark:border-blue-800/80',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
    Occupied: {
      bg: 'bg-red-50 dark:bg-red-950/60',
      text: 'text-red-700 dark:text-red-300',
      border: 'border-red-200 dark:border-red-800/80',
      icon: <Lock className="w-3.5 h-3.5 shrink-0" />,
    },
    Rejected: {
      bg: 'bg-red-50 dark:bg-red-950/60',
      text: 'text-red-700 dark:text-red-300',
      border: 'border-red-200 dark:border-red-800/80',
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    Failed: {
      bg: 'bg-red-50 dark:bg-red-950/60',
      text: 'text-red-700 dark:text-red-300',
      border: 'border-red-200 dark:border-red-800/80',
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    Overdue: {
      bg: 'bg-red-50 dark:bg-red-950/60',
      text: 'text-red-700 dark:text-red-300',
      border: 'border-red-200 dark:border-red-800/80',
      icon: <AlertTriangle className="w-3.5 h-3.5 shrink-0" />,
    },
    Reserved: {
      bg: 'bg-amber-50 dark:bg-amber-950/60',
      text: 'text-amber-700 dark:text-amber-300',
      border: 'border-amber-200 dark:border-amber-800/80',
      icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
    },
    Pending: {
      bg: 'bg-amber-50 dark:bg-amber-950/60',
      text: 'text-amber-700 dark:text-amber-300',
      border: 'border-amber-200 dark:border-amber-800/80',
      icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
    },
    'In Progress': {
      bg: 'bg-amber-50 dark:bg-amber-950/60',
      text: 'text-amber-700 dark:text-amber-300',
      border: 'border-amber-200 dark:border-amber-800/80',
      icon: <Wrench className="w-3.5 h-3.5 shrink-0" />,
    },
    Maintenance: {
      bg: 'bg-slate-100 dark:bg-slate-800',
      text: 'text-slate-600 dark:text-slate-300',
      border: 'border-slate-300 dark:border-slate-700',
      icon: <Wrench className="w-3.5 h-3.5 shrink-0" />,
    },
    Cancelled: {
      bg: 'bg-slate-100 dark:bg-slate-800',
      text: 'text-slate-600 dark:text-slate-300',
      border: 'border-slate-300 dark:border-slate-700',
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
    },
    Inactive: {
      bg: 'bg-slate-100 dark:bg-slate-800',
      text: 'text-slate-600 dark:text-slate-300',
      border: 'border-slate-300 dark:border-slate-700',
      icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
    },
  };

  const c = config[status] || config.Maintenance;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${c.bg} ${c.text} ${c.border}`}
    >
      {c.icon}
      <span>{status}</span>
    </span>
  );
}
