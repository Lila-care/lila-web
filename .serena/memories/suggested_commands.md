# suggested_commands

- `yarn dev` — Vite con HMR en :5173. `yarn build` — `tsc -b` + build de producción. `yarn preview` — sirve `dist/`.
- `yarn type-check` (`tsc -b --noEmit`) · `yarn lint` (ESLint). El script se llama `type-check`; el contrato de Savia pide `typecheck`.
- `yarn test:e2e [archivo] [-g "nombre"]` — Playwright; levanta el servidor de desarrollo solo (contra `http://localhost:5173`, o `PLAYWRIGHT_BASE_URL` si está definida): no asumir uno ya corriendo.
- Instalar dependencias necesita `NODE_AUTH_TOKEN` con permiso `read:packages` de GitHub Packages (`.npmrc` lo lee desde el arranque de `yarn`, no solo en `install`); en CI es el secret `GH_PACKAGES_READ_TOKEN`.
- Variables (solo nombres): `VITE_API_URL`, `VITE_AUTH_DOMAIN`, `VITE_CLIENT_ID`, `VITE_COGNITO_CLIENT_ID`, `VITE_REDIRECT_URI`, `VITE_WOMPI_PUBLIC_KEY`.
