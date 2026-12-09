# tech_stack

- React `^18.3.1` + TypeScript + Vite (SPA, sin SSR). Router: **wouter** `^3.7`. Estilos: Tailwind v4 (`@tailwindcss/vite`).
- UI: `@lila-care/design-system` `^0.4.1` (repo `Lila-care/lila-design-system`, publicado en GitHub Packages); sin copias locales de shadcn.
- Datos: `fetch` propio (`authFetch`), sin React Query/SWR ni librerías de formularios o estado.
- Tests: Playwright `^1.61` únicamente (`e2e/*.spec.ts`, el servidor de desarrollo lo levanta `playwright.config.ts`); no hay runner de tests unitarios.
- Lint: ESLint con flat config (`eslint.config.js`). Husky en pre-commit. Renovate (`renovate.json`) para dependencias.
- Gestor: **yarn 1** (`yarn.lock`); no hay `packageManager` ni otros lockfiles.
- Despliegue: AWS Amplify, que solo construye al empujar a la rama `staging` (`staging.lilacareapp.com`). El label `staging` en un PR dispara `deploy-staging.yml`: corre `yarn test:e2e` y luego **hace force-push de la rama del PR sobre `staging`** y espera el build de Amplify; `staging` es un único espacio compartido y el force-push pisa lo que hubiera. `check-staging-drift.yml` vigila que staging no quede atrás de `main`; `auto-update-open-prs.yml` actualiza PRs abiertos. El workflow comenta que no hay entorno de preview por PR.
- Pagos: Wompi (checkout en COP); la llave pública va en `VITE_WOMPI_PUBLIC_KEY` y la de integridad se nombra `WOMPI_INTEGRITY_KEY` (ver `CLAUDE.md` para dónde se usa).
