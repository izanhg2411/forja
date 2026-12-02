# Calendario de TikTok: 3 semanas, 9 vídeos

Tres vídeos por semana: **lunes, miércoles y viernes**, publicados entre las **19:00 y las 21:00** (cuando la gente sale del gym o está tirada en el sofá). Al principio la constancia pesa más que la perfección.

Tipos de vídeo:

- 🎬 **Animado**: hecho con `marketing/video/` (estilo del vídeo 1: ritmo pausado, voz `em_alex`, subtítulos con palabras en amarillo). Lo genero yo.
- 📱 **Grabación de pantalla**: lo grabas tú con el móvil usando la app de verdad. Te dejo el guion de qué tocar y qué decir.
- 💬 **Respuesta**: responde a un comentario con vídeo. Depende de lo que comente la gente.

| Día | # | Vídeo | Tipo | Duración |
|---|---|---|---|---|
| Sem. 1 · Lun | 1 | ¿Cuánto levantas en banca? (ya hecho, v3) | 🎬 | 65 s |
| Sem. 1 · Mié | 2 | Tipos de gente en el gym según su rango | 🎬 | ~50 s |
| Sem. 1 · Vie | 3 | Le pregunto a la app cuándo levanto 100 kg | 📱 | ~30 s |
| Sem. 2 · Lun | 4 | Lo que dice tu racha de ti | 🎬 | ~45 s |
| Sem. 2 · Mié | 5 | Mi entreno de hoy, puntuado del 1 al 10 | 📱 | ~30 s |
| Sem. 2 · Vie | 6 | Cuando dices que no saltas pierna… | 🎬 | ~40 s |
| Sem. 3 · Lun | 7 | El día de piernas: expectativa vs. realidad | 🎬 | ~40 s |
| Sem. 3 · Mié | 8 | Os digo vuestro rango (respuesta a comentarios) | 💬 | ~40 s |
| Sem. 3 · Vie | 9 | Mi amigo vs. yo: ¿quién sube antes de rango? | 📱/🎬 | ~45 s |

Si un vídeo funciona mucho mejor que los demás, cambia el calendario: haz una **parte 2** de ese en vez del siguiente previsto.

Formato de los guiones: **Voz** es lo que dice la voz en off; en **Subtítulo**, lo que va entre `*asteriscos*` sale en amarillo; **En pantalla** es lo que se ve. Al pasarlo a `script.json`, «gym» se escribe «yim» y «GymRise» se escribe «Yim Rais» en `say`.

---

## Vídeo 2 · Tipos de gente en el gym según su rango 🎬

✅ Hecho: `marketing/video/guiones/rangos.json` + `escenas/rangos.js` (≈60 s). El guion final está en el JSON.

**Descripción:** `¿Cuál eres tú? Sé sincero 👀 #gym #gymtok #gymhumor #fitness #gymespaña #rangos`
**Comentario fijado:** `Yo soy Oro en pecho y Hierro en gemelo 💀 ¿Y tú?`

| Escena | Voz | Subtítulo | En pantalla |
|---|---|---|---|
| hook | En el gym hay siete tipos de personas. Según su rango. | En el gym hay *siete* tipos de personas… según su *rango.* | Sala de gym (`room()`), 7 insignias en fila que aparecen una a una. |
| hierro | Hierro. Lleva tres semanas. Pregunta para qué sirve cada máquina… y se sienta en todas al revés. | *Hierro.* Se sienta en las máquinas *al* *revés.* | `person()` sentado del revés en una máquina, insignia gris `badge('#7d8590','HIERRO')`. |
| bronce | Bronce. Ya tiene rutina. La sacó de un vídeo de treinta segundos. | *Bronce.* Su rutina sale de un vídeo de *30* *segundos.* | Persona mirando un `phone()` con un vídeo diminuto. Insignia bronce. |
| plata | Plata. Ha descubierto la creatina. Y te lo va a contar. | *Plata.* Ha descubierto la *creatina.* Y te lo va a *contar.* | Persona hablando a otra que se aleja despacio. Insignia plata. |
| oro | Oro. Straps, cinturón y rodilleras… para hacer curl de bíceps. Con dos kilos. | *Straps,* *cinturón* y *rodilleras…* Con *dos* *kilos.* | Persona con muchos accesorios levantando una mancuerna pequeñita. Insignia oro. |
| platino | Platino. Lleva una libreta. Apunta hasta lo que come entre series. | *Platino.* Lo apunta *todo.* | Persona con libreta gigante. Insignia platino. |
| diamante | Diamante. No habla. Solo asiente. Y te corrige la técnica con la mirada. | *Diamante.* No habla. Te corrige *con* *la* *mirada.* | Persona seria con los ojos entornados; la otra se encoge. Insignia diamante. |
| elite | Y Élite. Nadie sabe a qué hora entrena. Nadie le ha visto llegar. Simplemente… está. | *Élite.* Nadie le ha visto llegar. Simplemente… *está.* | Silueta en contraluz, `room(1)` oscura, insignia rosa brillante. |
| cta | ¿Y tú cuál eres? En Yim Rais cada músculo tiene su rango. Comenta el tuyo. | ¿Y tú *cuál* *eres?* Comenta ↓ | Logo + figura del cuerpo coloreada por rangos. «Gratis · link en el perfil». |

---

## Vídeo 3 · Le pregunto a la app cuándo levanto 100 kg 📱

Grabación de pantalla real (tu cuenta, no la demo, porque es más creíble). Graba con la grabación de pantalla del móvil y añade la voz en la propia app de TikTok o hablando tú.

**Antes de grabar:** en Ajustes del móvil activa «No molestar» para que no salgan notificaciones, y comprueba que no se ve tu correo en ningún sitio.

1. **(0–3 s)** Texto grande encima: «¿Cuándo levanto 100 kg en banca?». Tú (voz): «Le he preguntado a mi app de gym cuándo voy a levantar cien kilos».
2. **(3–12 s)** Abres GymRise → pestaña **Progreso** → **🎯 Tu coach**. Haces scroll despacio hasta Pecho. Voz: «Mira mis datos de las últimas doce semanas…».
3. **(12–22 s)** Te paras en la serie que te sube de rango y la fecha. Haz zoom al editar (pellizcar en el editor de TikTok). Voz: «Dice que con [X × Y] subo a [rango]… el [fecha]».
4. **(22–30 s)** Tu cara (cámara frontal) mirando a cámara: «Me lo apunto. Si el [fecha] no lo levanto, os lo digo en un vídeo. Seguidme para verlo».

**Descripción:** `Os dejo la fecha aquí para que me lo recordéis 📅 #gym #pressbanca #gymtok #progreso #reto100kg`

> Esto abre una serie: el día de la fecha subes el vídeo de si lo has conseguido o no (funciona en los dos casos).

---

## Vídeo 4 · Lo que dice tu racha de ti 🎬

✅ Hecho: `marketing/video/guiones/racha.json` + `escenas/racha.js` (≈51 s). El guion final está en el JSON; respecto a esta tabla cambia el de 7 días (chat con «Mamá», «Tu ex», «Tu jefe» y «El del butano») y el de 365 días (la rutina con patas).

**Descripción:** `La de 1 día duele 💀 ¿Cuál es la tuya? #gym #gymtok #gymhumor #racha #disciplina`

| Escena | Voz | Subtítulo | En pantalla |
|---|---|---|---|
| hook | Lo que dice tu racha del gym de ti. | Lo que dice tu *racha* de ti. | `flame()` grande en el centro con un número que sube. |
| r1 | Un día. Te has apuntado en enero. Ya sabemos cómo acaba esto. | *1* *día.* Te apuntaste en *enero.* | Llama diminuta. Calendario que pasa de enero a febrero y la llama se apaga. |
| r7 | Siete días. Ya le has dicho a todo el mundo que vas al gym. A todo el mundo. | *7* *días.* Se lo has dicho a *todo* *el* *mundo.* | Persona hablando con varios muñecos que bostezan. |
| r30 | Treinta días. Ya no preguntas si hoy toca. Preguntas qué toca. | *30* *días.* Ya no preguntas *si* toca. Preguntas *qué* toca. | Llama mediana. `phone()` con «Hoy: Pierna». |
| r100 | Cien días. Has cancelado planes por no perder la racha. Y no te arrepientes. | *100* *días.* Has cancelado *planes.* | Llama grande. Mensaje de chat: «¿Salimos?» → «No, me rompes la racha». |
| r365 | Trescientos sesenta y cinco días. Ya no eres una persona. Eres una rutina con patas. | *365.* Eres una *rutina* *con* *patas.* | Llama enorme y dorada, persona con aura. |
| twist | Ah, y en Yim Rais los días de descanso no te rompen la racha. Porque descansar también es entrenar. | Los días de *descanso* no te rompen la racha. | `phone()` con la racha y un día de descanso marcado en el calendario. |
| cta | ¿Cuántos días llevas tú? Te leo. | ¿Cuántos *días* llevas? Comenta ↓ | Logo + «Gratis · link en el perfil». |

---

## Vídeo 5 · Mi entreno de hoy, puntuado del 1 al 10 📱

Grabación de pantalla real al terminar un entreno.

1. **(0–3 s)** Texto: «Mi app me pone nota al terminar el entreno». Tú, sudado, cámara frontal: «Vamos a ver qué nota me pone hoy».
2. **(3–15 s)** Pantalla del entreno → botón de terminar → aparece la **nota** y la tarjeta con lo bueno y lo que faltó. Lee en voz alta lo que te diga.
3. **(15–25 s)** Reacción sincera. Si es buena nota: «Un [nota]. Me lo merezco». Si es mala: «Un [nota]… Y encima tiene razón». (La mala suele funcionar mejor.)
4. **(25–30 s)** «Mañana toca [lo que diga la app]. ¿Qué nota os pondríais vosotros hoy?»

**Descripción:** `Sin piedad 😭 ¿Qué nota te pondrías hoy? #gym #gymtok #fitness #gymespaña`

> Puedes repetir este formato cada semana como sección fija («La nota del viernes»).

---

## Vídeo 6 · Cuando dices que no saltas pierna… 🎬

✅ Hecho: `marketing/video/guiones/piernas.json` + `escenas/piernas.js` (≈38 s). Los personajes son Dani (voz `em_santa`) y Laura (voz `ef_dora`); el final añade «¿De la semana pasada?» / «De la de antes».

Sketch al estilo «Cuando dices que estudias informática…»: dos muñecos en un salón.

**Descripción:** `Los datos no mienten 📊 #gym #gymhumor #legday #gymtok #pierna`

| Escena | Voz | Subtítulo | En pantalla |
|---|---|---|---|
| hook | Cuando le dices a tu amigo que tú nunca te saltas la pierna. | Cuando dices que *nunca* te saltas *pierna.* | `room()`, dos `person()` en un sofá. |
| claim | Yo entreno pierna todas las semanas, tío. Todas. | «Yo entreno pierna *todas* *las* *semanas.*» | El amigo A con brazos enormes y piernas finitas (escalar piernas). |
| doubt | Ah, ¿sí? Vamos a mirarlo. | «Ah, ¿sí? Vamos a *mirarlo.*» | El amigo B saca el móvil (`phone()`). |
| data | Pecho: Platino. Bíceps: Diamante. Cuádriceps… Hierro. | Pecho *Platino.* Bíceps *Diamante.* Cuádriceps… *Hierro.* | Figura del cuerpo en el móvil: arriba de colores, piernas grises. Sonido de error. |
| last | Último día de pierna: hace veintitrés días. | Último día de pierna: hace *23* *días.* | Calendario con un solo día marcado lejos. |
| excuse | Es que… el domingo tenía agujetas de la semana anterior. | «Es que tenía *agujetas*…» | Amigo A sudando, gota de sudor animada. |
| cta | En Yim Rais, la app te avisa cuando llevas días sin entrenar un músculo. No hay excusas. ¿Tú cuántos días llevas sin pierna? | ¿Cuántos días llevas *sin* *pierna?* Comenta ↓ | Logo + aviso de «Tu coach: llevas 12 días sin entrenar Cuádriceps». |

---

## Vídeo 7 · El día de piernas: expectativa vs. realidad 🎬

**Descripción:** `La bajada de escaleras no la cuento 💀 #legday #gymhumor #gym #gymtok`

| Escena | Voz | Subtítulo | En pantalla |
|---|---|---|---|
| hook | El día de pierna. Expectativa contra realidad. | Día de pierna: *expectativa* vs. *realidad.* | Pantalla partida en dos, izquierda dorada, derecha gris. |
| e1 | Expectativa: llegas motivado, con tu música, listo para romperlo. | *Expectativa:* llegas *motivado.* | Izquierda: persona entrando con gafas de sol. |
| r1 | Realidad: llevas diez minutos mirando la sentadilla desde lejos. | *Realidad:* diez minutos *mirando* la sentadilla. | Derecha: persona escondida detrás de una columna. |
| e2 | Expectativa: récord personal en sentadilla. | Expectativa: *récord.* | Izquierda: insignia «+100 XP» y confeti. |
| r2 | Realidad: haces la serie, y te sientas en el suelo a pensar en tus decisiones. | Realidad: sentado en el suelo *pensando* *en* *tu* *vida.* | Derecha: persona sentada en el suelo, nubecita gris. |
| e3 | Expectativa: sales caminando como un campeón. | Expectativa: sales como un *campeón.* | Izquierda: persona saliendo con capa. |
| r3 | Realidad: las escaleras. | Realidad: *las* *escaleras.* | Derecha: persona bajando escaleras de lado agarrada a la barandilla. |
| twist | Pero al día siguiente abres la app… y has subido a Plata en cuádriceps. Ha merecido la pena. | …y has subido a *Plata* en cuádriceps. | `phone()` con el aviso de subida de rango y `badge()` plata. |
| cta | ¿Tú eres más de expectativa o de realidad? | ¿Expectativa o *realidad?* Comenta ↓ | Logo. |

---

## Vídeo 8 · Os digo vuestro rango 💬

Responde con vídeo (mantén pulsado el comentario → «Responder con vídeo») a 3–4 comentarios en los que la gente haya puesto su marca.

1. Sale el comentario en pantalla (TikTok lo pone solo).
2. Tú, cámara frontal o voz sobre la app abierta: «[Nombre] dice 90 kilos en banca pesando 80. Eso es… Oro. Te faltan 8 kilos para Platino».
3. Calcula con la chuleta de `kit.md` o pásame las marcas y te preparo las respuestas antes de grabar.
4. Final: «Si quieres que te diga el tuyo, déjalo en comentarios. Y si no te lo crees, pruébalo tú, es gratis».

**Descripción:** `Seguid dejando vuestras marcas, os respondo a todos 👇 #gym #pressbanca #gymtok #rangos`

---

## Vídeo 9 · Mi amigo vs. yo: ¿quién sube antes de rango? 📱/🎬

Necesitas a un amigo del gym (por ejemplo EGO) que use la app **y esté de acuerdo en salir** (o que salga solo su nombre).

1. **(0–5 s)** Animado: dos `person()` cara a cara con un «VS» en medio. Voz: «Mi amigo y yo estamos en Oro en pecho. Hemos apostado: el que suba antes a Platino, invita a cenar».
2. **(5–20 s)** Grabación: los dos perfiles en la app (pestaña **Social** → su perfil), con las figuras de rangos. La pantalla de **Tu coach** de cada uno con la fecha estimada.
3. **(20–35 s)** «La app dice que yo subo el [fecha] y él el [fecha]. Ya veremos».
4. **(35–45 s)** «¿Con quién vais? Os actualizo en dos semanas».

**Descripción:** `La cena está en juego 🍔 ¿Quién gana? #gym #gymtok #gymbros #reto #gymespaña`

> Esto da para una serie de varias partes y anima a la gente a apuntar a sus amigos (sirve como prueba del programa de referidos).

---

## Después de las 3 semanas

Mira en **TikTok Studio** (en la app: Perfil → ☰ → TikTok Studio → Estadísticas) qué vídeos han tenido más **tiempo de visualización** y **comentarios**, no solo vistas, y pásamelo. Con eso preparamos las semanas 4 a 6 repitiendo lo que funcione.
