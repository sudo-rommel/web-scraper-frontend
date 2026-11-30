# web-scraper-cirion — Frontend (`feature/sprint1-sprint5-rbac`)

Interfaz web en **React 19 + TypeScript + Vite** para la plataforma de inteligencia de precios de **Cirion Technologies**.

Esta rama (`feature/sprint1-sprint5-rbac`) mantiene el diseño dark/cyber-sharp y los paneles KPI del Dashboard e incorpora las vistas completas de:
- **Módulo de Seguridad (RBAC):** inicio de sesión (`/login`), protección de rutas, barra superior con rol validado en tiempo real cada 8 segundos contra la tabla `users`, y panel de administración de usuarios/roles (`/settings`).
- **Sprint 1 (Scraping & Auditoría):** programación de frecuencias por proveedor y botón *Escanear ahora* (`/vendors`), escaneo manual individual por producto (`/products`), fichas enriquecidas con miniatura/stock/garantía y monitor de cola en vivo (`/`), y panel paginado de auditoría `scraping_logs` con diagnóstico de errores HTTP/WAF (`/metrics`).
- **Sprint 5 (Alertas & Notificaciones en Tiempo Real):** gestión completa de reglas, Snooze, simulación de disparo en vivo (*Happy Path*), vista previa de plantilla HTML corporativa, pruebas de Telegram/Email, histórico de 30 días (`/alerts`) y **campana de notificaciones en tiempo real vía SSE** en el layout global.

---

## Requisitos Previos

- **Git**
- **Node.js 20+** (incluye `npm`)
- **Backend corriendo** en `http://127.0.0.1:8000` (desde la rama `feature/sprint1-sprint5-rbac` de `web-scraper-backend`).

---

## Paso a Paso para Ejecutar Localmente (desde cero)

### 1. Clonar la rama del proyecto
```powershell
git clone -b feature/sprint1-sprint5-rbac https://github.com/Edudev2004/web-scraper-frontend.git
cd web-scraper-frontend
```

*(Si ya tenías el repositorio clonado, ejecuta `git fetch origin` y luego `git checkout feature/sprint1-sprint5-rbac`.)*

### 2. Configurar variables de entorno (`.env`)
```powershell
copy .env.example .env
```

Verifica que `.env` apunte a tu backend local (o a la URL de despliegue):
```env
VITE_API_URL=http://127.0.0.1:8000/api
```

### 3. Instalar dependencias y levantar el servidor de desarrollo
```powershell
npm install
npm run dev
```

Abre en tu navegador: **`http://localhost:5173`**

---

## Scripts Disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo Vite con HMR (`http://localhost:5173`) |
| `npm run build` | Ejecuta verificación estricta de TypeScript (`tsc -b`) y compilación de producción (`vite build`) |
| `npm run preview` | Previsualiza localmente la build de producción |
| `npm run lint` | Ejecuta el linter (`oxlint`) |

---

## Rutas y Permisos por Rol (RBAC)

Al abrir `http://localhost:5173`, el sistema redirige a `/login`. En la pantalla de acceso puedes usar el formulario o los accesos rápidos de demostración:

| Rol | Usuario | Contraseña | Capacidades en la interfaz |
|---|---|---|---|
| **ADMIN** | `admin` | `Admin123!` | Acceso total: gestiona usuarios y cambia roles en vivo en `/settings`, configura frecuencias y pausa proveedores en `/vendors`, ejecuta scrapers y administra alertas |
| **ANALYST** | `analista` | `Analista123!` | Ejecuta escaneos manuales, gestiona productos en `/products` y crea/prueba/silencia reglas en `/alerts`. No puede gestionar usuarios ni pausar proveedores |
| **VIEWER** | `viewer` | `Viewer123!` | Solo lectura en Dashboard (`/`), `/products`, `/vendors`, `/alerts` y `/metrics`. Acciones de escritura y disparo de scraping bloqueadas |

### Vistas implementadas
- `/login` — Inicio de sesión JWT + selector rápido de roles demo.
- `/` — **Monitor Central:** KPIs, estado de la cola asíncrona, tabla de objetivos y ofertas enriquecidas con miniatura, stock, garantía y conversor `USD`/`PEN`.
- `/products` — **Términos & Objetivos:** CRUD de productos/marcas/categorías + botón *Escanear* por producto individual.
- `/vendors` — **Proveedores:** selector de intervalo (`APScheduler`), próximo escaneo previsto, activar/pausar proveedor y *Escanear ahora*.
- `/alerts` — **Alertas & Reglas:** CRUD de reglas, Snooze (`24h`/`7d`/`indefinite`), *Probar Disparo en Vivo*, vista previa HTML de correo, pruebas de Telegram/Email e histórico de 30 días.
- `/metrics` — **Rendimiento & Logs:** KPIs de salud, cola de jobs con consola de eventos y tabla paginada de `scraping_logs` con diagnóstico de errores.
- `/settings` — **Seguridad, Roles & Configuración:** administración de la tabla `users` en tiempo real, matriz de permisos y preferencias personales de Telegram/Email.

---

## Flujo Rápido de Demostración (Exposición)

1. **Roles en tiempo real:** inicia sesión como `admin` en una ventana y como `viewer` en incógnito. Desde `admin` en `/settings`, cambia el rol de `viewer` a `ANALYST` y observa cómo en pocos segundos los permisos se actualizan en la ventana de incógnito sin cerrar sesión.
2. **Sprint 1 (Scraping):** en `/vendors` ajusta la frecuencia y presiona **Escanear ahora**; luego revisa la cola y logs paginados en `/metrics`.
3. **Sprint 5 (Happy Path de Alertas):** en `/alerts` crea una regla (ej. *Precio menor a `$3,000`*), haz clic en **Probar Disparo en Vivo** con `$2,750` y verifica la notificación instantánea en la campana superior (SSE), la vista previa HTML del correo y los despachos registrados en el histórico de 30 días.
