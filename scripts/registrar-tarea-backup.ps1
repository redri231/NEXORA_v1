<#
  Registra el respaldo automático en el Programador de tareas de Windows
  (equivalente a un cron job). Ejecutar UNA vez en PowerShell como administrador:

    powershell -ExecutionPolicy Bypass -File .\scripts\registrar-tarea-backup.ps1

  Para comprobar:   Get-ScheduledTask -TaskName "NEXORA-Backup-Diario"
  Ejecutar ya:      Start-ScheduledTask -TaskName "NEXORA-Backup-Diario"
  Ver resultado:    Get-ScheduledTaskInfo -TaskName "NEXORA-Backup-Diario"
  Eliminar:         Unregister-ScheduledTask -TaskName "NEXORA-Backup-Diario" -Confirm:$false
#>
param(
    [string]$Hora = "02:00",
    [string]$TaskName = "NEXORA-Backup-Diario"
)

$script = (Resolve-Path (Join-Path $PSScriptRoot "backup.ps1")).Path

$action   = New-ScheduledTaskAction -Execute "powershell.exe" `
            -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$script`"" `
            -WorkingDirectory (Split-Path $script)
$trigger  = New-ScheduledTaskTrigger -Daily -At $Hora
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable `
            -ExecutionTimeLimit (New-TimeSpan -Hours 1)

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings `
    -Description "Respaldo diario de la base de datos PostgreSQL del sistema NEXORA (pg_dump)" -Force | Out-Null

Write-Host "Tarea '$TaskName' registrada: todos los días a las $Hora."
Get-ScheduledTask -TaskName $TaskName | Select-Object TaskName, State,
    @{n = 'Próxima ejecución'; e = { (Get-ScheduledTaskInfo -TaskName $TaskName).NextRunTime } }
