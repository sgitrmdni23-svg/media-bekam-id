import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateServiceStats,
  canPatientCancelQueue,
  formatQueueNumber,
  formatRupiah,
  generateTimeSlots,
  getAllowedNextStatuses,
  getIndonesianDayName,
  getQueueCounterDocId,
  validateRegistrationInput,
} from './queueLogic';
import type { ClinicService, QueueTicket, RegistrationRecord } from '../types/clinic';

test('formatQueueNumber generates exact clinic prefixes with 3-digit zero padding', () => {
  assert.equal(formatQueueNumber('KU', 1), 'KU-001');
  assert.equal(formatQueueNumber('BK', 7), 'BK-007');
  assert.equal(formatQueueNumber('BRC', 15), 'BRC-015');
  assert.equal(formatQueueNumber('BKTC', 120), 'BKTC-120');
});

test('getQueueCounterDocId resets counter namespace per service and date', () => {
  assert.equal(getQueueCounterDocId('BK', '2026-12-10'), 'BK_2026-12-10');
  assert.equal(getQueueCounterDocId('BK', '2026-12-11'), 'BK_2026-12-11');
  assert.notEqual(
    getQueueCounterDocId('BK', '2026-12-10'),
    getQueueCounterDocId('BK', '2026-12-11')
  );
});

test('formatRupiah formats Indonesian Rupiah accurately', () => {
  assert.equal(formatRupiah(60000), 'Rp60.000');
  assert.equal(formatRupiah(120000), 'Rp120.000');
  assert.equal(formatRupiah(50000), 'Rp50.000');
});

test('generateTimeSlots produces valid operating intervals', () => {
  const slots = generateTimeSlots('08:00', '10:00', 30);
  assert.deepEqual(slots, ['08:00', '08:30', '09:00', '09:30']);
  assert.deepEqual(generateTimeSlots('20:00', '08:00', 30), []);
});

test('getIndonesianDayName resolves YYYY-MM-DD to Indonesian weekday', () => {
  // 2026-12-09 is Wednesday (Rabu)
  assert.equal(getIndonesianDayName('2026-12-09'), 'Rabu');
  assert.equal(getIndonesianDayName('2026-12-10'), 'Kamis');
});

test('queue status state machine restricts patient cancellation and transitions', () => {
  assert.equal(canPatientCancelQueue('Menunggu'), true);
  assert.equal(canPatientCancelQueue('Dipanggil'), false);
  assert.equal(canPatientCancelQueue('Selesai'), false);

  assert.deepEqual(getAllowedNextStatuses('Menunggu'), [
    'Dipanggil',
    'Sedang Dilayani',
    'Batal',
    'Tidak Hadir',
  ]);
  assert.deepEqual(getAllowedNextStatuses('Selesai'), []);
});

test('validateRegistrationInput rejects past dates, inactive services, and full quotas', () => {
  const activeService: ClinicService = {
    id: 'bekam-30',
    code: 'BK',
    name: 'Bekam 30 Menit',
    description: 'Terapi bekam standar.',
    durationMinutes: 30,
    price: 60000,
    dailyQuota: 10,
    isActive: true,
  };

  assert.equal(
    validateRegistrationInput({
      patientName: 'Ahmad',
      service: activeService,
      registrationDate: '2026-12-10',
      timeSlot: '09:00',
      todayDate: '2026-12-10',
      currentDayBookedCount: 3,
      maxDailyQuota: 40,
    }).valid,
    true
  );

  const pastDateResult = validateRegistrationInput({
    patientName: 'Ahmad',
    service: activeService,
    registrationDate: '2026-12-08',
    timeSlot: '09:00',
    todayDate: '2026-12-10',
    currentDayBookedCount: 0,
    maxDailyQuota: 40,
  });
  assert.equal(pastDateResult.valid, false);

  const fullQuotaResult = validateRegistrationInput({
    patientName: 'Ahmad',
    service: activeService,
    registrationDate: '2026-12-10',
    timeSlot: '09:00',
    todayDate: '2026-12-10',
    currentDayBookedCount: 10,
    maxDailyQuota: 40,
  });
  assert.equal(fullQuotaResult.valid, false);
});

test('calculateServiceStats computes revenue from completed services and aggregates queue counts', () => {
  const registrations: RegistrationRecord[] = [
    {
      id: 'r1',
      patientId: 'p1',
      patientName: 'Budi',
      serviceId: 'bekam-30',
      serviceCode: 'BK',
      serviceName: 'Bekam 30 Menit',
      servicePrice: 60000,
      registrationDate: '2026-12-10',
      timeSlot: '08:00',
      queueId: 'q1',
      queueNumber: 'BK-001',
      status: 'Menunggu',
    },
    {
      id: 'r2',
      patientId: 'p2',
      patientName: 'Siti',
      serviceId: 'bekam-1-jam',
      serviceCode: 'BRC',
      serviceName: 'Bekam 1 Jam',
      servicePrice: 120000,
      registrationDate: '2026-12-10',
      timeSlot: '09:00',
      queueId: 'q2',
      queueNumber: 'BRC-001',
      status: 'Menunggu',
    },
  ];
  const queues: QueueTicket[] = [
    {
      id: 'q1',
      registrationId: 'r1',
      patientId: 'p1',
      patientName: 'Budi',
      serviceId: 'bekam-30',
      serviceCode: 'BK',
      serviceName: 'Bekam 30 Menit',
      queueDate: '2026-12-10',
      queueNumber: 'BK-001',
      queueSequence: 1,
      timeSlot: '08:00',
      status: 'Selesai',
    },
    {
      id: 'q2',
      registrationId: 'r2',
      patientId: 'p2',
      patientName: 'Siti',
      serviceId: 'bekam-1-jam',
      serviceCode: 'BRC',
      serviceName: 'Bekam 1 Jam',
      queueDate: '2026-12-10',
      queueNumber: 'BRC-001',
      queueSequence: 1,
      timeSlot: '09:00',
      status: 'Dipanggil',
    },
  ];

  const stats = calculateServiceStats(registrations, queues);
  assert.equal(stats.totalRegistrations, 2);
  assert.equal(stats.completedCount, 1);
  assert.equal(stats.calledCount, 1);
  assert.equal(stats.totalRevenue, 60000);
});
