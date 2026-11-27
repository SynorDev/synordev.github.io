# Instala las tareas programadas de Windows para iniciar SynorCloud automaticamente al iniciar sesion.
# Ejecutar en PowerShell:
#   powershell -ExecutionPolicy Bypass -File .\scripts\install-services.ps1

$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
$HomeServerDir = Join-Path $RootDir "home-server"
$WhisperDir = Join-Path $RootDir "home-workstation\whisper"

$NodeExe = (Get-Command node -ErrorAction Stop).Source
$WhisperPythonW = Join-Path $WhisperDir ".venv\Scripts\pythonw.exe"

if (-not (Test-Path $WhisperPythonW)) {
  $WhisperPythonW = Join-Path $WhisperDir ".venv\Scripts\python.exe"
}
if (-not (Test-Path $WhisperPythonW)) {
  $WhisperPythonW = (Get-Command python -ErrorAction Stop).Source
}

$Settings = New-ScheduledTaskSettingsSet -Hidden -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Days 0) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
$Trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME

$ActionServer = New-ScheduledTaskAction -Execute $NodeExe -Argument "src\server.js" -WorkingDirectory $HomeServerDir
Register-ScheduledTask -TaskName "SynorCloud-HomeServer" -Action $ActionServer -Trigger $Trigger -Settings $Settings -Force | Out-Null

$ActionWhisper = New-ScheduledTaskAction -Execute $WhisperPythonW -Argument "app.py" -WorkingDirectory $WhisperDir
Register-ScheduledTask -TaskName "SynorCloud-WhisperWorker" -Action $ActionWhisper -Trigger $Trigger -Settings $Settings -Force | Out-Null

Write-Host "OK - Tareas instaladas: SynorCloud-HomeServer y SynorCloud-WhisperWorker" -ForegroundColor Green
Write-Host "Se iniciaran automaticamente al iniciar sesion en Windows."
Write-Host "Para iniciarlas ahora mismo: powershell -ExecutionPolicy Bypass -File .\scripts\services-control.ps1 start"
