# Joselin --- Arquitectura técnica del MVP

> **Versión:** Propuesta inicial\
> **Objetivo:** mantener una solución pequeña, económica y fácil de
> mantener.

## 1. Enfoque

Joselin será una aplicación web responsive desarrollada como PWA. Se
utilizará desde el navegador en computadores y teléfonos, y podrá
instalarse en dispositivos compatibles.

No se desarrollará una aplicación nativa independiente para Android o
iOS en esta etapa.

## 2. Tecnologías propuestas

  Tecnología      Uso
  --------------- -----------------------------------
  React           Construcción de interfaz
  TypeScript      Tipado
  Vite            Entorno de desarrollo y build
  Tailwind CSS    Estilos responsive
  Supabase        Servicios backend
  PostgreSQL      Base de datos
  Supabase Auth   Autenticación, cuando se habilite
  Vite PWA        Manifest y service worker
  Git y GitHub    Control de versiones

Se pueden incorporar bibliotecas adicionales solo cuando exista una
necesidad concreta.

## 3. Arquitectura general

``` text
Celular / Computador
        |
        | HTTPS
        v
Aplicación React + TypeScript (PWA)
        |
        | Cliente de Supabase
        v
Supabase
  ├── PostgreSQL
  └── Auth (cuando corresponda)
```

El frontend se encarga de presentar la información y gestionar la
interacción. PostgreSQL almacena los datos. Las reglas de seguridad
deben aplicarse en la base de datos y en las operaciones de servidor, no
solamente en la interfaz.

## 4. Estructura inicial sugerida

Mantener una estructura sencilla al comienzo:

``` text
joselin/
├── docs/
│   ├── 01-PROYECTO.md
│   ├── 02-REQUERIMIENTOS.md
│   └── 03-ARQUITECTURA.md
├── public/
├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   ├── hooks/
│   ├── types/
│   ├── lib/
│   └── styles/
├── supabase/
│   └── migrations/
├── .env.example
├── .gitignore
├── CLAUDE.md
├── README.md
└── package.json
```

No crear capas o carpetas vacías sin una necesidad real. La estructura
puede evolucionar si el proyecto crece.

## 5. Modelo de datos inicial

Para la primera entrega, comenzar con lo necesario para registrar
productos.

### Tabla `brands`

-   `id`: identificador.
-   `name`: nombre de la marca.
-   `created_at`: fecha de creación.

Ejemplos: Ésika y Avon.

### Tabla `categories` (opcional para primera entrega)

-   `id`: identificador.
-   `name`: nombre de categoría.

### Tabla `products`

-   `id`: identificador.
-   `name`: nombre del producto.
-   `brand_id`: referencia a la marca.
-   `category_id`: referencia opcional a categoría.
-   `description`: descripción opcional.
-   `purchase_price`: en desuso (legado, valor por defecto 0). La app
    no lo lee ni lo escribe; el precio de compra se guarda por lote en
    `product_batches.unit_cost`.
-   `sale_price`: precio de venta.
-   `stock_quantity`: cantidad disponible.
-   `min_stock`: stock mínimo opcional; con 0 < `stock_quantity` <=
    `min_stock` el producto tiene stock bajo.
-   `product_mode`: modalidad de gestión, por ejemplo `stock` o
    `on_demand`.
-   `is_active`: indica si el producto está activo.
-   `created_at`: fecha de creación.
-   `updated_at`: fecha de actualización.

Un producto solo se elimina con la función `delete_product`, que borra
sus lotes y el producto en una transacción y lo rechaza si otra tabla lo
referencia. Las tablas futuras que referencien productos o lotes (ventas,
movimientos) deben usar `ON DELETE RESTRICT`, nunca `CASCADE`.

El campo `product_mode` es una propuesta inicial para representar
productos disponibles en stock y productos gestionados por pedido.
Validar si esta distinción es suficiente para el proceso real.

### Tabla `product_batches`

-   `id`, `product_id`, `quantity`, `expiry_date` (opcional).
-   `unit_cost`: precio de compra por unidad opcional, en pesos enteros
    (>= 0). Es el único costo de compra del producto.
    Las ventas guardarán el costo de los lotes de los que salen las
    unidades, para calcular ganancias.
-   `created_at`, `updated_at`.

### Tabla `customers` (clientas)

-   `id`: identificador.
-   `name`: nombre (obligatorio, hasta 120 caracteres).
-   `phone`, `address`, `note`: opcionales (hasta 30, 200 y 500
    caracteres).
-   `is_active`: las clientas se desactivan, nunca se borran.
-   `created_at`, `updated_at`.

Las ventas y abonos que se agreguen después referenciarán `customers`
con `ON DELETE RESTRICT`.

### Foto de perfil (Supabase Storage)

-   Bucket privado `avatars`: solo imágenes JPEG de hasta 1 MB.
-   Cada foto se guarda en `<id del usuario>/avatar-<fecha>.jpg`, con un
    nombre nuevo en cada cambio; la anterior se borra.
-   La ruta de la foto actual se guarda en los metadatos del usuario
    (`avatar_path`). Sin foto, se muestra el emblema del logo.
-   La app recorta y reduce la foto a 512x512 antes de subirla, y la
    muestra con enlaces firmados que vencen.
-   Las políticas solo permiten a un usuario autenticado leer, subir,
    cambiar y borrar archivos de su propia carpeta.

### Evolución posterior

Cuando se incorporen ventas e inventario con trazabilidad, evaluar
tablas como:

-   `sales`
-   `sale_items`
-   `inventory_movements`
-   `payments`
-   `orders` o `customer_orders`, si el flujo de pedidos lo requiere.

No crear todas estas tablas en la primera migración si todavía no se
utilizan.

## 6. Seguridad

-   No guardar contraseñas propias si se utiliza Supabase Auth.
-   No publicar claves secretas.
-   Las variables `VITE_*` son visibles desde el navegador; nunca
    colocar secretos en ellas.
-   Activar RLS en tablas expuestas al cliente.
-   Definir políticas que permitan acceso solo a usuarios autorizados.
-   Si inicialmente existe un único usuario, evitar una política pública
    abierta; configurar el acceso autenticado.
-   Probar las políticas con un usuario autorizado y otro no autorizado.

## 7. PWA

La PWA debe incluir:

-   Manifest con nombre, iconos y colores.
-   Configuración de instalación.
-   Service worker.
-   Caché de recursos estáticos.
-   Interfaz adaptable a pantallas pequeñas.
-   Mensaje claro si no hay conexión.

En la primera versión, las operaciones de escritura requieren conexión.
No implementar ventas offline ni sincronización automática hasta diseñar
cómo evitar duplicados y conflictos.

## 8. Diseño responsive

Prioridades:

-   Botones cómodos para tocar con el dedo.
-   Formularios cortos.
-   Listados legibles en móvil.
-   Navegación simple.
-   Acceso rápido a productos.
-   Diseño adaptable a escritorio.

## 9. Desarrollo y calidad

-   Mantener TypeScript estricto.
-   Utilizar componentes reutilizables cuando aporten valor.
-   Validar formularios.
-   Separar consultas de base de datos de la presentación cuando sea
    útil.
-   Ejecutar lint y build antes de integrar cambios.
-   Probar creación, edición, búsqueda y desactivación de productos.
-   Mantener migraciones SQL versionadas en Git.

## 10. Publicación y costo

Se priorizarán planes gratuitos de hosting y backend para el MVP. Antes
de publicar, revisar los límites, condiciones, pausas por inactividad,
respaldos y uso comercial de cada proveedor.

No asumir que un plan gratuito ofrece disponibilidad garantizada o
respaldos automáticos. Mantener una exportación periódica de los datos
importantes.

## 11. Decisiones pendientes

-   Confirmar si el acceso será solo para Joselin o para más usuarios.
-   Confirmar si se necesita autenticación desde el primer despliegue.
-   Confirmar si los productos por pedido necesitan un flujo de pedidos
    separado.
-   Confirmar cómo se registrará la recepción de productos pedidos.
-   Definir política de respaldo.
-   Definir nombre e identidad visual definitiva.
