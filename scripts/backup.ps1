<#
  NEXORA CREATIVE S.A.C. - Respaldo automatizado de la base de datos PostgreSQL
  -----------------------------------------------------------------------------
  Genera un respaldo en formato custom (.dump) con pg_dump, verifica que el
  archivo sea válido (pg_restore --list), registra el resultado en un log y
  elimina los respaldos con más días que la política de retención.

  Uso manual:
    powershell -ExecutionPolicy Bypass -File .\scripts\backup.ps1
  Uso con otra URL / carpeta:
    .\scripts\backup.ps1 -DatabaseUrl "postgresql://..." -BackupDir "D:\respaldos" -RetentionDays 28

  La URL se toma (en este orden) del parámetro -DatabaseUrl, de la variable de
  entorno DATABASE_URL o de la línea DATABASE_URL=... del archivo server\.env
#>
param(
    [string]$DatabaseUrl = $env:DATABASE_URL,
    [string]$EnvFile = (Join-Path $PSScriptRoot "..\server\.env"),
    [string]$BackupDir = (Join-Path $PSScriptRoot "..\backups"),
    [int]$RetentionDays = 28
)

$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$LogFile = Join-Path $BackupDir "backup.log"

function Write-Log([string]$Level, [string]$Message) {
    $line = "{0} [{1}] {2}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $Level, $Message
    Add-Content -Path $LogFile -Value $line
    Write-Host $line
}

try {
    # 1. Obtener la cadena de conexión
    if (-not $DatabaseUrl -and (Test-Path $EnvFile)) {
        $line = Get-Content $EnvFile | Where-Object { $_ -match '^\s*DATABASE_URL\s*=' } | Select-Object -First 1
        if ($line) { $DatabaseUrl = ($line -split '=', 2)[1].Trim().Trim('"').Trim("'") }
    }
    if (-not $DatabaseUrl) { throw "No se encontró DATABASE_URL (parámetro, variable de entorno o server\.env)." }
    # Render exige conexión cifrada desde fuera de su red
    if ($DatabaseUrl -notmatch 'sslmode=') {
        $DatabaseUrl += $(if ($DatabaseUrl -match '\?') { '&sslmode=require' } else { '?sslmode=require' })
    }

    # 2. Ubicar pg_dump / pg_restore (PATH o instalación de PostgreSQL)
    function Find-PgTool([string]$name) {
        $cmd = Get-Command "$name.exe" -ErrorAction SilentlyContinue
        if ($cmd) { return $cmd.Source }
        $found = Get-ChildItem "C:\Program Files\PostgreSQL\*\bin\$name.exe" -ErrorAction SilentlyContinue |
                 Sort-Object { [int]($_.Directory.Parent.Name -replace '\D', '') } -Descending |
                 Select-Object -First 1
        if ($found) { return $found.FullName }
        throw "No se encontró $name. Instale PostgreSQL (herramientas de cliente) o agréguelo al PATH."
    }
    $pgDump    = Find-PgTool "pg_dump"
    $pgRestore = Find-PgTool "pg_restore"

    # 3. Generar el respaldo
    $stamp = Get-Date -Format "yyyyMMdd_HHmm"
    $file  = Join-Path $BackupDir "nexora_backup_$stamp.dump"
    Write-Log "INFO" "Inicio del respaldo -> $file"
    $start = Get-Date
    & $pgDump --dbname="$DatabaseUrl" --format=custom --no-owner --no-privileges --file="$file"
    if ($LASTEXITCODE -ne 0) { throw "pg_dump terminó con código $LASTEXITCODE" }

    # 4. Verificar el respaldo
    $size = (Get-Item $file).Length
    if ($size -le 0) { throw "El archivo de respaldo está vacío." }
    $objects = (& $pgRestore --list "$file" | Where-Object { $_ -notmatch '^;' -and $_.Trim() }).Count
    if ($LASTEXITCODE -ne 0) { throw "pg_restore --list no pudo leer el respaldo (archivo dañado)." }
    $secs = [math]::Round(((Get-Date) - $start).TotalSeconds, 1)
    Write-Log "INFO" ("Respaldo OK: {0:N1} KB, {1} objetos, {2} s" -f ($size / 1KB), $objects, $secs)

    # 5. Política de retención
    $limit = (Get-Date).AddDays(-$RetentionDays)
    $old = Get-ChildItem $BackupDir -Filter "nexora_backup_*.dump" | Where-Object { $_.LastWriteTime -lt $limit }
    foreach ($f in $old) {
        Remove-Item $f.FullName -Force
        Write-Log "INFO" "Respaldo eliminado por retención ($RetentionDays días): $($f.Name)"
    }
    exit 0
}
catch {
    Write-Log "ERROR" $_.Exception.Message
    exit 1
}
