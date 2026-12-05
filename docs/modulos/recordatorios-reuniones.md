# Recordatorios › Reuniones

La página de reuniones (`/recordatorios/reuniones`) muestra las reuniones de la dueña: primero las próximas, de la más cercana a la más lejana, y debajo las pasadas. Desde aquí se crea una reunión (`/recordatorios/reuniones/nueva`), se abre cada una para editarla (`/recordatorios/reuniones/:id`) y se elimina. Se llega desde el menú (Recordatorios), el buscador rápido, las notificaciones y la tarjeta "Reuniones hoy" del inicio.

## Qué tiene

### Encabezado

- Título "Reuniones" y debajo "N reuniones próximas" ("1 reunión próxima" si hay una).
- Botón "Nueva reunión". En el celular ocupa todo el ancho.
- Sin conexión aparece el aviso "Sin conexión. No se pueden guardar cambios." y la lista ya cargada sigue visible.

### Secciones

Dos tarjetas con borde, cada una con su título y la cantidad entre paréntesis:

| Sección | Qué muestra | Orden |
|---------|-------------|-------|
| Próximas (N) | Reuniones cuya fecha y hora todavía no llegan | La más cercana primero |
| Pasadas (N) | Reuniones cuya fecha y hora ya pasaron. Solo aparece si hay alguna | La más reciente primero; 50 a la vez con "Mostrar más (quedan N)" |

### Cada reunión

Tabla desde 56rem de ancho (columnas Reunión y Acciones) y tarjetas más angosto, igual que la lista de clientes.

| Dato | Cómo se muestra |
|------|-----------------|
| Título | En negrita |
| Fecha y hora | "Martes 9 de diciembre · 18:30". El día de la semana no se guarda: sale de la fecha. Si no es del año actual se agrega el año ("… de 2027") |
| Marcador | "Hoy" (amarillo) si es hoy, "Mañana" (con borde) si es mañana |
| Nota | En gris, hasta dos líneas; se omite si no tiene |

"Editar" se ve siempre. "Eliminar" está en el menú "Más acciones"; sin conexión aparece deshabilitado y el menú dice "Sin conexión".

### Estados de la página

| Situación | Qué se ve |
|-----------|-----------|
| Cargando (solo la primera vez) | "Cargando reuniones…" con el ícono girando y bloques de esqueleto |
| Error al cargar | "No se pudieron cargar las reuniones." con botón "Reintentar" |
| Sin reuniones | "Todavía no hay reuniones. Agrega la primera." en la sección Próximas |
| Solo reuniones pasadas | "No tienes reuniones próximas." y debajo la sección Pasadas |

### Formulario

Título "Nueva reunión" o "Editar reunión", y un botón "Volver" abajo.

| Campo | Regla |
|-------|-------|
| Título | Obligatorio, hasta 120 caracteres ("Escribe el título.") |
| Fecha | Obligatoria ("Elige la fecha."). Debajo se lee el día de la semana de la fecha elegida. Una fecha a medio escribir dice "La fecha está incompleta. Complétala." y el año debe estar entre 2000 y 2100 |
| Hora | Obligatoria ("Elige la hora.") |
| Nota (opcional) | Hasta 1000 caracteres |

"Guardar" muestra "Guardando…" mientras guarda. Al guardar avisa "Reunión guardada" y vuelve a la lista. Salir con cambios sin guardar pregunta "¿Salir sin guardar?", igual que en los otros formularios.

## Cómo funciona

### Próximas y pasadas

Las fechas y horas se comparan con la fecha y hora local del dispositivo (Chile), como texto (`AAAA-MM-DD HH:MM`), sin pasar por UTC. Una reunión pasa a "Pasadas" cuando su fecha y hora son anteriores al momento en que se abrió la página. "Hoy" y "Mañana" usan el día local.

### Eliminar

1. Pide confirmación: "¿Eliminar esta reunión?", "«título» se borrará para siempre. No se puede deshacer.". El foco empieza en "Cancelar".
2. Sin conexión la opción está deshabilitada; si la conexión se corta con el diálogo abierto, aparece "Sin conexión. Conéctate para eliminarlo." y el botón se deshabilita.
3. Si se eliminó, avisa "Reunión eliminada", quita la fila y recarga las reuniones.
4. Si la reunión ya no existe: "Esta reunión ya no existe. Actualizamos la lista.". Si el servidor no confirma, el aviso queda hasta que se cierra y la lista se recarga.

### Notificaciones e inicio

- Las reuniones de hoy que todavía no empiezan aparecen en las notificaciones ("Reunión hoy a las 18:30").
- El inicio tiene la tarjeta "Reuniones hoy" con la misma cuenta; lleva a esta página.

## Datos

| Tema | Detalle |
|------|---------|
| Tabla | `meetings`: `title`, `meeting_date` (date), `meeting_time` (time), `note`, `created_at`, `updated_at` |
| Consulta | Todas las reuniones, ordenadas por fecha y hora; la app las separa en próximas y pasadas |
| Dónde se carga | En `AppLayout`, una sola vez, compartida con el inicio y las notificaciones |
| Recarga | Al entrar a la app, con "Reintentar", después de eliminar y al salir del formulario (sin esqueleto) |
| Edición | La reunión se lee aparte por su id (`getMeeting`) al abrir el formulario |
| Permisos | RLS activo; `authenticated` puede leer, crear, editar y eliminar; `anon` nada |
| Migración | `supabase/migrations/20261130000012_add_reminders.sql`, que se despliega junto con la app |

## Mejoras propuestas

| # | Prioridad | Problema | Propuesta |
|---|-----------|----------|-----------|
| 1 | Media | Una reunión que dura varias horas pasa a "Pasadas" apenas empieza | Agregar una duración u hora de término |
| 2 | Media | No hay aviso en el teléfono | Recordatorio en el teléfono cuando existan las notificaciones push (fuera del MVP) |
| 3 | Baja | No se puede buscar | Agregar búsqueda por título si la lista crece |
| 4 | Baja | Eliminar solo está en la lista | Agregar "Eliminar reunión" en la edición |

## Archivos

| Parte | Archivo |
|-------|---------|
| Rutas y títulos | `src/lib/routes.ts`, `src/router.tsx` |
| Lista | `src/pages/MeetingListPage.tsx`, `src/components/ReminderSection.tsx`, `src/components/ReminderTable.tsx` |
| Formulario | `src/pages/MeetingFormPage.tsx`, `src/pages/ReminderEditorPages.tsx`, `src/lib/reminderSchema.ts` |
| Fechas y estados | `src/lib/reminderStatus.ts`, `src/lib/date.ts` |
| Eliminar | `src/components/DeleteRecordDialog.tsx`, `src/components/deletion.ts` |
| Datos | `src/services/reminders.ts`, `src/types/reminder.ts`, `src/pages/AppLayout.tsx` |
| Notificaciones e inicio | `src/lib/notifications.ts`, `src/components/NotificationsMenu.tsx`, `src/pages/HomePage.tsx` |
| Base de datos | `supabase/migrations/20261130000012_add_reminders.sql` |
