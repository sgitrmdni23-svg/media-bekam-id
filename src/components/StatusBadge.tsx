import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  Clock,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import type { QueueStatus } from '../types/clinic';

export function StatusBadge({ status }: { status: QueueStatus }) {
  switch (status) {
    case 'Menunggu':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#EDF5F1] text-[#0E4D3A] border border-[#CDE0D5] whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          Menunggu
        </span>
      );
    case 'Dipanggil':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#FDF6E7] text-[#946B17] border border-[#EED9A7] whitespace-nowrap shrink-0">
          <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
          Dipanggil
        </span>
      );
    case 'Sedang Dilayani':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#E8F1F8] text-[#174E7A] border border-[#C6DCEF] whitespace-nowrap shrink-0">
          <Stethoscope className="w-3.5 h-3.5" aria-hidden="true" />
          Sedang Dilayani
        </span>
      );
    case 'Selesai':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#E7F5EC] text-[#146C3B] border border-[#BFE3CC] whitespace-nowrap shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          Selesai
        </span>
      );
    case 'Batal':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#FCEEEE] text-[#A22828] border border-[#F2CACA] whitespace-nowrap shrink-0">
          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
          Batal
        </span>
      );
    case 'Tidak Hadir':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#F3F4F6] text-[#4B5563] border border-[#D1D5DB] whitespace-nowrap shrink-0">
          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
          Tidak Hadir
        </span>
      );
  }
}
