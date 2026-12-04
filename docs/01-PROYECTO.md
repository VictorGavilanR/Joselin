# Joselin --- Definición del proyecto

> **Versión:** MVP inicial\
> **Estado:** Borrador para validar\
> **Nombre:** Joselin (nombre de trabajo; la identidad comercial puede
> definirse después)

## 1. ¿Qué es Joselin?

Joselin será una aplicación web sencilla para ayudar a administrar un
pequeño negocio de venta de productos por catálogo, principalmente Ésika
y Avon: cremas, desodorantes, talcos, perfumes, shampoo, matizadores y
otros productos de cuidado personal.

La aplicación estará pensada para utilizarse desde el celular y también
desde un computador. Se desarrollará como una PWA, por lo que podrá
instalarse en dispositivos compatibles desde el navegador.

## 2. Problema actual

Actualmente, la administración se realiza manualmente. No existe un
lugar centralizado para mantener el catálogo de productos ni conocer con
facilidad qué productos hay disponibles.

Esto dificulta llevar un control ordenado del inventario y registrar las
ventas.

## 3. Objetivo del MVP

Construir una primera versión pequeña y fácil de utilizar que permita:

1.  Registrar y mantener productos.
2.  Consultar las existencias disponibles.
3.  Registrar ventas en una etapa posterior del MVP.
4.  Descontar del inventario los productos vendidos.
5.  Consultar las ventas realizadas.

La primera entrega funcional se concentrará en **productos e
inventario**. El flujo de ventas se incorporará después de validar que
el catálogo y el stock funcionan correctamente.

## 4. Cómo trabaja el negocio

Se consideran estas características, confirmadas por la persona
responsable:

-   **Modalidad de productos:** mixta. Joselin mantiene algunos
    productos disponibles para vender y también recibe pedidos para
    comprar posteriormente.
-   **Modalidad de pago:** mixta. Hay ventas pagadas inmediatamente y
    ventas cuyo pago queda pendiente o se completa después.
-   **Registro inicial:** comenzar registrando productos. No se requiere
    cargar clientes ni ventas históricas para iniciar el desarrollo.

Estas características deben reflejarse en el diseño, pero no es
necesario implementar todas las funciones desde la primera entrega.

## 5. Alcance inicial

### Primera entrega: productos e inventario

-   Registrar productos.
-   Editar productos.
-   Consultar productos.
-   Identificar marca (por ejemplo, Ésika o Avon).
-   Registrar precio de compra y precio de venta.
-   Registrar cantidad disponible.
-   Diferenciar productos disponibles en stock de productos que se
    gestionan por pedido, si corresponde.
-   Buscar productos.

### Siguiente entrega: ventas

-   Registrar una venta con uno o más productos.
-   Distinguir una venta de productos disponibles de un pedido que
    todavía debe gestionarse.
-   Descontar stock cuando corresponda.
-   Consultar historial de ventas.
-   Registrar si la venta está pagada o tiene un saldo pendiente.

### Fuera del alcance inicial

-   Aplicación nativa publicada en tiendas.
-   Integración automática con catálogos de Ésika o Avon.
-   Facturación electrónica.
-   Pasarelas de pago.
-   Automatizaciones de WhatsApp.
-   Reportes financieros avanzados.
-   Multiempresa y permisos complejos.

## 6. Plataforma y enfoque

-   Aplicación web responsive.
-   PWA instalable en dispositivos compatibles.
-   Diseño mobile-first.
-   Interfaz sencilla, con pocas acciones para las tareas habituales.
-   Servicios y herramientas gratuitas para comenzar, teniendo presente
    sus límites.

## 7. Criterio de éxito

La primera entrega será satisfactoria cuando Joselin pueda registrar,
editar, buscar y consultar sus productos desde el celular, y mantener
las existencias de forma clara.

El MVP completo inicial será satisfactorio cuando además pueda registrar
ventas y consultar su historial sin que el inventario quede
inconsistente.

## 8. Pendientes por confirmar

Antes de cerrar las reglas de ventas e inventario, conversar con Joselin
sobre:

-   ¿Los productos por pedido se registran antes de comprarlos?
-   ¿Cómo se registra la llegada de un pedido?
-   ¿Se debe reservar stock para un cliente?
-   ¿Qué información mínima se necesita del cliente?
-   ¿Cómo se identifican los pagos parciales y los abonos?
-   ¿Se permiten devoluciones o cambios?
-   ¿Se necesita registrar campañas o números de catálogo?
-   ¿El sistema lo utilizará solamente Joselin?
