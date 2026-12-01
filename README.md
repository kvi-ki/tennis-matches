# tennis-matches

## Development

Install dependencies

```shell
pnpm install
```

Run development

```shell
pnpm dev
```

## Probar en local

No hace falta ninguna cuenta (GitHub, Resend, Vercel):

```shell
pnpm install
pnpm dev          # http://localhost:3000
```

- Los datos se leen y escriben en `.data/leagueData.json` (ignorado por git), copiado de `public/leagueData.json` la primera vez. `pnpm data:reset` lo vuelve a copiar.
- Los jugadores salen de `PLAYERS` si está en `.env.local`; si no, de `.data/players.json` (la lista de jugadores, ver «Publicar») si tiene algún teléfono; si no, hay tres jugadores de prueba: `600000001` (Javier Salinas, admin), `600000002` (Alejandro Rodriguez) y `600000003` (Marc Ramon, en la división 6 de noviembre de 2026). La pantalla de entrar dice cuál se usa.
- Para cambiar algo, copia `.env.example` a `.env.local`; ahí están documentadas todas las variables.
- Desde el móvil (misma wifi): `pnpm dev:lan` y abre `http://<ip-de-tu-mac>:3000` (la ves con `ipconfig getifaddr en0` o en la línea `Network` que imprime Next).

## Publicar

Vercel despliega cada push a `main` en `tennis-matches.vercel.app`. Los resultados se guardan como commits en `public/leagueData.json` y la web los lee de GitHub en cada petición; `vercel.json` se salta el build cuando los commits desde el último despliegue solo tocan ese fichero, así que registrar resultados no redespliega.

### Lista de jugadores

`.data/players.json` (ignorado por git: los teléfonos no van al repo) es una lista de `{ name, phone, email, admin, division }`. `name` tiene que coincidir con el de la liga, `phone` va en cualquier formato, `email` es opcional y `division` es solo una pista. Para sacar el valor de `PLAYERS`:

```shell
pnpm -s players:env | pbcopy
```

Escribe solo el JSON en la salida y los avisos en pantalla: teléfonos no válidos o repetidos (entonces falla y no escribe nada), nombres que no están en la liga y cuántos jugadores se saltan por no tener teléfono. Otro fichero: `pnpm -s players:env ruta/players.json`.

### Requisitos

Un token de GitHub con escritura en `kvi-ki/tennis-matches`. Un token _fine-grained_ solo se puede crear para repos de tu cuenta:

- a) Recomendado: Victoria crea un token _fine-grained_ solo para `tennis-matches`, con «Contents: Read and write».
- b) Victoria transfiere el repo y lo creas tú igual (hay que volver a conectar el repo en Vercel).
- c) Un token clásico tuyo con `public_repo` (da escritura a todos tus repos públicos).

### Variables en Vercel

| Variable              | Valor                                                                                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `PLAYERS`             | la salida de `pnpm -s players:env`                                                                                     |
| `SESSION_SECRET`      | `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` (cambiarlo cierra todas las sesiones) |
| `GITHUB_TOKEN`        | el token                                                                                                               |
| `GITHUB_REPO`         | `kvi-ki/tennis-matches`                                                                                                |
| `GITHUB_BRANCH`       | `main`                                                                                                                 |
| `LEAGUE_TITLE`        | p. ej. `Liga Social Tenis`                                                                                             |
| `ALLOW_PHONE_SIGN_IN` | `true` (se entra solo con el móvil)                                                                                    |

Tras cambiar variables hay que redesplegar (Vercel → Deployments → ⋯ → Redeploy). Si no hay código nuevo desde el último despliegue, el _Ignored Build Step_ lo cancelaría: desmarca «Use project's Ignore Build Step» en ese diálogo.

### Comprobar tras desplegar

1. Abre `tennis-matches.vercel.app` y entra con tu móvil.
2. Registra un resultado de prueba: aparece un commit en `main` en GitHub, y en Vercel su despliegue sale cancelado por el _Ignored Build Step_.
3. Bórralo como admin (otro commit).

### Iframe del club

La web del club muestra la liga en un iframe: ahí la consulta funciona, pero entrar y registrar probablemente no (Safari y Chrome bloquean las cookies de otro dominio dentro de un iframe). Para entrar y registrar, `tennis-matches.vercel.app` directamente.

## Cerrar una temporada

1. Renombra `public/leagueData.json` a `public/leagueData-2026.json` y crea un `public/leagueData.json` nuevo para la temporada siguiente (en local, luego `pnpm data:reset`).
2. Añade `{ id: '2026', months: season2026 }` a `ARCHIVED_SEASONS` en `src/server/history.ts`, con su `import`.
3. Cambia `CURRENT_SEASON_ID` a `'2027'` en el mismo fichero.

## Ranking

```shell
node calculateRanking.js
```
