# Ema & Estefy · 03.04.2027 — Sitio de invitaciones (privado)

Sitio de boda con confirmación de asistencia (RSVP) donde **solo entra quien tiene su enlace**.
No hay listado público, no hay registro y no se puede adivinar el acceso.

**Evento:** 3 de abril de 2027 · 12:30 h ceremonia civil (Casa de la Cultura, **Parla**) · 14:00 h celebración (Restaurante La Bunica, Leganés).
Aforo estimado: ~60 personas.

## Cómo funciona el control de acceso

| Capa | Qué hace |
|---|---|
| **Enlace personal único** | Cada invitado o familia recibe `https://boda.clproyect.com/i/<token>`. El token son 128 bits aleatorios (32 caracteres hex). Sin el enlace no se ve nada. |
| **Sin página pública de invitados** | `/` solo dice "solo por invitación". No muestra nombres, ni fecha, ni lista. |
| **Sin indexación** | `robots.txt` bloquea todo, y todas las respuestas llevan `X-Robots-Tag: noindex` y `Cache-Control: no-store`. |
| **Panel privado** | `/admin` pide contraseña y usa cookie firmada con HMAC (HttpOnly, Secure, SameSite=Strict, 8 h). |
| **Revocación** | Puedes anular el enlace de cualquiera desde el panel; ese enlace deja de funcionar al instante. |
| **Plazas limitadas por invitado** | Cada invitado solo puede confirmar hasta el número de plazas que le asignaste. |
| **Plazo de confirmación** | Al pasar la fecha límite, el formulario se cierra automáticamente. |

Lo que **no** se puede hacer: entrar sin token, ver la lista de invitados, ver las respuestas de otros, ni reutilizar un token revocado.

## Estructura

```
boda-invitacion/
├── src/index.js                     Worker: rutas, RSVP, panel
├── src/diseno.js                    Diseño de la invitación: sobre animado, tarjeta, estilos
├── schema.sql                       Tablas D1 (guests, settings)
├── seed-evento.sql                  Datos de Ema & Estefy (fecha, lugares, plazo)
├── invitados.txt                    Plantilla para tu lista de invitados
├── public/img/                      Imágenes del diseño, ya optimizadas (se publican)
├── imagenes-originales/             Tus imágenes a tamaño completo (no se publican)
├── wrangler.jsonc                   Configuración de despliegue
└── scripts/generar-invitaciones.mjs Genera SQL de invitaciones en lote
```

## Personalizar el diseño

El diseño de la invitación vive en **`src/diseno.js`** (HTML del sobre y la tarjeta, estilos `INVITE_CSS` y animación `INVITE_JS`). Los estilos comunes del panel y las páginas sencillas están en el bloque `CSS` al final de `src/index.js`.

**La animación**, al pulsar «Abrir invitación» o tocar el sobre:

1. El sobre (con sello, matasellos y el nombre del invitado) gira y enseña la parte de atrás.
2. El lacre se rompe.
3. La solapa se abre y deja ver el forro estampado.
4. La tarjeta sale del sobre.
5. El sobre cae, la tarjeta se coloca al frente y salta confeti.
6. Aparece la invitación completa: tarjeta, cuenta atrás, horario con «Cómo llegar», «Añadir al calendario» y el formulario.

Tras enviar el formulario no se repite el sobre (hay un enlace «Volver a abrir el sobre»). Con «reducir movimiento» activado se muestra directamente la invitación.

| Qué cambiar | Dónde (`src/diseno.js`) |
|---|---|
| Color del fondo, lacre y forro | variables `--stage`, `--wax`, `--liner` al principio de `INVITE_CSS` |
| Colores generales y tipografías | variables `--ink`, `--gold`, `--bg`… en `CSS` de `src/index.js`; letra caligráfica en `--script` |
| Dibujo del forro | constante `LINER` (SVG) |
| Sello de correos y matasellos | funciones `stampSvg` y `postmarkSvg` |
| Velocidad de cada fase | tiempos de los `setTimeout` en `INVITE_JS` |
| Textos de la tarjeta («Junto a sus familias»…) | función `invitationCard` |
| Textos del evento | panel `/admin` → novios, fecha, ceremonia, celebración, nota, plazo |
| Música de fondo | constante `MUSIC_URL` en `src/index.js` |
| Cuenta atrás | usa la fecha ISO y la primera hora que aparezca en «Ceremonia» (hora de Madrid) |
| Horario | en «Ceremonia» y «Celebración», lo que va después de ` — ` es el lugar (se usa para «Cómo llegar» y la ciudad del matasellos) |

## Tus propias imágenes

Puedes sustituir partes del diseño por imágenes tuyas. Son **las mismas para todos los invitados**: la web escribe encima el nombre de cada invitado, la fecha, los lugares, etc., así que **las imágenes no deben llevar texto**.

Guárdalas en `public/img/` con estos nombres (vale `.webp`, `.jpg`, `.jpeg`, `.png` o `.avif`) y vuelve a publicar con `npx wrangler deploy`:

| Archivo | Qué sustituye | Tamaño recomendado |
|---|---|---|
| `fondo.jpg` | Fondo detrás del sobre y de la tarjeta | 1600 × 1000 o mayor |
| `sobre.jpg` | Frente del sobre (sustituye al papel, al sello y al matasellos; el nombre del invitado se escribe en el centro) | 1480 × 1000 (proporción 1,48 : 1) |
| `forro.jpg` | Estampado interior que se ve al abrir la solapa | 1200 × 800 |
| `tarjeta.jpg` | Papel de la invitación grande (vertical; el texto va centrado encima) | 1000 × 1400 (proporción 5 : 7) |
| `tarjeta-sobre.jpg` | *(Opcional)* Tarjeta pequeña que sale del sobre (horizontal). Si no está, se usa `tarjeta.jpg` recortada | 1300 × 850 |

Piezas adicionales (ya preparadas a partir de las imágenes de `imagenes-originales/`):

| Archivo | Qué hace |
|---|---|
| `sobre-detras.jpg` | Sobre visto **por detrás**, con la solapa dibujada. La invitación empieza en esta vista (sin giro) y escribe «Para…» debajo del sobre. La solapa animada es un recorte de esta imagen (solapa de arriba a la punta, en el 73,5 % de la altura) |
| `sobre-detras-bolsillo.jpg` | La misma imagen sin la punta de la solapa, para que no quede dibujada al abrirla |
| `tarjeta-arriba.webp`, `tarjeta-centro.jpg`, `tarjeta-abajo.webp` | La tarjeta grande en tres partes (flores de arriba, papel del centro que se repite y flores de abajo), para que se adapte a la altura del texto sin deformarse. Tienen prioridad sobre `tarjeta.jpg` |

Si cambias las imágenes de `imagenes-originales/`, pídeme que vuelva a generar estas piezas (o usa solo los archivos de la tabla anterior).

Consejos:

- Deja **libre de dibujos el centro** del sobre y de la tarjeta, que es donde va el texto. Mejor con colores claros, porque el texto es oscuro.
- La parte de atrás del sobre (solapa y bolsillo) toma sola el color de los bordes de `sobre.jpg`, para que encaje con tu sobre.
- Las piezas que no pongas siguen con el diseño dibujado por defecto.
- Las imágenes son públicas (cualquiera con la dirección exacta puede verlas). Por eso no deben llevar nombres ni datos personales.

## Niños

En la invitación, cada invitado indica cuántos adultos van y si llevan niños (y cuántos). Adultos + niños nunca superan las plazas asignadas. En el panel y en el CSV aparece la columna **Niños**; «Asisten» es el total (adultos + niños).

Si la base de datos ya existía antes de este cambio, el Worker añade la columna `kids_count` automáticamente la primera vez que arranca.

## Rutas

| Ruta | Descripción |
|---|---|
| `GET /` | Portada neutra ("solo por invitación") |
| `GET /i/:token` | Invitación personalizada + formulario RSVP |
| `POST /i/:token` | Guarda la respuesta (funciona sin JavaScript) |
| `GET /admin` | Panel: invitados, enlaces, ajustes, CSV |
| `GET /api/admin/export.csv` | Exportación de confirmaciones |

## Despliegue

```bash
npm install -D wrangler

# 1. Crear la base de datos y copiar el database_id en wrangler.jsonc
npx wrangler d1 create boda

# 2. Crear las tablas y cargar los datos del evento
npx wrangler d1 execute boda --remote --file=./schema.sql
npx wrangler d1 execute boda --remote --file=./seed-evento.sql

# 3. Secretos
npx wrangler secret put ADMIN_PASSWORD   # contraseña del panel
npx wrangler secret put ADMIN_SECRET     # cadena larga aleatoria (ej. openssl rand -hex 32)

# 4. Publicar
npx wrangler deploy

# 5. (Opcional) Dominio propio: descomenta "routes" en wrangler.jsonc
#    y vuelve a desplegar.
```

## Uso diario

1. Entra a `/admin` con tu contraseña.
2. Rellena los datos del evento (nombres, fecha, lugar, fecha límite) y guarda.
3. Añade cada invitado o familia con sus plazas → se genera el enlace.
4. Copia el enlace y envíalo por WhatsApp o email.
5. Consulta el estado en el panel o descarga el CSV para el catering.

## Notas

- Los enlaces son secretos: quien tenga el enlace puede responder. Si se filtra uno, revócalo y crea otro.
- No se guardan contraseñas de invitados porque no hay cuentas de invitados: menos datos personales, menos riesgo.
- Todo entra en el plan Free: 100.000 peticiones/día de Workers y 100.000 filas escritas/día en D1.
