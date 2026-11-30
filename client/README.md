# NEXORA · Cliente web

Frontend de NEXORA construido con React 19, Vite, Tailwind CSS 4 y React Router. Consume la API del directorio `server`.

## Requisitos

- Node.js 20 o superior
- El backend de `server` en ejecución (por defecto en `http://localhost:3000`)

## Comandos

| Comando | Descripción |
| --- | --- |
| `npm install` | Instala las dependencias |
| `npm run dev` | Inicia Vite en modo desarrollo (`http://localhost:5173`) |
| `npm run build` | Genera la versión de producción en `dist/` |
| `npm run preview` | Sirve localmente la versión generada |
| `npm run lint` | Revisa el código con ESLint |
| `npm test` | Ejecuta las pruebas unitarias con Jest |
| `npm run test:e2e` | Ejecuta el flujo E2E con Playwright (ver [E2E.md](E2E.md)) |

## Estructura

```
src/
├── components/   Sidebar, Topbar y otros componentes compartidos
├── context/      AuthContext y AlertasGerencialesContext
├── layouts/      DashboardLayout
├── pages/        Una página por módulo (CRM, Ventas, Finanzas, Logística, ...)
├── router/       AppRouter con las rutas protegidas
├── services/     Cliente HTTP hacia la API (api.js)
└── utils/        Utilidades, como el control de permisos por rol
```

Las pruebas unitarias viven junto al código (`*.test.js`) y las E2E en `e2e/`.
