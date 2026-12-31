# Estrategias

Estrategias base (build orders) que vienen con el overlay y se cargan en la base de datos como "verificadas". Se pueden aportar por PR.

## Formato

Es **compatible con el formato de la comunidad** (Build Order Guide / RTS Overlay): un JSON de ese formato se puede importar tal cual. Además sumamos campos opcionales propios para las sugerencias.

El esquema completo, con validaciones, está en [`packages/shared/src/schema.ts`](../packages/shared/src/schema.ts).

```jsonc
{
  "name": "Fast Castle Boom", // obligatorio
  "civilization": "Generic", // obligatorio: civ en inglés ("Malay"), lista (["Malay", "Khmer"]) o "Generic"/"Any"
  "author": "tu-nombre", // obligatorio
  "source": "https://...", // opcional: video o guía original
  "description": "...", // opcional

  // --- Extensiones propias (opcionales, mejoran las sugerencias) ---
  "maps": ["arena", "black_forest"], // ids de packages/game-data/src/maps.ts
  "map_types": ["closed"], // open | closed | hybrid | water
  "vs_civilizations": ["Britons"], // civs rivales contra las que es buena
  "positions": ["1v1", "pocket"], // 1v1 | flank | pocket
  "difficulty": "beginner", // beginner | intermediate | advanced
  "tags": ["boom"],

  "build_order": [
    {
      "villager_count": 6, // aldeanos totales en este paso
      "age": 1, // 1 Alta Edad Media, 2 Feudal, 3 Castillos, 4 Imperial
      "time": "1:15", // opcional: tiempo de juego en que termina el paso (m:ss o segundos). Si falta, se estima
      "resources": {
        "wood": 0,
        "food": 6,
        "gold": 0,
        "stone": 0,
        "builder": 0, // opcional: aldeanos construyendo
      },
      "notes": ["6 aldeanos a las ovejas"], // uno o más textos
    },
  ],
}
```

### Cómo escribir los pasos

Un paso es una cosa para hacer, corta: "2 casas + 6 a ovejas", "Campamento maderero + 4 a madera", "5 de bayas a madera". La primera nota es la principal (la web la destaca) y el resto, detalles.

- No digas "entrenar aldeano": se entrenan siempre.
- Juntá en un paso a los aldeanos que van a lo mismo ("4 a madera", no cuatro pasos de 1).
- Con 12 a 20 pasos alcanza para llegar a Castillos.

Así llegan también las aperturas que manda AoE2 Replays.

### Cómo se calcula el tiempo de cada paso

`villager_count` y `time` describen el **final** del paso, igual que en RTS Overlay. "4 a madera" con 10 aldeanos va del aldeano 7 al 10, así que el overlay lo muestra cuando termina el paso anterior (con 6 aldeanos, a los 1:15).

Si un paso no trae `time`, se simula un centro urbano que no para nunca:

- Un aldeano cada **25 s de juego** a partir de los 3 iniciales (chinos 6, mayas 4).
- Las tecnologías del centro urbano que nombren las notas, una vez cada una: telar 25 s, carretilla 75 s, carro de mano 55 s, guardia urbana 25 s, patrulla urbana 40 s.
- Cada avance de edad: Feudal 130 s, Castillos 160 s, Imperial 190 s. Mientras tanto no salen aldeanos.
- Los bonus de civ: persas (el centro urbano trabaja 5/10/15/20 % más rápido), malayos (avanzan 66 % más rápido), bengalíes (2 aldeanos por edad), godos, vikingos, vietnamitas, bizantinos y portugueses (tecnologías). En una estrategia genérica se usa la civ elegida en el overlay.

El primer paso de una edad se muestra al **empezar a avanzar**. Si es para cuando ya llegaste, empezá la nota con "En Feudal: …" (o "En Castillos", "In Feudal"…); también se entiende así si el paso suma aldeanos. Entre paso y paso hay al menos 15 s de juego, para que los que solo mueven aldeanos se lleguen a leer (por eso el de "mientras avanzás" puede aparecer unos segundos después del clic).

No se tienen en cuenta los centros urbanos extra ni las esperas por falta de recursos: en esos casos conviene cargar `time`.

El reloj del overlay corre en tiempo de juego según la velocidad de la partida (1.7 por defecto). Siempre se puede avanzar o retroceder de paso a mano con las hotkeys.

### Íconos en las notas

Las notas aceptan la sintaxis de la comunidad `@categoria/archivo.png@`, por ejemplo `"Create 6 @resource/MaleVillDE.jpg@ on @animal/Sheep_aoe2DE.png@"`. Mientras no haya un set de íconos propio, el overlay los muestra como texto ("aldeano", "ovejas"). Ver [`packages/shared/src/notes.ts`](../packages/shared/src/notes.ts).

En las estrategias de esta carpeta preferimos **texto en español sin íconos**.

## Importar desde un link

La web acepta una estrategia dentro de un link: `https://aoe2overlay.sitemaster.com.ar/estrategias/importar#bo=<payload>`. La muestra sin guardar nada, y con **Editar y publicar** la pasa al editor (si hace falta iniciar sesión, la estrategia espera en la pestaña).

- `<payload>` es `1.` + base64url del JSON comprimido con `deflate-raw` (`CompressionStream` en el navegador). El `1` es la versión del formato.
- Va en el fragmento (`#`) para que no llegue al servidor ni a los logs.
- Se valida con el mismo esquema que el resto; descomprimido no puede pasar los 256 KB.
- Lo usa [AoE2 Replays](https://github.com/sk8erlucas/aoe2-replays) para mandar la apertura sacada de una partida (pestaña **Build order** del visor). Código en [`apps/web/src/lib/transfer.ts`](../apps/web/src/lib/transfer.ts).

## Reglas para aportar

- Nombre de archivo en kebab-case: `fast-castle-boom.json`.
- La suma de `resources` (incluido `builder`) tendría que coincidir con `villager_count`. El validador avisa si no.
- Escribí los pasos con tus palabras. Si te basás en una guía o video, poné el link en `source` y respetá la licencia del original.
- Antes del PR, corré:

```bash
pnpm validate:strategies
```
