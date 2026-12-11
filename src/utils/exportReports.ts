import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { RegistrationRecord, ServiceReport } from '../types/clinic';
import { formatRupiah } from './queueLogic';

export function exportRegistrationsToCSV(
  registrations: RegistrationRecord[],
  filenamePrefix: string = 'laporan-pelayanan-media-bekam'
): void {
  const headers = [
    'Nomor Antrean',
    'Tanggal Kunjungan',
    'Jam Jadwal',
    'Nama Pasien',
    'Layanan',
    'Kode Layanan',
    'Petugas',
    'Biaya (IDR)',
    'Status',
    'Keluhan',
  ];

  const escapeCell = (value: string | number | undefined): string => {
    const str = String(value ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = registrations.map((r) => [
    r.queueNumber,
    r.registrationDate,
    r.timeSlot,
    r.patientName,
    r.serviceName,
    r.serviceCode,
    r.staffName || 'Terapis Bertugas',
    r.servicePrice,
    r.status,
    r.complaint || '-',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map((cell) => escapeCell(cell)).join(','))
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportServiceReportToPDF(
  registrations: RegistrationRecord[],
  summary: {
    periodLabel: string;
    totalRegistrations: number;
    completedCount: number;
    cancelledCount: number;
    noShowCount: number;
    totalRevenue: number;
  },
  savedReports: ServiceReport[] = []
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  doc.setFillColor(14, 77, 58);
  doc.rect(0, 0, 297, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('MEDIA BEKAM INDONESIA — LAPORAN PELAYANAN KLINIK', 14, 12);
  doc.setFontSize(10);
  doc.text(`Periode: ${summary.periodLabel}  |  Dicetak: ${new Date().toLocaleString('id-ID')}`, 14, 20);

  doc.setTextColor(20, 34, 29);
  doc.setFontSize(10);
  doc.text(
    `Total Pendaftaran: ${summary.totalRegistrations}   |   Selesai: ${summary.completedCount}   |   Batal: ${summary.cancelledCount}   |   Tidak Hadir: ${summary.noShowCount}   |   Total Pendapatan: ${formatRupiah(summary.totalRevenue)}`,
    14,
    35
  );

  autoTable(doc, {
    startY: 42,
    head: [
      [
        'No. Antrean',
        'Tanggal',
        'Jadwal',
        'Nama Pasien',
        'Layanan',
        'Petugas',
        'Biaya',
        'Status',
      ],
    ],
    body: registrations.map((r) => [
      r.queueNumber,
      r.registrationDate,
      r.timeSlot,
      r.patientName,
      `${r.serviceName} (${r.serviceCode})`,
      r.staffName || 'Menunggu Penugasan',
      formatRupiah(r.servicePrice),
      r.status,
    ]),
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: [14, 77, 58], textColor: 255 },
    alternateRowStyles: { fillColor: [244, 248, 246] },
  });

  if (savedReports.length > 0) {
    const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 160;
    if (finalY < 170) {
      doc.setFontSize(10);
      doc.text(`Arsip Laporan Tersimpan: ${savedReports.length} catatan`, 14, finalY + 10);
    }
  }

  doc.save(`laporan-pelayanan-${summary.periodLabel.replace(/\s+/g, '-').toLowerCase()}.pdf`);
}

export function exportDigitalTicketPDF(registration: RegistrationRecord): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });

  doc.setFillColor(14, 77, 58);
  doc.rect(0, 0, 148, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text('MEDIA BEKAM INDONESIA', 14, 14);
  doc.setFontSize(9);
  doc.text('BUKTI PENDAFTARAN & TIKET ANTREAN DIGITAL', 14, 22);

  doc.setTextColor(20, 34, 29);
  doc.setFontSize(11);
  doc.text('Nomor Antrean', 14, 46);
  doc.setFontSize(28);
  doc.setTextColor(14, 77, 58);
  doc.text(registration.queueNumber, 14, 58);

  doc.setDrawColor(214, 234, 224);
  doc.line(14, 65, 134, 65);

  doc.setTextColor(20, 34, 29);
  doc.setFontSize(10);
  const rows: Array<[string, string]> = [
    ['Nama Pasien', registration.patientName],
    ['Layanan', `${registration.serviceName} (${registration.serviceCode})`],
    ['Tanggal Kunjungan', registration.registrationDate],
    ['Jadwal Sesi', registration.timeSlot],
    ['Petugas / Terapis', registration.staffName || 'Ditentukan di Klinik'],
    ['Biaya Layanan', formatRupiah(registration.servicePrice)],
    ['Status Saat Ini', registration.status],
    ['ID Pendaftaran', registration.id],
  ];

  let y = 75;
  for (const [label, val] of rows) {
    doc.setTextColor(79, 99, 91);
    doc.text(label, 14, y);
    doc.setTextColor(20, 34, 29);
    doc.text(val, 62, y);
    y += 9;
  }

  doc.setFontSize(8);
  doc.setTextColor(79, 99, 91);
  doc.text(
    'Harap hadir 10 menit sebelum sesi dimulai dan tunjukkan bukti ini kepada petugas.',
    14,
    185,
    { maxWidth: 120 }
  );

  doc.save(`bukti-antrean-${registration.queueNumber}.pdf`);
}
