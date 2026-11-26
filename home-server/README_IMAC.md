# SynorCloud Home Server (Fase 2)

Servidor backend portátil (Windows / macOS iMac) con:
- **SQLite integrado** (`node:sqlite`, sin dependencias nativas C++, 100% compatible entre Windows y macOS).
- **API REST** (`Express + JWT + bcryptjs`) para usuarios (`admin` / `client`) y noticias bilingües (`es` / `en`).
- **Servidor MCP** (`src/mcp-server.js`) para que tus agentes de IA lean, creen, actualicen y eliminen noticias directamente en la base de datos.

---

## 1. Pruebas locales (ahora en Windows)

En una terminal dentro de `home-server/`:
```bash
cd C:\Users\DESARROLLO\Documents\SynorCloud\home-server
npm run dev
```
El servidor quedará escuchando en `http://localhost:4000`.

En otra terminal, inicia el frontend desde la raíz `SynorCloud/`:
```bash
cd C:\Users\DESARROLLO\Documents\SynorCloud
npm run dev
```
El archivo `.env` de la raíz ya apunta a `VITE_API_BASE_URL=http://localhost:4000`.

### Endpoints disponibles
- `GET /api/health` — Estado del servidor.
- `GET /api/news` — Lista pública de noticias.
- `POST /api/news` — Crear/actualizar noticia (requiere `Authorization: Bearer <JWT_ADMIN>` o `X-Agent-Key: <AGENT_API_KEY>`).
- `DELETE /api/news/:id` — Eliminar noticia (requiere Admin JWT o `X-Agent-Key`).
- `POST /api/auth/register` — Registro de clientes (rol `client`).
- `POST /api/auth/login` — Inicio de sesión (devuelve `user` + `token` JWT).
- `GET /api/auth/me` — Datos del usuario autenticado.

---

## 2. Migración y despliegue en el iMac

1. **Requisitos en el iMac**:
   - **Node.js 22.5+** (recomendado Node 24/26 LTS para soporte nativo de `node:sqlite`).
   - Copia la carpeta `home-server/` al iMac (o clona el repo) y ejecuta:
     ```bash
     cd home-server
     npm install
     cp .env.example .env
     ```
2. **Configura `.env` en el iMac**:
   - Cambia `JWT_SECRET`, `AGENT_API_KEY` y `ADMIN_PASSWORD` por claves seguras.
   - Agrega la URL de tu GitHub Pages en `CORS_ORIGINS`:
     ```env
     CORS_ORIGINS=https://tu-usuario.github.io,https://tudominio.com
     ```
3. **Mantener el servidor encendido 24/7 en el iMac**:
   ```bash
   npm install -g pm2
   pm2 start src/server.js --name synorcloud-api
   pm2 save
   pm2 startup
   ```
4. **Exponer por HTTPS sin abrir puertos del router (Cloudflare Tunnel)**:
   ```bash
   brew install cloudflared
   cloudflared tunnel login
   cloudflared tunnel create synorcloud-api
   # Apunta https://api.tudominio.com -> http://localhost:4000
   ```
5. **Conectar GitHub Pages con el iMac**:
   - En el `.env` de producción del frontend (o secret de GitHub Actions), define:
     ```env
     VITE_API_BASE_URL=https://api.tudominio.com
     ```

---

## 3. Conectar tu PC de Agentes de IA (MCP)

### Opción A: Vía MCP (`stdio`)
Configura tu cliente MCP apuntando a:
```json
{
  "mcpServers": {
    "synorcloud-news": {
      "command": "node",
      "args": ["/ruta/en/imac/home-server/src/mcp-server.js"]
    }
  }
}
```
Herramientas expuestas: `list_news`, `create_or_update_news`, `delete_news`.

### Opción B: Vía HTTP desde el otro PC
Tus agentes pueden publicar directo haciendo `POST https://api.tudominio.com/api/news` con el header:
`X-Agent-Key: <tu_AGENT_API_KEY>`
