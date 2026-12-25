# Changelog

Cambios del overlay de escritorio (los instaladores están en [Releases](https://github.com/sk8erlucas/aoe2-overlay/releases)). La web y la API se despliegan solas con cada push a `main`.

El proyecto usa [versionado semántico](https://semver.org/lang/es/): mientras la versión sea `0.x`, un cambio de minor (`0.3` → `0.4`) puede traer cambios grandes; un patch (`0.3.0` → `0.3.1`) solo trae arreglos y mejoras chicas.

## [0.4.4] - Sin publicar

### Agregado

- **Estadísticas públicas** en la web ([/estadisticas](https://aoe2overlay.sitemaster.com.ar/estadisticas)): el overlay manda su versión al bajar las estrategias y avisa qué estrategia empezás a jugar. No manda nada de tu cuenta ni de la partida.

### Corregido

- Más palabras de las estrategias de la comunidad en español: recursos (`wood`, `gold`, `stone`), animales, `villagers`/`vils`, `TCs`, `skirms` y otras.

## [0.4.3] - 2026-12-17

### Cambiado

- La búsqueda de estrategias explica que incluye todas las estrategias, permite borrar el texto y muestra cuándo hay más de 50 resultados.
- El mensaje sin resultados distingue una búsqueda por nombre de las sugerencias filtradas.

## [0.4.2] - 2026-12-06

### Agregado

- Civilización: daneses.

### Corregido

- **Tiempos de los pasos:** cada paso aparece cuando hay que empezarlo, no cuando ya tendría que estar terminado. Los de "mientras avanzás" se ven al empezar el avance de edad, no al llegar.
- El cálculo cuenta el telar, la carretilla y las demás tecnologías del centro urbano.
- Bonus de civilización: aldeanos iniciales de chinos (6) y mayas (4), centro urbano de los persas, avance de edad de los malayos y otros.
- Los pasos que solo mueven aldeanos ya no se saltean: cada uno se ve al menos 15 segundos de juego.

## [0.4.1] - 2026-11-23

### Cambiado

- El menú del ícono de la bandeja del sistema también cambia a inglés si elegís ese idioma.
- Con esta versión el proyecto queda terminado: sigue funcionando y actualizándose, pero no se planean funciones nuevas salvo que haya muchos usuarios.

## [0.4.0] - 2026-11-19

### Agregado

- **Detección automática de la partida:** buscá tu perfil de AoE2 Companion en **Ajustes → Detección automática**. Al empezar una partida, el overlay elige mapa, civs, posición y estrategia, y arranca el reloj con el tiempo que ya pasó. No lee nada del juego, solo tu historial público.
- **Winrate:** al terminar una partida detectada, el overlay reporta si ganaste (con sesión iniciada). En la web se ve el porcentaje de cada estrategia.
- **Idioma:** la interfaz está en español e inglés (**Ajustes → Idioma**). En inglés, los pasos se muestran con el texto original del autor.
- **Pantalla:** elegí la esquina y el monitor donde aparece el overlay, y el diseño durante la partida: normal, compacto o detallado.

## [0.3.4] - 2026-11-16

### Agregado

- Botón ▶ a la derecha de cada estrategia para empezar a jugarla sin bajar hasta el final de la lista.
- Botón 👁 para ver todos los pasos de una estrategia (tiempo, población, recursos y notas, separados por edad) antes de jugarla.

## [0.3.3] - 2026-11-09

### Cambiado

- Pasos más naturales: edificios escritos como texto traducidos ("1 mercado") y plurales ("5 aldeanos", "2 centros urbanos").
- Más tecnologías y unidades con su nombre oficial en español ("Pureza de sangre", "Carretilla"), artículo delante de las edades ("En la Edad Feudal") y "construcción" cuando el martillo indica un lugar.

## [0.3.2] - 2026-11-05

### Agregado

- Favoritas desde el overlay: estrella grande a la izquierda de cada estrategia para marcarla o quitarla. Sin sesión, lleva a iniciar sesión.
- Avatar en la barra superior: tu inicial si iniciaste sesión, una silueta punteada si no. Lleva a **Ajustes → Cuenta**, que ahora está arriba de todo.

### Cambiado

- Los pasos de las estrategias de la comunidad se leen en español ("Crear 6 aldeano en ovejas", "Avanzar a Edad Feudal").
- Se quitó la URL de la API de Ajustes: el overlay siempre usa la API oficial.

### Corregido

- El inicio de sesión ya no se corta si cambiás de pestaña mientras esperás la confirmación.

## [0.3.1] - 2026-11-05

### Agregado

- Actualizaciones automáticas: el overlay busca versiones nuevas al abrir y cada 6 horas, y avisa en **Ajustes** (punto dorado en la pestaña). "Actualizar y reiniciar" descarga el instalador firmado y lo instala solo. Funciona desde esta versión en adelante: quien tenga la 0.3.0 o anterior tiene que instalar la 0.3.1 a mano una vez.

### Corregido

- Las opciones de los desplegables (mapa, civilización, rival…) no se veían hasta pasar el mouse: el texto claro quedaba sobre el fondo blanco de la lista.

## [0.3.0] - 2026-11-04

### Agregado

- Cuenta opcional: **Ajustes → Cuenta → Iniciar sesión** muestra un código que se confirma en la web (`/dispositivo`).
- Las estrategias favoritas aparecen primero en la lista, con ★.
- Botón **Abrir en el overlay** en cada estrategia de la web (links `ageoverlay://strategy/<slug>`).
- Palabras clave de la comunidad traducidas: taller de asedio, arietes, mangoneles, escorpiones.

## [0.2.0] - 2026-11-03

### Agregado

- Sincronización con las estrategias de la comunidad (con caché para jugar sin internet) y búsqueda por nombre.
- Barra de botones en modo juego: paso anterior/siguiente, ±5 s, iniciar/pausar, modo edición y ocultar.
- Población total en cada paso.
- Recuerda la posición y el tamaño de la ventana; botón "Salir" en Ajustes.
- Metadatos de editor e instalación por usuario (sin pedir administrador).

### Corregido

- La ventana se ocultaba sola al entrar en modo juego o al pasar el mouse por los botones.

## [0.1.0] - 2026-11-03

Primera versión: overlay transparente siempre encima del juego, con modo juego (los clics pasan al juego) y modo edición, reloj sincronizable con hotkeys globales, sugerencias según mapa, civilizaciones y posición, y 5 estrategias base.

[0.3.3]: https://github.com/sk8erlucas/aoe2-overlay/compare/v0.3.2...main
[0.3.2]: https://github.com/sk8erlucas/aoe2-overlay/releases/tag/v0.3.2
[0.3.1]: https://github.com/sk8erlucas/aoe2-overlay/releases/tag/v0.3.1
[0.3.0]: https://github.com/sk8erlucas/aoe2-overlay/releases/tag/v0.3.0
[0.2.0]: https://github.com/sk8erlucas/aoe2-overlay/releases/tag/v0.2.0
[0.1.0]: https://github.com/sk8erlucas/aoe2-overlay/releases/tag/v0.1.0
