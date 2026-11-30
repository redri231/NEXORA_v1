# NEXORA · API (servidor)

API REST de NEXORA construida con Express 5, PostgreSQL (`pg`), Zod para validación y pino para logs.

## Configuración

Copia `.env.example` como `.env` y completa los valores. Las variables principales:

| Variable | Descripción |
| --- | --- |
| `DATABASE_URL` | Cadena de conexión a PostgreSQL |
| `DB_SSL` | `true` para conexiones cifradas (por ejemplo, Render) |
| `PORT` | Puerto de la API (3000 por defecto) |
| `AUTH_SECRET` | Secreto de firma de sesiones, mínimo 32 caracteres |
| `FRONTEND_URL` | Origen permitido por CORS |
| `LOG_LEVEL` | Nivel de logs de pino |
| `INITIAL_ADMIN_*` | Datos de la primera cuenta Administrador |

## Comandos

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia la API con nodemon |
| `npm start` | Inicia la API en modo producción |
| `npm run crear-admin-inicial` | Crea la primera cuenta si la tabla `usuario` está vacía |
| `npm run test:unit` | Pruebas unitarias (no necesitan base de datos) |
| `npm run test:integration` | Pruebas de integración de rutas |

## Estructura

```
src/
├── config/       Conexión a PostgreSQL y logger
├── controllers/  Reciben la solicitud y llaman al servicio
├── dto/          Dan forma a las respuestas
├── jobs/         Tareas programadas con node-cron (zona America/Lima)
├── middleware/   Autenticación, roles, validación y bitácora
├── models/       Consultas SQL
├── routes/       Definición de rutas por módulo
├── services/     Lógica de negocio
├── utils/        Utilidades, como la exportación a Excel
└── validators/   Esquemas Zod
```

## Rutas

Todas las rutas, salvo `/api/health` y `/api/auth`, requieren sesión activa. La mayoría además se restringe por módulo según el rol del usuario.

| Ruta base | Módulo |
| --- | --- |
| `GET /api/health` | Estado de la API y de PostgreSQL |
| `/api/auth` | Inicio y cierre de sesión |
| `/api/dashboard` | Panel principal |
| `/api/usuarios` | Usuarios |
| `/api/crm` | Clientes, leads, oportunidades y seguimientos |
| `/api/cotizaciones` | Cotizaciones |
| `/api/ventas` | Ventas |
| `/api/campanias` | Campañas |
| `/api/proyectos` | Proyectos |
| `/api/tareas` | Tareas |
| `/api/produccion` | Producción |
| `/api/logistica` | Logística |
| `/api/finanzas` | Finanzas |
| `/api/pagos` | Pagos |
| `/api/direccion` | Dirección |
| `/api/reportes` | Reportes |
| `/api/notificaciones` | Notificaciones |
| `/api/configuracion` | Configuración |

La colección de Postman `postman/Nexora_API_Tests.json` contiene ejemplos de solicitudes.
