# NEXTOR Database Backup & Recovery Procedures

## 1. Recovery Objectives
- **Schema & RLS Migration Source of Truth**: Stored in version control at [001_nextor_schema_and_rls.sql](file:///C:/Users/Akeeth/Desktop/NEXTOR/supabase/migrations/001_nextor_schema_and_rls.sql).
- **Target RPO (Recovery Point Objective)**:
  - Up to 24 hours with Supabase Daily Automated Backups.
  - Seconds-level RPO when Supabase Point-in-Time Recovery (PITR) is enabled in production.

## 2. Automated Managed Backups (Supabase)
1. Open the **Supabase Dashboard → Database → Backups**.
2. Verify **Daily Backups** are active (and enable **Point-in-Time Recovery (PITR)** for production workloads requiring continuous WAL archiving).
3. To restore from a managed snapshot, select the target timestamp/backup in **Database → Backups → Restore**.

## 3. Logical PostgreSQL Backup (`pg_dump`)
Run [backup-supabase.ps1](file:///C:/Users/Akeeth/Desktop/NEXTOR/scripts/backup-supabase.ps1) with the server-only `SUPABASE_DB_URL` environment variable set (never commit `.dump` files or database credentials; `/backups/` is gitignored):

```powershell
$env:SUPABASE_DB_URL = "postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres?sslmode=require"
.\scripts\backup-supabase.ps1
```

## 4. Application-Level Admin Backup Export
Administrators can download a sanitized JSON snapshot of `profiles`, `user_skills`, `learning_progress`, `saved_jobs`, and `role_benchmarks` at any time via:
- **Admin Dashboard (`/admin`) → Download JSON Backup** (`GET /api/admin/backup`), protected by RBAC (`admin:roles:manage`) and PostgreSQL RLS.

## 5. Restoration Procedure
1. **Re-apply Schema & RLS Policies** (when provisioning a clean database):
   Execute `supabase/migrations/001_nextor_schema_and_rls.sql` in the Supabase SQL Editor or via `psql`:
   ```powershell
   psql "$env:SUPABASE_DB_URL" -f supabase/migrations/001_nextor_schema_and_rls.sql
   ```
2. **Restore Logical Dump Data**:
   ```powershell
   pg_restore --no-owner --no-privileges --clean --if-exists --dbname="$env:SUPABASE_DB_URL" .\backups\nextor-public-<timestamp>.dump
   ```
3. **Post-Restore Verification Checklist**:
   - Confirm `relrowsecurity = true` and `relforcerowsecurity = true` on `profiles`, `user_skills`, `learning_progress`, `saved_jobs`, and `role_benchmarks`.
   - Confirm `anon` has no table privileges (`REVOKE ALL ... FROM anon`).
   - Sign in with both an `admin` account and a regular `user` account to verify isolation and data integrity.
