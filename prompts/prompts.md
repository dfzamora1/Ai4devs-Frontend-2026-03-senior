# Prompts de la funcionalidad Position

Este archivo registra los prompts utilizados para analizar, disenar, implementar y validar la nueva vista de proceso de una posicion.

## 1. Analisis inicial del repositorio

```text
Analiza completamente este repositorio frontend.

Necesito que identifiques:

- stack tecnologico
- framework frontend
- sistema de rutas
- manejo de estado
- librerias UI
- estructura de carpetas
- patron arquitectonico
- manejo de APIs
- sistema de estilos
- componentes reutilizables existentes
- si ya existe drag & drop
- como estan construidas las paginas actuales

NO implementes nada todavia.

Quiero un resumen tecnico del proyecto y una propuesta de donde deberia
implementarse la nueva vista "position" para mantener consistencia
arquitectonica.
```

## 2. Diseno tecnico de la vista

```text
Ahora disena tecnicamente la implementacion de la nueva vista "position".

Requerimientos:

- ruta /positions/:id
- vista tipo kanban
- columnas dinamicas segun interviewFlow
- candidatos agrupados por currentInterviewStep
- drag & drop
- persistencia via PUT /candidates/:id/stage
- responsive mobile
- reutilizar arquitectura existente

NO implementes todavia.

Quiero:

- listado de archivos a crear/modificar
- componentes nuevos
- hooks necesarios
- servicios API necesarios
- tipos/interfaces
- flujo de datos
- estrategia de drag & drop
- posibles riesgos tecnicos
```

## 3. Implementacion inicial de PositionPage

```text
Implementa unicamente:

- ruta /positions/:id
- navegacion desde el boton "Ver proceso"
- estructura inicial vacia de la pagina PositionPage
- boton volver
- carga inicial del titulo usando GET /positions/:id/interviewFlow

NO implementes todavia columnas ni drag & drop.
```

## 4. Drag & drop y persistencia

```text
Implementa drag & drop para mover candidatos entre columnas.

Requisitos:

- usar la libreria mas consistente con el proyecto
- actualizar UI optimistamente
- persistir mediante PUT /candidates/:id/stage
- rollback visual si falla el API
- feedback visual durante drag

No refactorices arquitectura existente innecesariamente.
```

## 5. Mejoras visuales y responsive

```text
Mejora la experiencia visual y responsive.

Agregar:

- loading states
- empty states
- manejo visual de errores
- columnas verticales en movil
- mejorar spacing y consistencia visual

Mantener coherencia con el diseno actual del proyecto.
```

## 6. Documentacion de implementacion

```text
Genera el archivo:

/prompts/prompts-iniciales.md

Debe incluir:

- prompts utilizados
- decisiones tecnicas
- arquitectura implementada
- librerias usadas
- problemas encontrados
- solucion aplicada
```

## 7. Ajuste de documentacion

```text
Por favor retirar esta parte del archivo anterior:

Tambien documente que la solicitud posterior de retirar Kanban y drag & drop
fue interrumpida antes de ejecutarse, por lo que la documentacion corresponde
a la implementacion actualmente presente en el repositorio.
```

## 8. Revision integral del feature

```text
Haz una revision completa del feature implementado.

Verifica:

- errores TypeScript
- lint
- imports no usados
- consistencia arquitectonica
- posibles bugs
- problemas responsive
- edge cases
- posibles errores de drag & drop
- llamadas API incorrectas

Corrige todo lo necesario.
```

## 9. Validacion de ejecucion

```text
Ejecuta el proyecto para validar que todo esta ejecutando como debe ser.
```

## 10. Ejecucion local para validacion visual

```text
Ejecutemos el proyecto en local para poder el front funcionando y validar que
todo esta operando de acuerdo al requerimiento.
```

## 11. Registro final de prompts

```text
Anade un archivo prompts.md en el directorio prompts donde agregues los prompts
que hemos usado para la implementacion de este nueva funcionalidad.
```
