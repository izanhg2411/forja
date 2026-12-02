# Kit de la cuenta de TikTok

## 1. Nombre de usuario (el @)

Son neutros: siguen valiendo si la app deja de llamarse GymRise. Están por orden de preferencia. Pruébalos al registrarte: TikTok te dice al momento si están libres.

| # | Usuario | Por qué |
|---|---|---|
| 1 | `@subederango` | Es la promesa de la app en una frase y se entiende sin contexto. |
| 2 | `@turangoengym` | Es la pregunta de los vídeos («¿qué rango tienes?»). |
| 3 | `@rangodegym` | Corto y fácil de buscar. |
| 4 | `@elrangodelgym` | Variante del 3 por si está cogido. |
| 5 | `@gymrango` | El más corto, aunque es el que tiene más probabilidades de estar cogido. |

Si están todos cogidos, añade `.app` al final (`@subederango.app`). Evita números y guiones bajos, porque parecen cuentas falsas.

**Nombre visible** (el que sale en grande, distinto del @): pon `GymRise`. Este sí se puede cambiar cuando quieras (TikTok deja cada 7 días), y el @ una vez cada 30 días.

## 2. Bio (máx. 80 caracteres)

Elige una:

1. `¿Qué rango tienes en el gym? 🏋️ Apunta tus series y sube de rango 👇` 
2. `Tu app de gym te dice cuándo subes de rango 📈 Gratis, link 👇`
3. `De Hierro a Élite 💪 La app que convierte el gym en un juego 👇`

Mi favorita es la 1, porque repite la pregunta de los vídeos.

**Enlace del perfil:** `https://forja-theta-coral.vercel.app`. Si TikTok no te deja poner enlace todavía (a veces lo exige para cuentas nuevas o con pocos seguidores), escribe en la bio «busca GymRise en Google» o pon el enlace en un comentario fijado.

**Foto de perfil:** `marketing/tiktok/foto-perfil.png`.

## 3. Primer vídeo (GymRise_TikTok_v3.mp4)

**Descripción** (copia y pega):

```
¿Sabes cuándo vas a subir de rango? 👀 Comenta tu banca y te digo tu rango 👇
#gym #gymtok #fitness #progreso #pressbanca #gymespaña #gymhumor
```

**Portada:** en TikTok, al publicar, toca «Seleccionar portada» y elige el momento de las insignias de rangos (Hierro → Élite). Si deja poner texto en la portada: «¿QUÉ RANGO TIENES?».

**Comentario fijado** (escríbelo tú nada más publicar y fíjalo):

```
Dime tu banca + tu peso y te digo tu rango 👇 (Hierro, Bronce, Plata, Oro, Platino, Diamante o Élite)
```

## 4. Cómo responder a los comentarios

Es la mejor promoción gratis: cada respuesta es contenido nuevo.

- Si alguien pone su marca (p. ej. «80 kg en banca, peso 75»), contesta con su rango y lo que le falta: «Eso es Oro 🥇. Con 80×5 ya serías Platino 💎». Usa la chuleta de abajo, o pásame la marca y te lo calculo con la fórmula exacta de la app (`src/lib/strength.ts`).
- A los mejores comentarios responde **con vídeo** (botón «Responder con vídeo» al mantener pulsado el comentario). Eso alimenta los vídeos 8 y 9 del calendario.
- No discutas con los que dicen que la app es una tontería: responde con humor o no respondas.

### Chuleta: rango en press banca

Divide su **máximo a 1 repetición** entre su **peso corporal**. Si dice una serie (p. ej. 70×8), calcula antes el máximo estimado: `peso × (1 + reps ÷ 30)` → 70 × 1,27 = 88,7 kg.

| Rango | Hombre (máx ÷ peso) | Mujer (máx ÷ peso) | Ej. hombre de 75 kg |
|---|---|---|---|
| Hierro | menos de 0,44 | menos de 0,26 | < 33 kg |
| Bronce | 0,44 | 0,26 | 33 kg |
| Plata | 0,70 | 0,42 | 53 kg |
| Oro | 0,96 | 0,58 | 72 kg |
| Platino | 1,23 | 0,74 | 92 kg |
| Diamante | 1,49 | 0,89 | 112 kg |
| Élite | 1,75 | 1,05 | 131 kg |

## 5. Normas para no meterse en líos

- Nada de vídeos de técnica hechos con IA ni consejos de técnica: una técnica mala lesiona.
- No prometas resultados («gana 10 kg en un mes»). La app predice con tus datos, no garantiza.
- Si sale música de verdad, usa solo la biblioteca de TikTok; la de nuestros vídeos es sintetizada y es nuestra.
- Si sales tú o tus amigos del gym, pide permiso antes de grabar a nadie (y nunca a desconocidos).
