# Sorteos

El módulo "Sorteos" sirve para hacer rifas con una ruleta: se anotan los nombres de las personas que participan, aparecen en la ruleta y un giro al azar elige quién gana. Los sorteos se guardan solo en este dispositivo (no en el servidor), así que funcionan sin conexión y no se ven en otros dispositivos. Se entra desde el menú (Sorteos › Lista de sorteos y Nuevo sorteo, también en el menú angosto) y el buscador rápido.

## Qué tiene

- **Lista de sorteos** (`/sorteos`): título con "N sorteos · guardados solo en este dispositivo" y el botón "Nuevo sorteo". Una fila por sorteo, el más nuevo primero, con nombre, premio (si tiene), "N participantes" y "Último ganador" (si hay). Cada fila abre el sorteo y tiene "Eliminar" (en el celular solo el ícono). Sin sorteos: "Todavía no hay sorteos. Crea el primero.".
- **Nuevo sorteo** (`/sorteos/nuevo`): "Nombre del sorteo" (obligatorio, hasta 60 caracteres) y "Premio" (opcional, hasta 120), con "Crear sorteo" y "Volver".
- **Sorteo** (`/sorteos/:id`): "Volver", el nombre y el premio; la ruleta con su flecha arriba y el botón "Girar"; la tarjeta "Participantes" con el campo "Nombre", "Agregar", "Pegar lista", el total y la lista con "Quitar" en cada fila; y la tarjeta "Ganadores" con fecha y hora de cada giro.
- Un sorteo que no está en este dispositivo muestra "Sorteo no encontrado" con "Ir a la lista de sorteos".
- Si el almacenamiento del dispositivo falla, se ve en la página "No se pudo guardar en este dispositivo." (los cambios duran solo esta visita) o "No se pudieron leer los sorteos guardados en este dispositivo.".

## Cómo funciona

- **Participantes**: Enter o "Agregar" suman el nombre y el cursor queda en el campo para el siguiente. "Pegar lista" abre un diálogo para escribir o pegar un nombre por línea; las líneas vacías no cuentan y los espacios sobrantes se quitan. Un nombre de más de 60 caracteres en la lista pide acortarlo.
- **Nombres repetidos**: se permiten (más entradas, más posibilidades de ganar). Al escribir un nombre que ya está (sin importar mayúsculas, tildes ni espacios) se avisa bajo el campo, y las filas repetidas llevan "Repetido".
- **Ruleta**: un sector por entrada, con colores alternados del tema (coral, turquesa suave y plata) sin que dos vecinos se repitan. Hasta 24 entradas los nombres van dentro de los sectores; con más, solo colores y el nombre que queda bajo la flecha se muestra debajo de la ruleta.
- **Girar**: necesita al menos dos entradas. El ganador se elige primero con el azar seguro del navegador (`crypto.getRandomValues`, sin sesgo) y la animación solo llega a él: unos 5 segundos, de 5 a 8 vueltas, frenando al final, y la flecha cae dentro del sector ganador, lejos de sus bordes. Cada giro sigue desde donde quedó el anterior. Con movimiento reducido el resultado se muestra de inmediato. Mientras gira no se puede agregar ni quitar.
- **Resultado**: el diálogo "¡Ganó …!" con el premio (si hay), "Listo" y "Quitar y girar otra vez" (quita esa entrada y gira de nuevo; solo si quedan al menos dos). Cada ganador se guarda en "Ganadores". Los lectores de pantalla oyen "Girando la ruleta…" y luego "Ganó …".
- **Eliminar**: pide confirmar "¿Eliminar este sorteo?" y avisa que se borra de este dispositivo, con sus participantes y ganadores.

## Datos

| Tema | Detalle |
|------|---------|
| Dónde | `localStorage`, clave `joselin:raffles`, con la forma `{ version: 1, raffles: Raffle[] }`; nada va a Supabase y no hay migración |
| Lectura | Validada con zod al leer; si no se entiende o el almacenamiento está bloqueado, la lista queda vacía y se muestra el aviso |
| Escritura | Cada cambio guarda la lista completa; si falla, el cambio vale solo para esta visita |
| Sincronía | `useSyncExternalStore` con el evento `storage`, así otra pestaña ve los cambios |
| Ids | `crypto.randomUUID()` |

## Mejoras propuestas

| # | Prioridad | Problema | Propuesta |
|---|-----------|----------|-----------|
| 1 | Media | Los sorteos se pierden si se borran los datos del navegador o se cambia de dispositivo | Exportar e importar un sorteo, o guardarlo en Supabase |
| 2 | Baja | No se pueden cambiar el nombre ni el premio de un sorteo | Un formulario de edición |
| 3 | Baja | No se puede deshacer "Quitar" | Un aviso con "Deshacer" |
| 4 | Baja | No se pueden elegir participantes desde Clientes | Agregar clientes a la ruleta desde su lista |

## Archivos

| Parte | Archivo |
|-------|---------|
| Páginas | `src/pages/RaffleListPage.tsx`, `src/pages/NewRafflePage.tsx`, `src/pages/RafflePage.tsx` |
| Ruleta | `src/components/RaffleWheel.tsx`, `src/lib/wheel.ts` (sector bajo la flecha y giro de llegada) |
| Participantes y resultado | `src/components/RaffleParticipants.tsx`, `src/components/RaffleWinnerDialog.tsx` |
| Azar | `src/lib/random.ts` |
| Almacenamiento | `src/lib/raffleStorage.ts`, `src/hooks/useRaffles.ts`, `src/components/RaffleStorageAlert.tsx` |
| Formulario y tipos | `src/lib/raffleSchema.ts`, `src/types/raffle.ts` |
