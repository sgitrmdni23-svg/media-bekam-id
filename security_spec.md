# Security Specification — MEDIA BEKAM INDONESIA

## 1. Data Invariants
1. **Role Isolation**: Only users present in `/admins/{uid}` or with verified admin email `sigitrmdni88@gmail.com` (`email_verified == true`) hold admin privileges. Patients cannot self-assign `role: "admin"` on `/users/{uid}` or write to `/admins/{uid}`.
2. **PII Isolation**: Patient profiles (`/patients/{patientId}`), registrations (`/registrations/{id}`), queues (`/queues/{id}`), and notifications (`/notifications/{id}`) can only be read by their owner (`uid == request.auth.uid`) or a verified admin.
3. **Atomic Queue Integrity**: Every registration creation must atomically create its linked queue ticket (`existsAfter(/queues/{queueId})`) and increment `/queue_counters/{serviceCode}_{queueDate}` by exactly `1` (or initialize to `1`).
4. **Terminal State Locking**: Once a queue or registration reaches `Selesai`, `Batal`, or `Tidak Hadir`, patients cannot modify it; only verified admins may adjust status. Patients may only cancel (`Batal`) their own queue while status is `Menunggu`.
5. **Server Timestamp Enforcement**: All `createdAt` and `updatedAt` fields must match `request.time`.
6. **Public Catalog Read-Only**: `/services`, `/staff`, `/staff_schedules`, and `/clinic_settings` are publicly readable for booking discovery, but writable exclusively by verified admins.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Escalation**: Patient creates `/users/{uid}` with `role: "admin"`. -> Must return `PERMISSION_DENIED`.
2. **Direct Admin Doc Injection**: Patient writes `/admins/{uid}` to grant themselves admin role. -> Must return `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Patient adds `isVerified: true` or `discount: 100` to `/patients/{uid}`. -> Must return `PERMISSION_DENIED`.
4. **Email Spoofing Admin**: Unverified token (`email_verified: false`) with email `sigitrmdni88@gmail.com` attempts to update `/services/bekam-30`. -> Must return `PERMISSION_DENIED`.
5. **Cross-Patient PII Read**: Patient A attempts `get` or `list` on `/patients/{patientB_uid}` or `/registrations` belonging to Patient B. -> Must return `PERMISSION_DENIED`.
6. **ID Poisoning**: Client attempts to create `/registrations` with a 200-char ID or invalid characters (`../admin`). -> Must return `PERMISSION_DENIED`.
7. **Orphaned Registration**: Client creates `/registrations/{id}` without atomically creating `/queues/{queueId}`. -> Must return `PERMISSION_DENIED`.
8. **Duplicate / Skipped Queue Counter**: Client updates `/queue_counters/BK_2026-12-09` with `lastNumber: 99` instead of `existing + 1`. -> Must return `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Client creates `/registrations/{id}` with a backdated `createdAt` not equal to `request.time`. -> Must return `PERMISSION_DENIED`.
10. **Patient Reopening Completed Queue**: Patient updates `/queues/{id}` from `Selesai` back to `Menunggu`. -> Must return `PERMISSION_DENIED`.
11. **Patient Price Tampering**: Patient creates `/registrations/{id}` with invalid status `Selesai` instead of `Menunggu`. -> Must return `PERMISSION_DENIED`.
12. **Unauthorized Report Fabrication**: Patient attempts to write to `/service_reports/{id}` or `/clinic_settings/operational`. -> Must return `PERMISSION_DENIED`.
