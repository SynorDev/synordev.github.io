param(
  [Parameter(Mandatory = $true)]
  [ValidateSet("start", "stop", "restart", "enable", "disable", "status")]
  [string]$Action
)

$Tasks = @("SynorCloud-HomeServer", "SynorCloud-WhisperWorker")

function Stop-SynorProcesses {
  Get-CimInstance Win32_Process | Where-Object {
    ($_.CommandLine -match "home-server\\src\\server\.js") -or
    ($_.CommandLine -match "home-workstation\\whisper" -and $_.Name -match "python") -or
    ($_.CommandLine -match "run-homeserver\.cmd") -or
    ($_.CommandLine -match "run-whisper\.cmd")
  } | ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
  }
}

switch ($Action) {
  "start" {
    foreach ($t in $Tasks) {
      Start-ScheduledTask -TaskName $t -ErrorAction SilentlyContinue
    }
    Write-Host "OK - Servicios iniciados en segundo plano." -ForegroundColor Green
  }
  "stop" {
    foreach ($t in $Tasks) {
      Stop-ScheduledTask -TaskName $t -ErrorAction SilentlyContinue
    }
    Stop-SynorProcesses
    Write-Host "OK - Servicios detenidos." -ForegroundColor Yellow
  }
  "restart" {
    & $PSCommandPath -Action stop
    Start-Sleep -Seconds 2
    & $PSCommandPath -Action start
  }
  "enable" {
    foreach ($t in $Tasks) {
      Enable-ScheduledTask -TaskName $t -ErrorAction SilentlyContinue | Out-Null
    }
    Write-Host "OK - Auto-inicio habilitado." -ForegroundColor Green
  }
  "disable" {
    foreach ($t in $Tasks) {
      Stop-ScheduledTask -TaskName $t -ErrorAction SilentlyContinue
      Disable-ScheduledTask -TaskName $t -ErrorAction SilentlyContinue | Out-Null
    }
    Stop-SynorProcesses
    Write-Host "OK - Servicios detenidos y auto-inicio desactivado." -ForegroundColor Yellow
  }
  "status" {
    foreach ($t in $Tasks) {
      $info = Get-ScheduledTask -TaskName $t -ErrorAction SilentlyContinue
      if ($info) {
        Write-Host ("{0,-28} Estado: {1}" -f $t, $info.State)
      } else {
        Write-Host ("{0,-28} No instalado" -f $t) -ForegroundColor Red
      }
    }
    Write-Host ""
    try {
      $h1 = Invoke-RestMethod -Uri "http://127.0.0.1:4000/api/health" -TimeoutSec 3
      Write-Host "Home Server (4000): ACTIVO" -ForegroundColor Green
    } catch {
      Write-Host "Home Server (4000): INACTIVO" -ForegroundColor Red
    }
    try {
      $h2 = Invoke-RestMethod -Uri "http://127.0.0.1:5000/health" -TimeoutSec 3
      Write-Host ("Whisper GPU (5000): ACTIVO ({0} / {1})" -f $h2.model, $h2.device) -ForegroundColor Green
    } catch {
      Write-Host "Whisper GPU (5000): INACTIVO" -ForegroundColor Red
    }
  }
}
