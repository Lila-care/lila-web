# task_completion

Una tarea con cambios de código está lista solo si:
1. `yarn type-check` sin errores.
2. `yarn lint` sin errores.
3. `yarn test:e2e` de los specs tocados en verde; una pantalla o flujo nuevo trae su spec en `e2e/` (no hay tests unitarios), con la API mockeada.
4. Si cambió un endpoint que consume: la interfaz de `src/api/*.ts` sigue siendo copia exacta del DTO de `ms-lila` (cambiar los dos repos juntos cuando el contrato cambia).
5. Si cambió una ruta, variable de entorno o regla de despliegue: actualizar la sección de `CLAUDE.md`.
6. `git add` de los cambios; no commitear sin pedido explícito. PR hacia `main` desde una rama creada sobre `main` actualizado; el label `staging` hace force-push de la rama del PR sobre la rama `staging` (único espacio compartido, `staging.lilacareapp.com`): rebasear sobre `main` antes de etiquetar y mirar qué había antes en staging.
