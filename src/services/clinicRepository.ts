import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  DEFAULT_CLINIC_SETTINGS,
  INITIAL_SCHEDULES,
  INITIAL_SERVICES,
  INITIAL_STAFF,
} from '../config/initialData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AdminProfile,
  AppNotification,
  ClinicService,
  ClinicSettings,
  PatientProfile,
  QueueStatus,
  QueueTicket,
  RegistrationRecord,
  ServiceReport,
  StaffMember,
  StaffSchedule,
  UserProfile,
} from '../types/clinic';
import {
  formatQueueNumber,
  getQueueCounterDocId,
  sanitizeText,
} from '../utils/queueLogic';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

export async function ensureInitialClinicData(): Promise<boolean> {
  const settingsRef = doc(db, 'clinic_settings', 'operational');
  try {
    const [settingsSnap, servicesSnap, staffSnap] = await Promise.all([
      getDoc(settingsRef),
      getDocs(query(collection(db, 'services'), limit(1))),
      getDocs(query(collection(db, 'staff'), limit(1))),
    ]);

    const batch = writeBatch(db);
    let hasWrites = false;

    if (!settingsSnap.exists()) {
      batch.set(settingsRef, {
        ...DEFAULT_CLINIC_SETTINGS,
        updatedAt: serverTimestamp(),
      });
      hasWrites = true;
    }

    if (servicesSnap.empty) {
      for (const service of INITIAL_SERVICES) {
        batch.set(doc(db, 'services', service.id), {
          ...service,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      hasWrites = true;
    }

    if (staffSnap.empty) {
      for (const member of INITIAL_STAFF) {
        batch.set(doc(db, 'staff', member.id), {
          ...member,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const schedule of INITIAL_SCHEDULES) {
        batch.set(doc(db, 'staff_schedules', schedule.id), {
          ...schedule,
          updatedAt: serverTimestamp(),
        });
      }
      hasWrites = true;
    }

    if (hasWrites) {
      await batch.commit();
      return true;
    }
    return false;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'clinic_settings/operational');
  }
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getAdminProfile(uid: string): Promise<AdminProfile | null> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists() ? (snap.data() as AdminProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getPatientProfile(uid: string): Promise<PatientProfile | null> {
  const path = `patients/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'patients', uid));
    return snap.exists() ? (snap.data() as PatientProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertPatientOnRegister(input: {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  gender?: 'Laki-laki' | 'Perempuan' | 'Belum ditentukan';
}): Promise<void> {
  const safeName = sanitizeText(input.fullName, 120) || 'Pasien Klinik';
  const safeEmail = sanitizeText(input.email, 160);
  const safePhone = sanitizeText(input.phone, 30);

  try {
    const userRef = doc(db, 'users', input.uid);
    const patientRef = doc(db, 'patients', input.uid);
    const [userSnap, patientSnap] = await Promise.all([
      getDoc(userRef),
      getDoc(patientRef),
    ]);

    const batch = writeBatch(db);
    if (!userSnap.exists()) {
      batch.set(userRef, {
        uid: input.uid,
        email: safeEmail,
        displayName: safeName,
        role: 'patient',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (!patientSnap.exists()) {
      batch.set(patientRef, {
        uid: input.uid,
        fullName: safeName,
        email: safeEmail,
        phone: safePhone,
        gender: input.gender ?? 'Belum ditentukan',
        birthDate: '',
        address: '',
        medicalNotes: '',
        fcmEnabled: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `patients/${input.uid}`);
  }
}

export async function ensureBootstrappedAdminDoc(input: {
  uid: string;
  email: string;
  fullName: string;
}): Promise<void> {
  const adminRef = doc(db, 'admins', input.uid);
  const userRef = doc(db, 'users', input.uid);
  try {
    const [adminSnap, userSnap] = await Promise.all([
      getDoc(adminRef),
      getDoc(userRef),
    ]);
    const batch = writeBatch(db);
    let dirty = false;

    if (!adminSnap.exists()) {
      batch.set(adminRef, {
        uid: input.uid,
        email: sanitizeText(input.email, 160),
        fullName: sanitizeText(input.fullName || 'Administrator Klinik', 120),
        position: 'Kepala Operasional Klinik',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      dirty = true;
    }

    if (!userSnap.exists()) {
      batch.set(userRef, {
        uid: input.uid,
        email: sanitizeText(input.email, 160),
        displayName: sanitizeText(input.fullName || 'Administrator Klinik', 120),
        role: 'admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      dirty = true;
    } else if (userSnap.data()?.role !== 'admin') {
      batch.update(userRef, {
        role: 'admin',
        updatedAt: serverTimestamp(),
      });
      dirty = true;
    }

    if (dirty) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${input.uid}`);
  }
}

export async function updatePatientProfile(
  uid: string,
  updates: {
    fullName: string;
    phone: string;
    gender: 'Laki-laki' | 'Perempuan' | 'Belum ditentukan';
    birthDate?: string;
    address?: string;
    medicalNotes?: string;
    fcmEnabled?: boolean;
  }
): Promise<void> {
  try {
    const patientRef = doc(db, 'patients', uid);
    const userRef = doc(db, 'users', uid);
    const batch = writeBatch(db);
    batch.update(patientRef, {
      fullName: sanitizeText(updates.fullName, 120),
      phone: sanitizeText(updates.phone, 30),
      gender: updates.gender,
      birthDate: sanitizeText(updates.birthDate ?? '', 20),
      address: sanitizeText(updates.address ?? '', 300),
      medicalNotes: sanitizeText(updates.medicalNotes ?? '', 500),
      fcmEnabled: Boolean(updates.fcmEnabled),
      updatedAt: serverTimestamp(),
    });
    batch.update(userRef, {
      displayName: sanitizeText(updates.fullName, 120),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `patients/${uid}`);
  }
}

export function subscribeServices(
  onData: (services: ClinicService[]) => void
): Unsubscribe {
  const q = query(collection(db, 'services'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(INITIAL_SERVICES);
        return;
      }
      const list = snapshot.docs.map((d) => d.data() as ClinicService);
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'services');
    }
  );
}

export function subscribeStaff(
  onData: (staff: StaffMember[]) => void
): Unsubscribe {
  const q = query(collection(db, 'staff'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(INITIAL_STAFF);
        return;
      }
      onData(snapshot.docs.map((d) => d.data() as StaffMember));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'staff');
    }
  );
}

export function subscribeStaffSchedules(
  onData: (schedules: StaffSchedule[]) => void
): Unsubscribe {
  const q = query(collection(db, 'staff_schedules'), limit(150));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(INITIAL_SCHEDULES);
        return;
      }
      onData(snapshot.docs.map((d) => d.data() as StaffSchedule));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'staff_schedules');
    }
  );
}

export function subscribeClinicSettings(
  onData: (settings: ClinicSettings) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'clinic_settings', 'operational'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_CLINIC_SETTINGS);
        return;
      }
      onData(snap.data() as ClinicSettings);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'clinic_settings/operational');
    }
  );
}

export function subscribePatientRegistrations(
  patientId: string,
  onData: (items: RegistrationRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'registrations'),
    where('patientId', '==', patientId),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as RegistrationRecord));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'registrations');
    }
  );
}

export function subscribePatientQueues(
  patientId: string,
  onData: (items: QueueTicket[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'queues'),
    where('patientId', '==', patientId),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as QueueTicket));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'queues');
    }
  );
}

export function subscribePatientNotifications(
  userId: string,
  onData: (items: AppNotification[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as AppNotification));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    }
  );
}

export function subscribeAllQueues(
  onData: (items: QueueTicket[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'queues'),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as QueueTicket));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'queues');
    }
  );
}

export function subscribeAllRegistrations(
  onData: (items: RegistrationRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'registrations'),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as RegistrationRecord));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'registrations');
    }
  );
}

export function subscribeAllPatients(
  onData: (items: PatientProfile[]) => void
): Unsubscribe {
  const q = query(collection(db, 'patients'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as PatientProfile));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'patients');
    }
  );
}

export function subscribeServiceReports(
  onData: (items: ServiceReport[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'service_reports'),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as ServiceReport));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'service_reports');
    }
  );
}

export async function createPatientRegistrationTransaction(input: {
  patientId: string;
  patientName: string;
  service: ClinicService;
  staff?: StaffMember | null;
  registrationDate: string;
  timeSlot: string;
  complaint?: string;
}): Promise<{ registration: RegistrationRecord; queue: QueueTicket }> {
  const regId = makeSafeId('reg');
  const queueId = makeSafeId('que');
  const counterId = getQueueCounterDocId(input.service.code, input.registrationDate);

  const counterRef = doc(db, 'queue_counters', counterId);
  const serviceRef = doc(db, 'services', input.service.id);
  const regRef = doc(db, 'registrations', regId);
  const queueRef = doc(db, 'queues', queueId);

  try {
    const result = await runTransaction(db, async (transaction) => {
      const [counterSnap, serviceSnap] = await Promise.all([
        transaction.get(counterRef),
        transaction.get(serviceRef),
      ]);

      if (!serviceSnap.exists()) {
        throw new Error(
          'Layanan belum diinisialisasi di database oleh Admin klinik. Silakan hubungi admin atau masuk sebagai Admin terlebih dahulu.'
        );
      }

      const liveService = serviceSnap.data() as ClinicService;
      if (!liveService.isActive) {
        throw new Error('Layanan ini sedang tidak aktif.');
      }

      const currentLast = counterSnap.exists()
        ? Number(counterSnap.data().lastNumber ?? 0)
        : 0;
      const nextSequence = currentLast + 1;
      if (nextSequence > liveService.dailyQuota) {
        throw new Error(
          `Kuota harian layanan ${liveService.name} pada ${input.registrationDate} sudah penuh.`
        );
      }

      const queueNumber = formatQueueNumber(liveService.code, nextSequence);
      const safePatientName = sanitizeText(input.patientName, 120);
      const safeComplaint = sanitizeText(input.complaint ?? '', 400);
      const staffId = input.staff?.id ?? '';
      const staffName = input.staff?.name ?? 'Ditentukan di Klinik';

      const regPayload = {
        id: regId,
        patientId: input.patientId,
        patientName: safePatientName,
        serviceId: liveService.id,
        serviceCode: liveService.code,
        serviceName: liveService.name,
        servicePrice: liveService.price,
        staffId,
        staffName,
        registrationDate: input.registrationDate,
        timeSlot: input.timeSlot,
        complaint: safeComplaint,
        queueId,
        queueNumber,
        status: 'Menunggu' as QueueStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const queuePayload = {
        id: queueId,
        registrationId: regId,
        patientId: input.patientId,
        patientName: safePatientName,
        serviceId: liveService.id,
        serviceCode: liveService.code,
        serviceName: liveService.name,
        staffId,
        staffName,
        queueDate: input.registrationDate,
        queueNumber,
        queueSequence: nextSequence,
        timeSlot: input.timeSlot,
        status: 'Menunggu' as QueueStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (counterSnap.exists()) {
        transaction.update(counterRef, {
          lastNumber: nextSequence,
          lastQueueId: queueId,
          updatedAt: serverTimestamp(),
        });
      } else {
        transaction.set(counterRef, {
          serviceCode: liveService.code,
          queueDate: input.registrationDate,
          lastNumber: nextSequence,
          lastQueueId: queueId,
          updatedAt: serverTimestamp(),
        });
      }

      transaction.set(regRef, regPayload);
      transaction.set(queueRef, queuePayload);

      return {
        registration: regPayload as RegistrationRecord,
        queue: queuePayload as QueueTicket,
      };
    });

    const notifId = makeSafeId('ntf');
    await setDoc(doc(db, 'notifications', notifId), {
      id: notifId,
      userId: input.patientId,
      title: `Pendaftaran Berhasil — ${result.queue.queueNumber}`,
      message: `Anda terdaftar untuk ${result.queue.serviceName} pada ${result.queue.queueDate} pukul ${result.queue.timeSlot}.`,
      type: 'registration',
      relatedQueueId: result.queue.id,
      isRead: false,
      createdAt: serverTimestamp(),
    });

    return result;
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Missing or insufficient permissions')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, 'registrations');
  }
}

export async function cancelPatientQueue(
  queueId: string,
  registrationId: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'queues', queueId), {
      status: 'Batal',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'registrations', registrationId), {
      status: 'Batal',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `queues/${queueId}`);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      isRead: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function updateQueueAndRegistrationStatus(input: {
  queue: QueueTicket;
  nextStatus: QueueStatus;
  staffId?: string;
  staffName?: string;
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    const queueUpdates: Record<string, unknown> = {
      status: input.nextStatus,
      updatedAt: serverTimestamp(),
    };
    const regUpdates: Record<string, unknown> = {
      status: input.nextStatus,
      updatedAt: serverTimestamp(),
    };

    if (input.nextStatus === 'Dipanggil') {
      queueUpdates.calledAt = serverTimestamp();
    }
    if (input.staffId !== undefined) {
      queueUpdates.staffId = input.staffId;
      regUpdates.staffId = input.staffId;
    }
    if (input.staffName !== undefined) {
      queueUpdates.staffName = input.staffName;
      regUpdates.staffName = input.staffName;
    }

    batch.update(doc(db, 'queues', input.queue.id), queueUpdates);
    batch.update(doc(db, 'registrations', input.queue.registrationId), regUpdates);

    const notifId = makeSafeId('ntf');
    const title =
      input.nextStatus === 'Dipanggil'
        ? `Giliran Anda Dipanggil — ${input.queue.queueNumber}`
        : `Status Antrean ${input.queue.queueNumber}: ${input.nextStatus}`;
    const message =
      input.nextStatus === 'Dipanggil'
        ? `Nomor antrean ${input.queue.queueNumber} (${input.queue.serviceName}) dipanggil. Silakan menuju ruang pelayanan.`
        : `Status antrean Anda untuk ${input.queue.serviceName} diperbarui menjadi "${input.nextStatus}".`;

    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      userId: input.queue.patientId,
      title: sanitizeText(title, 140),
      message: sanitizeText(message, 500),
      type: input.nextStatus === 'Dipanggil' ? 'queue_call' : 'status_update',
      relatedQueueId: input.queue.id,
      isRead: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `queues/${input.queue.id}`);
  }
}

export async function saveService(service: ClinicService, isNew: boolean): Promise<void> {
  try {
    const ref = doc(db, 'services', service.id);
    if (isNew) {
      await setDoc(ref, {
        ...service,
        name: sanitizeText(service.name, 120),
        description: sanitizeText(service.description, 800),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        code: service.code,
        name: sanitizeText(service.name, 120),
        description: sanitizeText(service.description, 800),
        durationMinutes: Number(service.durationMinutes),
        price: Number(service.price),
        dailyQuota: Number(service.dailyQuota),
        isActive: Boolean(service.isActive),
        imageUrl: service.imageUrl ?? '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `services/${service.id}`);
  }
}

export async function deleteService(serviceId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', serviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${serviceId}`);
  }
}

export async function saveStaffMember(member: StaffMember, isNew: boolean): Promise<void> {
  try {
    const ref = doc(db, 'staff', member.id);
    if (isNew) {
      await setDoc(ref, {
        ...member,
        name: sanitizeText(member.name, 100),
        specialty: sanitizeText(member.specialty, 120),
        phone: sanitizeText(member.phone ?? '', 30),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: sanitizeText(member.name, 100),
        specialty: sanitizeText(member.specialty, 120),
        phone: sanitizeText(member.phone ?? '', 30),
        isActive: Boolean(member.isActive),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `staff/${member.id}`);
  }
}

export async function deleteStaffMember(staffId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'staff', staffId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `staff/${staffId}`);
  }
}

export async function saveStaffSchedule(schedule: StaffSchedule): Promise<void> {
  try {
    await setDoc(doc(db, 'staff_schedules', schedule.id), {
      ...schedule,
      staffName: sanitizeText(schedule.staffName, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `staff_schedules/${schedule.id}`);
  }
}

export async function deleteStaffSchedule(scheduleId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'staff_schedules', scheduleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `staff_schedules/${scheduleId}`);
  }
}

export async function saveClinicSettings(settings: ClinicSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'clinic_settings', 'operational'), {
      ...settings,
      clinicName: sanitizeText(settings.clinicName, 120),
      address: sanitizeText(settings.address, 300),
      phone: sanitizeText(settings.phone, 40),
      email: sanitizeText(settings.email ?? '', 160),
      announcements: sanitizeText(settings.announcements ?? '', 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'clinic_settings/operational');
  }
}

export async function updatePatientRecordByAdmin(
  patientId: string,
  updates: Pick<PatientProfile, 'fullName' | 'phone' | 'gender' | 'address' | 'medicalNotes'>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'patients', patientId), {
      fullName: sanitizeText(updates.fullName, 120),
      phone: sanitizeText(updates.phone, 30),
      gender: updates.gender,
      address: sanitizeText(updates.address ?? '', 300),
      medicalNotes: sanitizeText(updates.medicalNotes ?? '', 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `patients/${patientId}`);
  }
}

export async function saveServiceReport(report: Omit<ServiceReport, 'id' | 'createdAt'>): Promise<ServiceReport> {
  const id = makeSafeId('rep');
  try {
    const payload = {
      ...report,
      id,
      periodLabel: sanitizeText(report.periodLabel, 80),
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'service_reports', id), payload);
    return payload as ServiceReport;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `service_reports/${id}`);
  }
}
