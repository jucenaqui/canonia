# Publicar Canonia con su IA (Cloudflare + OpenRouter)

Guía para el dueño del proyecto (spec 008, tarea S018). Está pensada para hacerla sin saber programar: sigue los pasos en orden y copia los comandos tal cual.

**Regla de oro:** la clave de OpenRouter es como una contraseña. Solo la ves tú, solo la pegas en Cloudflare (paso 9) y nunca la escribes en un chat, en un archivo del proyecto ni en un correo. Claude no la necesita y no debe verla.

Los nombres de menús y botones son los de la documentación oficial a la fecha de esta guía (diciembre de 2026). Si una página cambió un poco de nombre, busca el más parecido.

---

## Lo que necesitas

- La computadora donde ya abres el proyecto, con Node instalado (el mismo con el que corren las pruebas).
- Un correo para crear dos cuentas.
- Una tarjeta, solo para el paso 6 y solo cuando el juego se abra al público.

## Cómo escribir un comando

Cuando la guía diga "en la terminal", abre la terminal en la carpeta del proyecto, pega la línea y pulsa Enter. La primera vez que uses `npx wrangler`, puede preguntar si instalar algo: responde `y` y Enter.

---

## Paso 1. Crear la cuenta de Cloudflare

1. Entra en `https://dash.cloudflare.com/sign-up`.
2. Escribe tu correo y una contraseña, y confirma el correo que te llega.
3. El plan gratuito alcanza. No hace falta tarjeta.

## Paso 2. Crear la cuenta de OpenRouter

1. Entra en `https://openrouter.ai` y pulsa **Sign in** (o **Sign up**).
2. Crea la cuenta con tu correo y confírmalo.

## Paso 3. En OpenRouter, apagar los proveedores que guardan o entrenan con los textos (D102)

1. Entra en `https://openrouter.ai/settings/privacy`.
2. Busca las opciones que permiten usar proveedores que **pueden entrenar con tus datos** (hay una para modelos pagos y otra para modelos gratuitos) y **desactívalas las dos**.
3. Si aparece otra opción que permita a proveedores **publicar o guardar los textos (prompts)**, desactívala también.
4. Guarda si hay botón de guardar.

El servidor del juego, además, pide en cada uso que no se guarden los textos. Este paso es la segunda llave.

## Paso 4. Crear la clave de OpenRouter con tope de gasto de 1 dólar

1. Entra en `https://openrouter.ai/settings/keys` y pulsa **Create Key**.
2. Nombre: `canonia`.
3. **Credit limit (tope de gasto): 5, con reinicio mensual (Monthly).** El juego usa IA de pago muy baratas que no guardan los textos (D109): 1.000 usos cuestan alrededor de 0,30 a 1 dólar. El tope impide gastar más de 5 dólares al mes aunque algo falle.
4. Pulsa crear. OpenRouter te muestra la clave **una sola vez** (empieza por `sk-or-`).
5. No cierres esa ventana todavía, o cópiala en tu gestor de contraseñas. La usarás en el paso 9.

Si la pierdes, no pasa nada: borra esa clave en la misma página y crea otra igual.

## Paso 5. Elegir la "sal"

La sal es una frase al azar que el servidor usa para que los contadores no puedan decir quién jugó. Nadie tiene que recordarla.

1. Pídele a tu gestor de contraseñas una contraseña nueva de 40 caracteres, o escribe 40 letras y números al azar.
2. Guárdala junto a la clave: la pegarás en el paso 9.

## Paso 6. Comprar 10 dólares de créditos (solo cuando se abra al público, D101)

Mientras lo pruebas tú, sáltate este paso.

1. Entra en `https://openrouter.ai/settings/credits` y compra **10 dólares**.
2. Por qué: los modelos gratuitos permiten 50 usos al día en cuentas que nunca compraron créditos, y **1.000 al día** a partir de 10 dólares comprados. El servidor del juego se detiene solo al llegar a 950 (el tope total).
3. De estos créditos se paga el uso de la IA del juego, con el tope mensual de la clave del paso 4.

## Paso 7. Entrar a Cloudflare desde la terminal

En la terminal:

```
npx wrangler login
```

Se abre el navegador. Entra con tu cuenta de Cloudflare y pulsa **Allow** (permitir). Vuelve a la terminal.

## Paso 8. Crear la base de datos D1 y su tabla

La base solo guarda contadores por día (cuántos usos hubo), nunca textos del jugador.

1. En la terminal:

   ```
   npx wrangler d1 create canonia-uso
   ```

2. La respuesta muestra un `database_id` (letras y números con guiones). Cópialo.
3. Abre el archivo `wrangler.toml` del proyecto y cambia `PEGA-AQUI-EL-ID-DE-LA-BASE-D1` por ese número. Guarda el archivo. (Ese número no es secreto.)
4. Crea la tabla:

   ```
   npx wrangler d1 execute canonia-uso --remote --file=functions/schema.sql
   ```

   Si pregunta si continuar, responde `y`.

También se puede crear la base desde el panel: **Workers & Pages** → **D1 SQL database** → **Create Database**. Si lo haces así, igual copia su id al `wrangler.toml` y crea la tabla con el comando del punto 4.

## Paso 9. Crear el proyecto y pegar los secretos (lo haces tú)

1. Crea el proyecto en Cloudflare Pages:

   ```
   npx wrangler pages project create canonia --production-branch main
   ```

2. Pega la clave de OpenRouter como secreto. El comando te pide el valor: pégalo y pulsa Enter (no se ve en pantalla, es normal).

   ```
   npx wrangler pages secret put OPENROUTER_API_KEY --project-name canonia
   ```

3. Lo mismo con la sal del paso 5:

   ```
   npx wrangler pages secret put SAL --project-name canonia
   ```

Otra forma, desde el panel: **Workers & Pages** → proyecto `canonia` → **Settings** → **Variables and Secrets** → **Add**. Escribe el nombre (`OPENROUTER_API_KEY` o `SAL`), pega el valor, marca **Encrypt** y pulsa **Save**.

Después de pegarlos, ya puedes cerrar la ventana de OpenRouter con la clave.

## Paso 10. Preparar el juego para publicar

1. Consigue three.js, la librería 3D, del paquete oficial de npm. En una carpeta **fuera del proyecto** (por ejemplo, una carpeta nueva en Descargas), en la terminal:

   ```
   npm pack three@0.160.0
   tar -xzf three-0.160.0.tgz
   ```

   Queda una carpeta llamada `package`. Copia su ruta completa.

2. Vuelve a la carpeta del proyecto y empaqueta los modelos y la voz:

   ```
   node scripts/pack-models.js
   node scripts/pack-audio.js
   ```

3. Arma la carpeta que se publica (cambia `RUTA` por la ruta de la carpeta `package`):

   ```
   node scripts/build-web.js --three="RUTA"
   ```

   Usa `node` y no `npm run`: en PowerShell, `npm run` pierde el `--` y no encuentra three.js.

   Debe terminar con `dist/ listo`. La carpeta `dist/` solo lleva el juego (`index.html`, `src/`, `assets/` y three.js); no lleva especificaciones, documentos ni pruebas. No se guarda en git.

## Paso 11. Publicar

En la terminal, en la carpeta del proyecto:

```
npx wrangler pages deploy
```

Al terminar muestra la dirección del juego, del tipo `https://canonia.pages.dev`. Ábrela y prueba una puerta que use la IA.

- Mientras `MODELOS` esté vacío en `wrangler.toml`, la IA del servidor queda apagada y el juego usa el modo guía. La lista de modelos la propone el equipo (tarea S021) y tú la apruebas.
- Para cambiar los modelos o un tope: cambia la línea en `wrangler.toml` y repite los pasos 10.3 y 11. Con ese archivo, el panel de Cloudflare muestra las variables pero no deja editarlas.
- Si la IA no responde y el aviso habla de error 402, avísale al equipo: puede ser el tope de gasto de la clave o un saldo negativo en OpenRouter.

## Paso 12. Regla de límite de pedidos (ráfagas)

El servidor ya limita los usos por día. Esta regla de Cloudflare frena a quien mande muchos pedidos seguidos.

**Importante:** estas reglas se ponen sobre un **dominio propio** añadido a Cloudflare. La dirección gratuita `*.pages.dev` no las admite. Si todavía no tienes dominio propio, deja este paso para cuando lo tengas.

1. En el panel de Cloudflare, abre tu dominio.
2. Ve a **Security rules** (reglas de seguridad) → **Create rule** → **Rate limiting rules**.
3. Nombre: `canonia-ia`.
4. Condición: **Field** `URI Path`, **Operator** `starts with`, **Value** `/api/ia`.
5. **With the same characteristics:** `IP`.
6. **When rate exceeds:** en el plan gratuito el periodo es de **10 segundos**. Pon **20 pedidos** en 10 segundos (unos 120 por minuto, de sobra para un jugador).
7. **Then take action:** `Block`, con **Duration** de 10 segundos (lo único que da el plan gratuito).
8. Pulsa **Deploy**.

El plan gratuito permite una sola regla de este tipo.

## Paso 13. Proteger la página "Ajustes de IA" con Cloudflare Access (solo tu correo)

La página `/admin/` deja cambiar los modelos y los topes. Cloudflare Access (dentro de **Zero Trust**, plan gratuito) pide tu correo y te manda un código antes de dejarte entrar. Nadie más puede pasar.

Además, el servidor revisa por su cuenta el pase que da Access. Mientras no hagas este paso, la página se abre pero dice que no tienes acceso y no se puede cambiar nada.

### 13.1 Activar Zero Trust y ver el nombre de tu equipo

1. En el panel de Cloudflare, abre **Zero Trust**. La primera vez te pide un **nombre de equipo** (team name): escribe uno sencillo, por ejemplo `canonia-equipo`, y elige el plan **Free**. Puede pedir una tarjeta aunque no cobre nada.
2. Si ya lo tenías, lo ves en **Zero Trust** → **Settings** (ajustes) → **Team name and domain**. Tu dominio de equipo tiene la forma `https://NOMBRE.cloudflareaccess.com`.
3. Apunta solo el **NOMBRE** (lo que va antes de `.cloudflareaccess.com`). Es tu `ACCESS_EQUIPO`.
4. En **Settings** → **Authentication**, revisa que esté **One-time PIN** (código de un solo uso por correo). Con eso basta: no hace falta Google ni otra cuenta.

### 13.2 Crear la protección para tu dirección `*.pages.dev`

La dirección gratuita `https://canonia.pages.dev` no se protege desde el menú normal de Zero Trust. Se hace desde el proyecto de Pages:

1. Ve a **Workers & Pages** → tu proyecto `canonia` → **Settings** → **Enable access policy** (activar política de acceso).
2. Pulsa **Manage** en la política que se creó. Te lleva a **Access** → **Applications**. Abre esa aplicación y pulsa **Configure** (o **Edit**).
3. En **Public hostname** (dirección pública), borra el asterisco `*` del campo **Subdomain**, para que quede `canonia.pages.dev` y no las vistas previas. Si sale un error por el nombre, cambia el **Application name** a `Canonia admin`.
4. En el campo **Path** (ruta) de esa dirección escribe: `admin*`
5. Pulsa **Add public hostname** (añadir otra dirección) **en la misma aplicación**: dominio `canonia.pages.dev`, **Path** `api/admin*`.
   **Importante:** las dos rutas deben estar en la **misma** aplicación. Cada aplicación tiene su propia "audiencia" y el servidor solo acepta una.
6. En **Policies** (políticas), deja una sola regla de tipo **Allow** (permitir) con el selector **Emails** y escribe **tu** correo. Ningún otro correo.
7. Guarda (**Save**).
8. Vuelve a **Workers & Pages** → `canonia` → **Settings** → **General** y vuelve a marcar **Enable access policy**, para que las vistas previas queden protegidas también.

Si más adelante usas un dominio propio, crea para él una aplicación igual en **Zero Trust** → **Access controls** → **Applications** → **Create new application** → **Self-hosted and private**, con las dos rutas `admin*` y `api/admin*`, la misma regla de tu correo, y usa su audiencia en el 13.3.

Si el panel no te deja poner la ruta en la dirección `pages.dev`, no protejas todo el sitio (el juego debe seguir abierto): avísale al equipo.

### 13.3 Copiar la audiencia (AUD) y ponerla en `wrangler.toml`

1. En **Zero Trust** → **Access controls** → **Applications**, pulsa **Edit** en `Canonia admin`.
2. En **Additional settings** (ajustes adicionales) copia el **Application Audience (AUD) Tag**: es una cadena larga de letras y números. Es tu `ACCESS_AUD`.
3. Abre `wrangler.toml`. Busca estas dos líneas:
   ```
   # ACCESS_EQUIPO = ""
   # ACCESS_AUD = ""
   ```
   Quita el `# ` del principio y escribe tus valores entre las comillas, por ejemplo:
   ```
   ACCESS_EQUIPO = "canonia-equipo"
   ACCESS_AUD = "la-cadena-larga-que-copiaste"
   ```
   No son contraseñas (no dan acceso por sí solas), pero no hace falta pegarlas en ningún chat.
4. Repite los pasos 10.3 y 11 (preparar y publicar).

### 13.4 Entrar a "Ajustes de IA"

1. Abre `https://canonia.pages.dev/admin/` (con la barra final).
2. Cloudflare te pide tu correo. Escríbelo y pulsa enviar. Te llega un código: pégalo.
3. Se abre **Ajustes de IA**: puedes ordenar, añadir y quitar modelos (los de pago muestran un aviso de costo), cambiar los topes y ver los usos de hoy. Al pulsar **Guardar** te pide confirmar y el cambio se aplica enseguida.
4. Prueba de control: abre la misma dirección en una ventana privada y escribe otro correo. No debe llegar ningún código y no debe dejarte entrar.

---

## Fuentes (consultadas el 2026-12-05)

- Cloudflare, configuración de Pages con Wrangler: https://developers.cloudflare.com/pages/functions/wrangler-configuration/
- Cloudflare, comandos de Wrangler para Pages (`project create`, `deploy`, `secret put`): https://developers.cloudflare.com/workers/wrangler/commands/pages/
- Cloudflare, variables y secretos en Pages Functions: https://developers.cloudflare.com/pages/functions/bindings/
- Cloudflare, la carpeta `functions/` va en la raíz del proyecto: https://developers.cloudflare.com/pages/functions/get-started/
- Cloudflare D1, crear la base y ejecutar un archivo SQL: https://developers.cloudflare.com/d1/get-started/
- Cloudflare, crear una regla de límite de pedidos: https://developers.cloudflare.com/waf/rate-limiting-rules/create-zone-dashboard/
- Cloudflare, límites del plan gratuito (1 regla, 10 s, por IP): https://developers.cloudflare.com/waf/rate-limiting-rules/
- OpenRouter, límites de modelos gratuitos (50 o 1.000 al día) y tope por clave: https://openrouter.ai/docs/api/reference/limits
- OpenRouter, privacidad y proveedores que entrenan: https://openrouter.ai/docs/guides/privacy/provider-logging
- OpenRouter, claves con tope de gasto: https://openrouter.ai/docs/guides/overview/auth/provisioning-api-keys
- Cloudflare Access, validar el token `Cf-Access-Jwt-Assertion` (claves, RS256, `aud`, `iss`, `exp`, `nbf`) y dónde está el AUD: https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/
- Cloudflare Access, crear una aplicación self-hosted: https://developers.cloudflare.com/cloudflare-one/applications/configure-apps/self-hosted-public-app/
- Cloudflare Access, rutas con comodín (`admin/*` no cubre `admin`): https://developers.cloudflare.com/cloudflare-one/policies/access/app-paths/
- Cloudflare Access, cookie `CF_Authorization` (SameSite None por defecto): https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/
- Cloudflare Pages, proteger `*.pages.dev` con Access: https://developers.cloudflare.com/pages/platform/known-issues/
- Cloudflare Pages, política de acceso para vistas previas: https://developers.cloudflare.com/pages/configuration/preview-deployments/
