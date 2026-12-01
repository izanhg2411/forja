# GymRise

*(antes «Forja»)*

**Registro de entrenamientos de fuerza con rangos, rachas y social.** Apunta cada serie en segundos, detecta tus récords automáticamente y mira tu progreso en cada ejercicio.

**Pruébala:** https://forja-theta-coral.vercel.app (botón «Probar la demo», sin registrarse)

Proyecto de portfolio de Izan (2.º de DAW). Aplicación web completa: interfaz, API REST, base de datos PostgreSQL, autenticación propia y pruebas automáticas.

## Qué hace

- **Panel de admin**: ver usuarios y sus entrenamientos, copiar tu rutina a otro, entrar en su cuenta para corregir su rutina o datos (con aviso visible y vuelta a tu cuenta con un toque; sesión de 2 h como máximo) y borrar cuentas escribiendo el nombre para confirmar. No se puede actuar sobre otros admins.

- **Registro rápido en el gimnasio**: botones grandes de ±2,5 kg y ±1 repetición, «repetir serie» con un toque, propuesta automática del peso y las repeticiones de la última vez y temporizador de descanso con vibración.
- **Récords automáticos**: calcula el 1RM estimado con la fórmula de Epley (peso × (1 + reps / 30)) y marca cada serie que supera tu mejor marca anterior.
- **Progreso**: gráfica por ejercicio (1RM estimado, peso máximo o volumen), récords, cambio desde el inicio y tabla de sesiones.
- **Panel**: racha de semanas seguidas, entrenamientos y volumen de los últimos 28 días, entrenamientos por semana y series por grupo muscular.
- **Objetivos del día**: antes de empezar, cada ejercicio de la rutina propone peso y repeticiones con doble progresión (si la última vez llegaste al tope del rango, toca subir peso).
- **Nota del 1 al 10 al terminar**: según el plan cumplido, el progreso frente a la última vez, los objetivos y los récords, con lo que ha ido bien y lo que ha faltado.
- **Calendario de la rutina**: icono con la fecha en la cabecera; mes con los días de entreno en círculo, entrenados, fallados y en descanso, y la nota de cada día.
- **Rutina semanal fija**: cada usuario guarda qué ejercicios hace cada día (series × repeticiones objetivo), puede copiar un día en otro y reordenar. El panel dice qué toca hoy y, al empezar, el entrenamiento muestra el plan y las series hechas de cada ejercicio.
- **Catálogo de más de 100 ejercicios** con su agarre o variante, grupo muscular y material (barra, mancuernas, polea, máquina…), con buscador. Cada usuario puede añadir los suyos.
- **Perfil con seguidores**: seguidores y seguidos, cuenta pública o privada (en la privada hay que aceptar a quien te sigue), racha, calendario de días entrenados, rutina y entrenamientos completos (pesos, series, repeticiones y descansos), y si está conectado.
- **Cuerpo con rangos por músculo**: dibujo SVG de frente y de espalda que se adapta al género, la altura y el peso, con cada músculo coloreado según su rango (Hierro → Élite), calculado con la mejor marca de cada ejercicio respecto al peso corporal.
- **Registro inicial y peso corporal**: género, fecha de nacimiento, altura y peso, con historial de peso editable. Edad, altura y peso solo se muestran si el usuario lo activa.
- **Racha según la rutina**: los días de descanso no la rompen. Si fallas un día de entreno, la salvas entrenando en tu siguiente día de descanso; si no, se rompe.
- **Importar y exportar en CSV** (Mi cuenta): trae tu historial de otra app o de tus notas, con revisión previa, sin duplicar lo que ya tengas; y descarga todos tus entrenamientos.
- **Panel de administración** (solo para la cuenta del dueño): usuarios registrados, registros por día, actividad y los entrenamientos de cada usuario.
- **Privacidad**: página de privacidad y opción de borrar la cuenta con todos sus datos.
- **Modo demo**: crea una cuenta temporal con 10 semanas de entrenamientos de ejemplo (con progresión, una semana de descarga y un día perdido). Se borra a las 24 horas.
- **Instalable (PWA)** en el móvil, con página sin conexión.

## Tecnologías

| Parte | Elección |
| --- | --- |
| Framework | Next.js 16 (App Router, componentes de servidor, rutas de API) y React 19 |
| Lenguaje | TypeScript en modo estricto |
| Base de datos | PostgreSQL: Neon en producción y PGlite (PostgreSQL embebido) en local y en pruebas |
| ORM y migraciones | Drizzle ORM y drizzle-kit |
| Validación | Zod, con mensajes en español |
| Gráficas | SVG hecho a mano, sin librerías |
| Pruebas | Vitest (unitarias e integración contra PostgreSQL real) y Playwright (extremo a extremo) |

## Seguridad

- Contraseñas con **bcrypt**. Sesiones con token aleatorio de 256 bits en una cookie `httpOnly` y `SameSite=Lax`; en la base de datos solo se guarda su hash SHA-256.
- **Cada consulta filtra por el usuario de la sesión**: nadie puede ver, cambiar ni borrar datos de otro (hay pruebas que lo comprueban).
- Las peticiones que cambian datos se rechazan si vienen de otro origen (protección CSRF).
- Límite de intentos de inicio de sesión y mismo tiempo de respuesta exista o no el correo.
- Cabeceras de seguridad (`X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`).

## Arrancarla en local

Necesitas Node.js 20 o superior. No hace falta instalar PostgreSQL: sin `DATABASE_URL` la app usa PGlite y crea la base de datos en la carpeta `.pglite`.

```bash
npm install
npm run dev
```

Abre http://localhost:3000 y pulsa **Probar la demo**.

## Pruebas

```bash
npm run lint       # comprobación de tipos
npm test           # unitarias e integración (PostgreSQL en memoria)
npm run build && npm run test:e2e   # extremo a extremo en Chrome
```

La integración continua de GitHub Actions ejecuta las cuatro en cada cambio.

## Despliegue

En Vercel con una base de datos de Neon: basta con definir `DATABASE_URL`. El comando `vercel-build` aplica las migraciones antes de compilar.

## Estructura

```
src/
  app/            páginas y rutas de la API (/api/...)
  components/     componentes de React
  db/             esquema de Drizzle, conexión y ejercicios base
  lib/            autenticación, acceso a datos, cálculos y validación
drizzle/          migraciones SQL
tests/            pruebas
```

## Nota

Desarrollada con ayuda de un asistente de IA (Claude), revisando y probando cada parte.
