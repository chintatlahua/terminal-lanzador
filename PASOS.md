# Lanzador de la Terminal (para la tablet)

Una página que enciende tu Codespace y abre la Terminal en un toque. Sin Android Studio.

## 1. Publicar la página (una sola vez, desde el navegador de la Mac)
1. En github.com: **New repository**. Nombre: `terminal-lanzador`. **Public**. Crear.
2. **Add file → Upload files**. Arrastra los archivos de esta carpeta: `index.html`, `app.js`, `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png`. (El `PASOS.md` no hace falta.) **Commit changes**.
3. **Settings → Pages**. En «Build and deployment»: Source = *Deploy from a branch*, Branch = `main`, carpeta `/ (root)`. Guardar.
4. Espera 1 a 2 minutos. Tu página queda en `https://chintatlahua.github.io/terminal-lanzador/`.

Esta página no lleva ningún dato tuyo: ni el token ni código de la Terminal.

## 2. Crear el token (en GitHub, una sola vez)
Settings → Developer settings → Personal access tokens.

**Primero prueba el de acceso mínimo** (Fine-grained tokens → Generate new token):
- Repository access: **Only select repositories** → `terminal`.
- Permisos de repositorio: **Codespaces: Read** y **Codespaces lifecycle admin: Read and write**.
- Caducidad: la que prefieras (por ejemplo 90 días).

**Si el lanzador dice que no tiene permiso**, usa el token clásico (Tokens (classic)): marca solo el permiso `codespace` y ponle caducidad. Es más amplio (alcanza a todos tus Codespaces), pero sigue sin poder tocar tu código ni tus órdenes.

Copia el token que empieza con `github_pat_` o `ghp_`. No lo pegues en ningún chat.

## 3. En la tablet
1. Abre Chrome, entra a GitHub e inicia sesión (hace falta para que deje abrir el puerto privado).
2. Abre `https://chintatlahua.github.io/terminal-lanzador/`.
3. Pega el token una sola vez y pulsa **Guardar y continuar**.
4. Menú de Chrome (⋮) → **Instalar app** / **Añadir a pantalla de inicio**.

## Uso diario
Abre el ícono → **Encender y abrir**. Tarda 30 a 60 segundos y abre la Terminal sola. Al terminar, **Apagar Codespace** para no gastar tus horas gratis.

## Si pierdes la tablet
Revoca el token en GitHub (Settings → Developer settings → Personal access tokens → Revoke).
