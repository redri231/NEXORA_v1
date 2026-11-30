# Cómo contribuir a NEXORA

## Flujo de ramas

1. Actualiza `main` antes de empezar:

   ```bash
   git checkout main
   git pull
   ```

2. Crea una rama para cada cambio, con un prefijo según el tipo:

   | Prefijo | Uso | Ejemplo |
   | --- | --- | --- |
   | `feature/` | Funcionalidad nueva | `feature/reporte-ventas-mensual` |
   | `fix/` | Corrección de errores | `fix/login-sesion-expirada` |
   | `docs/` | Documentación | `docs/manual-crm` |
   | `test/` | Pruebas | `test/pagos-service` |
   | `chore/` | Mantenimiento, configuración | `chore/actualizar-dependencias` |
   | `ci/` | GitHub Actions | `ci/pruebas-e2e` |

   ```bash
   git checkout -b feature/nombre-corto
   ```

3. Haz commits pequeños siguiendo el formato `tipo: descripción en minúsculas`:

   ```
   feat: agregar filtro por fecha en reportes
   fix: corregir cálculo de IGV en cotizaciones
   docs: explicar variables de entorno del servidor
   ```

4. Sube la rama y abre un Pull Request hacia `main`:

   ```bash
   git push -u origin feature/nombre-corto
   ```

5. Espera a que pase el workflow **Pruebas NEXORA** y a que otro integrante revise el PR antes de fusionarlo.

No subas cambios directamente a `main`.

## Antes de abrir el Pull Request

- `server`: `npm run test:unit`
- `client`: `npm test`, `npm run lint` y `npm run build`
- No subas `.env`, respaldos (`.dump`) ni la carpeta `node_modules`.
