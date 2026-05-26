# Prompts iniciales y decisiones de implementación

## Contexto

Este documento resume los prompts trabajados durante la evolución de la vista de posiciones y el estado actualmente implementado en el repositorio.

## Prompts utilizados

1. Análisis inicial del repositorio frontend:
   - Identificar stack tecnológico, framework, rutas, estado, librerías UI, estructura de carpetas, patrón arquitectónico, manejo de APIs, estilos, componentes reutilizables y existencia de drag & drop.
   - Proponer dónde implementar la nueva vista `position` sin realizar cambios.

2. Diseño técnico de la vista `position`:
   - Diseñar `/positions/:id` como vista Kanban.
   - Considerar columnas dinámicas según `interviewFlow`, candidatos agrupados por etapa, drag & drop, persistencia, responsive y reutilización de la arquitectura existente.
   - Entregar archivos, componentes, hooks, servicios, tipos, flujo de datos, estrategia DnD y riesgos, sin implementación.

3. Implementación inicial de navegación y página:
   - Añadir ruta `/positions/:id`.
   - Navegar desde el botón `Ver proceso`.
   - Crear estructura inicial de `PositionPage`.
   - Añadir botón volver.
   - Cargar el título mediante `GET /positions/:id/interviewFlow`.

4. Implementación de drag & drop:
   - Permitir mover candidatos entre columnas.
   - Usar una librería consistente con el proyecto.
   - Actualizar UI optimistamente.
   - Persistir mediante `PUT /candidates/:id/stage`.
   - Restaurar el estado visual si falla la API.
   - Mostrar feedback durante el arrastre.

5. Mejora visual y responsive:
   - Añadir estados de carga, vacío y error.
   - Mostrar columnas verticales en móvil.
   - Mejorar espaciado y consistencia visual, conservando el diseño actual.

## Decisiones técnicas

- Se mantuvo el patrón actual del frontend: componentes React dentro de `frontend/src/components`, routing central en `App.js` y estilos Bootstrap complementados con CSS local.
- La ruta de detalle se definió como `/positions/:id`, coherente con la pantalla de listado `/positions`.
- Se asignaron IDs a las posiciones mock del listado para habilitar la navegación al detalle mientras no exista un endpoint de listado real.
- Se agregó el montaje backend `/positions` para soportar el endpoint requerido `GET /positions/:id/interviewFlow`, preservando el montaje existente `/position`.
- La vista obtiene el flujo de entrevistas y los candidatos en paralelo para construir el tablero:
  - `GET /positions/:id/interviewFlow`
  - `GET /positions/:id/candidates`
- Se incorporó `currentInterviewStepId` en la respuesta de candidatos, ya que el nombre de la etapa no es una clave estable para agrupar o actualizar candidatos.
- El movimiento entre columnas utiliza actualización optimista: la tarjeta cambia de columna inmediatamente y se revierte si la persistencia falla.
- Se mantuvieron componentes internos pequeños en `PositionPage.tsx` (`CandidateCard` y `KanbanColumn`) para limitar el cambio arquitectónico y no introducir una refactorización mayor.

## Arquitectura implementada

### Frontend

| Archivo | Responsabilidad |
| --- | --- |
| `frontend/src/App.js` | Registro de la ruta `/positions/:id`. |
| `frontend/src/components/Positions.tsx` | Navegación desde `Ver proceso` hacia el detalle de posición. |
| `frontend/src/components/PositionPage.tsx` | Carga de datos, estados visuales, columnas del flujo, tarjetas, drag & drop, persistencia optimista y rollback. |
| `frontend/src/components/PositionPage.css` | Layout del tablero, feedback visual y responsive móvil. |

### Backend

| Archivo | Responsabilidad |
| --- | --- |
| `backend/src/index.ts` | Montaje de rutas bajo `/positions`. |
| `backend/src/routes/positionRoutes.ts` | Endpoint de flujo `/:id/interviewFlow`. |
| `backend/src/routes/candidateRoutes.ts` | Endpoint `PUT /:id/stage` para persistir cambios de etapa. |
| `backend/src/application/services/positionService.ts` | Inclusión de `currentInterviewStepId` en candidatos devueltos por posición. |

### Flujo implementado

1. El usuario abre `/positions` y selecciona `Ver proceso`.
2. La aplicación navega a `/positions/:id`.
3. `PositionPage` consulta el título, las etapas del flujo y los candidatos.
4. Las columnas se ordenan mediante `orderIndex`.
5. Los candidatos se agrupan por `currentInterviewStepId`.
6. Al arrastrar una tarjeta a otra columna, la UI se actualiza inmediatamente.
7. Se envía `PUT /candidates/:id/stage` con `applicationId` y la etapa destino.
8. Si la petición falla, la tarjeta vuelve a su etapa anterior y se informa el error.

## Librerías usadas

| Librería | Uso |
| --- | --- |
| `react` | Componentes y estado local (`useState`, `useEffect`, `useMemo`, `useCallback`). |
| `react-router-dom` | Ruta dinámica, navegación y lectura del parámetro `id`. |
| `react-bootstrap` | Contenedores, tarjetas, botones, alertas, badges y spinners. |
| `bootstrap` | Estilos base coherentes con el frontend existente. |
| `@dnd-kit/core` | Contexto drag & drop, tarjetas arrastrables, columnas receptoras, overlay y sensores de puntero/teclado. |

Se eligió `@dnd-kit/core` porque ofrece una API React basada en hooks, es compatible con el enfoque existente del proyecto y evita usar `react-beautiful-dnd`, proyecto archivado.

## Problemas encontrados

| Problema | Impacto |
| --- | --- |
| El frontend no tenía una ruta de detalle para posición. | No era posible abrir el proceso de una posición. |
| `Positions.tsx` utilizaba mocks sin identificadores. | El botón `Ver proceso` no podía construir una URL de detalle. |
| El backend exponía `/position/:id/interviewflow`, mientras el requerimiento pedía `/positions/:id/interviewFlow`. | La carga solicitada por la nueva página no coincidía con el contrato disponible. |
| La API de candidatos devolvía el nombre de etapa, pero no su ID. | No era seguro agrupar candidatos ni persistir un movimiento entre columnas. |
| No existía `PUT /candidates/:id/stage`. | No había endpoint con la URL requerida para persistir el drag & drop. |
| El build frontend detectó incompatibilidad TypeScript usando `Button as={Link}`. | La compilación fallaba en `PositionPage`. |
| El build backend ya tenía errores TypeScript en `Candidate.ts`. | La validación completa del backend continúa bloqueada por código previo no relacionado. |
| La pantalla inicial carecía de estados visuales completos. | La experiencia durante carga, errores o datos vacíos era poco clara. |

## Solución aplicada

- Se registró `/positions/:id` y se conectó el botón `Ver proceso` mediante `Link`.
- Se creó `PositionPage` con botón volver y carga inicial de datos de posición.
- Se habilitó el endpoint plural `/positions/:id/interviewFlow` en backend.
- Se implementó el tablero dinámico según las etapas obtenidas del `interviewFlow`.
- Se añadió `@dnd-kit/core` para el drag & drop.
- Se agregó `currentInterviewStepId` a la respuesta de candidatos.
- Se expuso `PUT /candidates/:id/stage`, reutilizando el controller existente de actualización de etapa.
- Se implementó movimiento optimista, bloqueo visual temporal de la tarjeta, rollback y alerta ante error.
- Se validó en backend que la etapa destino pertenezca al flujo de entrevista de la posición.
- Se cancelan las cargas pendientes de la página al navegar o reintentar para evitar actualizaciones tardías.
- Los candidatos asociados a etapas inexistentes se muestran en un bloque recuperable en lugar de quedar ocultos.
- Se corrigió el enlace tipado envolviendo `Button` con `Link`, siguiendo el patrón ya utilizado en el dashboard.
- Se añadieron estados visuales de carga, error recuperable, flujo vacío, columnas vacías y posición sin candidatos.
- Se adaptó el layout para apilar columnas verticalmente en pantallas móviles.

## Validación realizada

- El build del frontend fue ejecutado correctamente después de los cambios.
- El build del backend fue ejecutado correctamente después de corregir la referencia al error de inicialización de Prisma.
- Las cuatro suites de tests del backend fueron ejecutadas correctamente.
