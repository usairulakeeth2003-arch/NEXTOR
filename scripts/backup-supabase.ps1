<#
.SYNOPSIS
  Creates a logical PostgreSQL backup of the NEXTOR Supabase database.
.DESCRIPTION
  Reads the database connection string from $env:SUPABASE_DB_URL (never hardcoded)
  and writes a compressed custom-format dump + plain SQL schema/data backup to ./backups/.
#>

$ErrorActionPreference = "Stop"

if (-not $env:SUPABASE_DB_URL) {
  Write-Error "SUPABASE_DB_URL environment variable is not set. Export your Supabase Postgres connection string before running."
  exit 1
}

$pgDump = Get-Command pg_dump -ErrorAction SilentlyContinue
if (-not $pgDump) {
  Write-Error "pg_dump was not found in PATH. Install PostgreSQL client tools or use Supabase Dashboard Automated Backups."
  exit 1
}

$backupDir = Join-Path $PSScriptRoot "..\backups"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$dumpFile = Join-Path $backupDir "nextor-public-$timestamp.dump"

Write-Host "Creating compressed PostgreSQL backup at $dumpFile ..."
& pg_dump --format=custom --no-owner --no-privileges --schema=public --file="$dumpFile" "$env:SUPABASE_DB_URL"

if ($LASTEXITCODE -ne 0) {
  Write-Error "pg_dump failed with exit code $LASTEXITCODE."
  exit $LASTEXITCODE
}

Write-Host "Backup completed successfully: $dumpFile"
