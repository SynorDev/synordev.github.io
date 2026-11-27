# Gestión de Servicios en Windows (Home Server + Whisper GPU)

Estos scripts registran `home-server` y `home-workstation/whisper` en el **Programador de Tareas de Windows** para que arranquen automáticamente en segundo plano al iniciar sesión, con reinicio automático si fallan.

## 1. Instalar el arranque automático (una sola vez)
```powershell
cd C:\Users\DESARROLLO\Documents\SynorCloud
powershell -ExecutionPolicy Bypass -File .\scripts\install-services.ps1
```

## 2. Comandos diarios (prender, apagar, desactivar)
- **Iniciar ambos servicios ahora**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\services-control.ps1 start
  ```
- **Ver estado (puerto 4000 y puerto 5000)**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\services-control.ps1 status
  ```
- **Detener ambos servicios (sin quitar el auto-inicio)**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\services-control.ps1 stop
  ```
- **Reiniciar ambos servicios**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\services-control.ps1 restart
  ```
- **Desactivar completamente (detiene y apaga el auto-inicio)**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\services-control.ps1 disable
  ```
- **Volver a activar el auto-inicio**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\services-control.ps1 enable
  ```

## 3. Logs
- `home-server\logs\server.log`
- `home-workstation\whisper\logs\whisper.log`
