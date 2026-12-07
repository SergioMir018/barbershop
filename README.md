# Barbería La Esquina

Web en español para presentar una barbería. La portada está en `/`, el catálogo en `/servicios` y el editor privado en `/admin`. El contenido se guarda en SQLite y se publica al pulsar **Guardar y publicar**.

## Vista previa local

Requiere Node.js 24 o posterior y npm.

```sh
npm ci
npm run dev
```

Abre [la portada](http://localhost:3000/), [los servicios](http://localhost:3000/servicios) o [el panel de administración](http://localhost:3000/admin). Las fotografías generadas y el catálogo son contenido de ejemplo. Las animaciones de entrada y desplazamiento de la portada respetan la preferencia de movimiento reducido del navegador.

## Ubicación y WhatsApp

En `.env.local`, configura `BARBERIA_COORDINATES` como `latitud,longitud` para cargar el mapa en «Visítanos» y abrir la ruta en Google Maps. Puedes usar `BARBERIA_ADDRESS` como dirección visible. Si dejas las coordenadas vacías, Google Maps buscará esa dirección o la que esté guardada en el panel. Configura `BARBERIA_WHATSAPP` con el número internacional, incluido el código de país. Reinicia el servidor para aplicar los cambios.

Los valores válidos del entorno tienen prioridad sobre los del editor. Si una variable queda vacía, el sitio usa el valor guardado en SQLite. Puedes editar el horario, los perfiles de Instagram y Facebook y el mensaje inicial de WhatsApp desde el panel.

## Crear el administrador

1. Agrega a `.env.local` las variables de autenticación que figuran en `.env.example` y escribe tu correo en `ADMIN_EMAIL`.
2. Genera `BETTER_AUTH_SECRET` con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` y guarda el valor en `.env.local`.
3. Ejecuta `npm run admin:setup` en una terminal. Escribe la contraseña cuando se te pida. El comando prepara la base de datos de autenticación y crea la cuenta.
4. Reinicia el servidor local si estaba iniciado. Entra a `/admin` con tu correo y contraseña.

## Alojar la web

- Usa un servidor Node.js con un volumen persistente. Configura `DATABASE_PATH` con una ruta con permiso de escritura dentro del volumen. Puedes pasar el resto de la configuración como variables de entorno o mediante `.env.local`.
- Configura `BETTER_AUTH_URL` con el origen HTTPS de la web, por ejemplo `https://barberia.example.com`, y genera un secreto propio del servidor.
- Configura `BARBERIA_SITE_URL` con ese mismo origen antes de compilar. Next.js lo usa para las URLs canónicas, `/sitemap.xml` y `/robots.txt`.
- Ejecuta `npm ci`, `npm run admin:setup`, `npm run build` y `npm run start`, en ese orden. El proceso escucha en `localhost` de forma predeterminada. Sirve la web mediante un proxy HTTPS que preserve `Host` y sobrescriba `X-Real-IP` con la IP validada del cliente. Restringe el puerto de Next.js al proxy.
- Para una copia de seguridad del contenido, la foto y la cuenta, detén el proceso y guarda el archivo SQLite del volumen junto con cualquier archivo `-wal` que exista. Conserva las variables de entorno de producción en el sistema de secretos de tu servidor.

## Desplegar en Cloudflare Workers

OpenNext empaqueta la aplicación para el Worker `barbershop`. D1 guarda el contenido publicado, la foto, la cuenta y las sesiones. El binding `IMAGES` convierte a WebP al publicar una foto.

1. Ejecuta `npm ci`, `npx wrangler login` y `npx wrangler d1 create barberia` desde el repositorio. Si ya tienes esa base, usa el ID existente. Copia el ID a `d1_databases[0].database_id` en `wrangler.jsonc`.
2. Prepara la base y crea el administrador desde una terminal interactiva. Usa el mismo correo en el comando y en la variable `ADMIN_EMAIL` del Worker.

   ```sh
   npx wrangler d1 migrations apply DB --remote
   npm run admin:setup -- --d1 --remote --email admin@ejemplo.com
   ```

3. En **Settings → Variables and Secrets** del Worker, configura `BETTER_AUTH_URL` con `https://barbershop.sergiommirs.workers.dev`, `ADMIN_EMAIL` con el correo anterior y un nuevo `BETTER_AUTH_SECRET` como secreto. Configura también `BARBERIA_COORDINATES`, `BARBERIA_ADDRESS` y `BARBERIA_WHATSAPP` con los valores que quieras publicar. D1 arranca con el contenido de ejemplo y luego guarda lo que publiques desde el panel. El archivo SQLite local y su cuenta de prueba son independientes.
4. En **Settings → Build**, usa `npm run build:worker` como comando de compilación y `npm run deploy:worker` como comando de despliegue. Sube la configuración con el ID real de D1 a la rama conectada. Para publicar desde una terminal autenticada, ejecuta los mismos comandos en ese orden.
5. Si conectas otro dominio más adelante, actualiza `BETTER_AUTH_URL` con su origen HTTPS y configura `BARBERIA_SITE_URL` con ese origen en el entorno del build. Si renombras el Worker, actualiza tanto `name` como el servicio `WORKER_SELF_REFERENCE` en `wrangler.jsonc`.

Para probar D1 localmente, usa `npx wrangler d1 migrations apply DB --local` y `npm run admin:setup -- --d1 --local --email admin@ejemplo.com`. Crea un archivo `.dev.vars` con el correo, un secreto de prueba y `BETTER_AUTH_URL=http://localhost:8078`. Ejecuta `npm run build:worker` y `npm run preview:worker -- --port 8078`. La vista previa guarda su propia base en `.wrangler`.

## Comprobaciones

```sh
npm test
npm run typecheck
npm run build
```
