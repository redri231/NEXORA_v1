<#
  NEXORA - Prueba de restauración de un respaldo
  Restaura un .dump en una base de datos de PRUEBA (nunca en producción).

  Uso (toma el respaldo más reciente de la carpeta backups):
    .\scripts\restore.ps1 -TargetUrl "postgresql://postgres:clave@localhost:5432/nexora_restore"
  Uso con un archivo concreto:
    .\scripts\restore.ps1 -TargetUrl "..." -File ".\backups\nexora_backup_20261130_0200.dump"
#>
param(
    [Parameter(Mandatory = $true)][string]$TargetUrl,
    [string]$File,
    [string]$BackupDir = (Join-Path $PSScriptRoot "..\backups")
)
$ErrorActionPreference = "Stop"

if (-not $File) {
    $last = Get-ChildItem $BackupDir -Filter "nexora_backup_*.dump" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if (-not $last) { throw "No hay respaldos en $BackupDir" }
    $File = $last.FullName
}
$pgRestore = (Get-Command pg_restore.exe -ErrorAction SilentlyContinue).Source
if (-not $pgRestore) {
    $pgRestore = (Get-ChildItem "C:\Program Files\PostgreSQL\*\bin\pg_restore.exe" | Sort-Object FullName -Descending | Select-Object -First 1).FullName
}

Write-Host "Restaurando $File ..."
$start = Get-Date
& $pgRestore --dbname="$TargetUrl" --no-owner --no-privileges --clean --if-exists "$File"
if ($LASTEXITCODE -ne 0) { Write-Warning "pg_restore terminó con código $LASTEXITCODE (revise los mensajes)." }
Write-Host ("Restauración terminada en {0:N1} s" -f ((Get-Date) - $start).TotalSeconds)

# Verificación rápida: cantidad de tablas restauradas
$psql = Join-Path (Split-Path $pgRestore) "psql.exe"
if (Test-Path $psql) {
    & $psql "$TargetUrl" -c "SELECT COUNT(*) AS tablas_restauradas FROM information_schema.tables WHERE table_schema = 'public';"
}
