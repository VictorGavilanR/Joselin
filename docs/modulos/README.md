# Documentación por módulo

Cada módulo de la app tiene su propio documento con tres partes: **qué tiene**, **cómo funciona** y **mejoras propuestas**. Sirven para entender el módulo antes de cambiarlo y para decidir qué mejorar después.

Los documentos describen el código tal como está en la rama donde se escribieron. Cuando un cambio altere el comportamiento de un módulo, actualiza su documento en el mismo commit.

## Módulos

| Sistema | Módulo | Documento | Estado |
|---------|--------|-----------|--------|
| Inventario | Lista de productos | [inventario-lista-de-productos.md](inventario-lista-de-productos.md) | Escrito |
| Inventario | Añadir y editar producto | [inventario-anadir-producto.md](inventario-anadir-producto.md) | Escrito |
| Inventario | Desactivados | — | Pendiente |
| Inventario | Categorías | [inventario-categorias.md](inventario-categorias.md) | Escrito |
| Clientes | Lista y desactivados | [clientes-lista.md](clientes-lista.md) | Escrito |
| Clientes | Añadir y editar cliente | — | Pendiente |
| Clientes | Cuenta y abonos | [clientes-cuenta.md](clientes-cuenta.md) | Escrito |
| Ventas | Lista de ventas | — | Pendiente |
| Ventas | Nueva venta | [ventas-nueva.md](ventas-nueva.md) | Escrito |
| Recordatorios | Reuniones | [recordatorios-reuniones.md](recordatorios-reuniones.md) | Escrito |
| Recordatorios | Pagos | [recordatorios-pagos.md](recordatorios-pagos.md) | Escrito |
| Sorteos | Lista, nuevo sorteo y ruleta | [sorteos.md](sorteos.md) | Escrito |

## Plantilla

Cada documento sigue este orden:

1. **Resumen**: para qué sirve y dónde está, en un párrafo.
2. **Qué tiene**: lo que ve la persona en pantalla.
3. **Cómo funciona**: reglas de búsqueda, filtros, acciones y estados.
4. **Datos**: de dónde salen y cuándo se recargan (parte técnica).
5. **Mejoras propuestas**: tabla con prioridad, problema y propuesta.
6. **Archivos**: dónde está el código.
