import type { ImportRow } from './importer';

/**
 * Convierte notas escritas a mano (bloc de notas del móvil, WhatsApp…) en filas de importación.
 * Sin IA ni servicios externos: reglas para los formatos que la gente usa de verdad, por ejemplo
 *
 *   Lunes 3/11 - Pecho                 VIERNES 27 NOVIEMBRE 2026
 *   Press banca 80x8, 80x8, 75x10      Press banca: 3 SERIES - 1x8 con 50kg / 2x6 con 60kg
 *   Sentadilla 3x5 100kg               Dominadas: 10, 8, 7
 *   Curl martillo                      Remo 60kg: 10-10-8
 *   14 x 10                            Prensa 120 x 12 x 3
 *
 * Lo que no entiende lo devuelve en `unread` para que la persona lo vea antes de importar.
 */

const MONTHS: Record<string, number> = {
  enero: 1, ene: 1, febrero: 2, feb: 2, marzo: 3, mar: 3, abril: 4, abr: 4, mayo: 5, may: 5, junio: 6, jun: 6,
  julio: 7, jul: 7, agosto: 8, ago: 8, septiembre: 9, setiembre: 9, sep: 9, sept: 9, octubre: 10, oct: 10,
  noviembre: 11, nov: 11, diciembre: 12, dic: 12,
};
const WEEKDAY = /^(lunes|martes|miercoles|jueves|viernes|sabado|domingo|lun|mar|mie|jue|vie|sab|dom)\b\.?,?\s*/;

/** Minúsculas y sin tildes. */
export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

function iso(y: number, m: number, d: number) {
  const s = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const dt = new Date(s + 'T12:00:00Z');
  return dt.getUTCMonth() + 1 === m && dt.getUTCDate() === d && y >= 2000 && y <= 2100 ? s : null;
}

/** Sin año: el más reciente que no sea futuro. */
function withYear(m: number, d: number, today: string) {
  const y = Number(today.slice(0, 4));
  const a = iso(y, m, d);
  return a && a <= today ? a : iso(y - 1, m, d);
}

/** Si la línea empieza por una fecha, la fecha y lo que queda (el nombre del entreno). */
export function readDate(line: string, today: string): { date: string; rest: string } | null {
  // misma longitud en el original y en la versión sin tildes, para poder recortar el título del original
  const o = line.replace(/\s+/g, ' ').trim();
  const full = norm(o);
  const s = full.replace(/^[#*•\-–=\s]+/, '').replace(WEEKDAY, '');
  let m: RegExpMatchArray | null;
  let date: string | null = null;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})\b/))) date = iso(+m[1], +m[2], +m[3]);
  else if ((m = s.match(/^(\d{1,2})[/.\-](\d{1,2})(?:[/.\-](\d{2}|\d{4}))?(?![\d.,x×*])/))) {
    const y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : null;
    date = y ? iso(y, +m[2], +m[1]) : withYear(+m[2], +m[1], today);
  } else if ((m = s.match(/^(\d{1,2})\s*(?:de\s+)?([a-z]{3,10})\.?(?:\s*(?:de|del)?\s*(\d{4}))?\b/)) && MONTHS[m[2]]) {
    date = m[3] ? iso(+m[3], MONTHS[m[2]], +m[1]) : withYear(MONTHS[m[2]], +m[1], today);
  }
  if (!date || !m) return null;
  const start = full.length - s.length + m[0].length;
  const rest = (full.length === o.length ? o : full).slice(start);
  return { date, rest: rest.replace(/^[\s\-–:|,.()]+|[\s\-–:|,()]+$/g, '').slice(0, 80) };
}

export type ParsedSet = { weight: number; reps: number; note: string };

const N = String.raw`(\d+(?:[.,]\d+)?)`;
const KG = String.raw`\s*(?:kg|kgs|kilos?)`;
const X = String.raw`\s*[x×*]\s*`;
const num = (v: string) => Number(v.replace(',', '.'));

/**
 * Las series de un trozo de texto, en orden. Entiende:
 *  «3x10 con 60kg» / «2x8 @ 60» (series × reps con peso), «60kg x 8» y «60 x 8» (peso × reps),
 *  «60x10x3» (peso × reps × series), «60kg: 10, 8, 8» (peso y lista de reps), «10, 8, 8» (sin peso).
 */
export function readSets(text: string): ParsedSet[] {
  let t = ' ' + text.replace(/\b\d+\s*series?\b\s*[-:]?/gi, ' ').replace(/\bserie\s*\d+\s*[:.\-]?/gi, ' ') + ' ';
  const found: { at: number; sets: ParsedSet[] }[] = [];
  const noteAt = (from: number) => {
    const tail = t.slice(from, from + 30).toLowerCase();
    return [/\(?\bpr\b\)?/.test(tail) ? 'PR' : '', /al fallo/.test(tail) ? 'al fallo' : '', /con ayuda/.test(tail) ? 'con ayuda' : ''].filter(Boolean).join('; ');
  };
  const take = (re: RegExp, make: (m: RegExpExecArray) => ParsedSet[] | null) => {
    const r = new RegExp(re.source, 'gi');
    let m: RegExpExecArray | null;
    while ((m = r.exec(t))) {
      const sets = make(m);
      if (sets?.length) {
        const note = noteAt(m.index + m[0].length);
        found.push({ at: m.index, sets: note ? sets.map((s) => ({ ...s, note })) : sets });
        t = t.slice(0, m.index) + ' '.repeat(m[0].length) + t.slice(m.index + m[0].length); // que no se lea dos veces
      }
    }
  };
  const rep = (n: number, w: number, r: number) => (n >= 1 && n <= 15 && r >= 1 && r <= 100 && w >= 0 && w <= 600 ? Array.from({ length: n }, () => ({ weight: w, reps: r, note: '' })) : null);

  // 1) series × reps con/@ peso: «3x10 con 60kg», «1x8 con 22,5kg», «4x8 @ 60»
  take(new RegExp(String.raw`(\d+)${X}(\d+)\s*(?:\(con ayuda\)\s*)?(?:con|@|a)\s*${N}(?:${KG})?`), (m) => rep(+m[1], num(m[3]), +m[2]));
  // 2) peso con kg × reps (× series): «60kg x 8», «60 kg x 10 x 3»
  take(new RegExp(String.raw`${N}${KG}${X}(\d+)(?:${X}(\d+))?`), (m) => rep(m[3] ? +m[3] : 1, num(m[1]), +m[2]));
  // 3) series × reps y el peso aparte con kg: «3x10 60kg», «60kg 3x10»
  take(new RegExp(String.raw`(\d+)${X}(\d+)\s+${N}${KG}`), (m) => (+m[1] <= 10 ? rep(+m[1], num(m[3]), +m[2]) : null));
  take(new RegExp(String.raw`${N}${KG}\s+(\d+)${X}(\d+)`), (m) => (+m[2] <= 10 ? rep(+m[2], num(m[1]), +m[3]) : null));
  // 4) peso: lista de reps: «60kg: 10, 8, 8», «60kg 10-10-8», «60: 10/8/8»
  take(new RegExp(String.raw`${N}(?:${KG})?\s*(?::|-|–|\s)\s*((?:\d{1,2}\s*[,/\-–]\s*)+\d{1,2})(?![\d.,]|\s*[x×*])`), (m) => {
    const reps = m[2].split(/[,/\-–]/).map((x) => +x.trim());
    const w = num(m[1]);
    return reps.every((r) => r >= 1 && r <= 100) && w <= 600 ? reps.map((r) => ({ weight: w, reps: r, note: '' })) : null;
  });
  // 5) tres números: peso × reps × series «60x10x3»
  take(new RegExp(String.raw`${N}${X}(\d+)${X}(\d+)`), (m) => rep(+m[3], num(m[1]), +m[2]));
  // 6) dos números «AxB»: si A parece un peso (decimales o > 10) es peso × reps; si no, series × reps sin peso
  take(new RegExp(String.raw`${N}${X}(\d+)`), (m) => {
    const a = num(m[1]), b = +m[2];
    return /[.,]/.test(m[1]) || a > 10 ? rep(1, a, b) : rep(a, 0, b);
  });
  // 7) solo repeticiones (ejercicios sin peso): «10, 8, 8»
  if (!found.length) {
    const only = t.match(/^\s*((?:\d{1,2}\s*[,/\-–]\s*)+\d{1,2})\s*(?:reps?)?\s*$/i);
    if (only) found.push({ at: 0, sets: only[1].split(/[,/\-–]/).map((x) => ({ weight: 0, reps: +x.trim(), note: '' })).filter((s) => s.reps >= 1 && s.reps <= 100) });
  }
  return found.sort((a, b) => a.at - b.at).flatMap((f) => f.sets);
}

export type NotesResult = { rows: ImportRow[]; unread: { line: number; text: string }[]; days: number };

/** Lee el texto entero: fechas, ejercicios y series. */
export function parseNotes(text: string, today: string): NotesResult {
  const rows: ImportRow[] = [], unread: NotesResult['unread'] = [];
  let day: { date: string; title: string } | null = null;
  let exercise: string | null = null;
  // un nombre suelto espera series debajo; si no llegan, se avisa de esa línea
  let pending: { line: number; text: string } | null = null;
  const flush = () => { if (pending) unread.push(pending); pending = null; };
  const dates = new Set<string>();
  const lines = text.replace(/\r/g, '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw) continue;
    const line = i + 1;
    const d = readDate(raw, today);
    if (d && !/\d\s*[x×*]\s*\d/.test(d.rest)) {
      flush();
      day = { date: d.date, title: d.rest };
      dates.add(d.date);
      exercise = null;
      continue;
    }
    // quitar viñetas y numeración: «1.», «-», «•», «1)»
    const clean = raw.replace(/^(?:[-•*·]+|\d{1,2}[.)](?=\s))\s*/, '');
    const startsWithNumber = /^\d/.test(clean) || /^serie\b/i.test(clean);
    let name: string | null = null, setText = clean;
    if (!startsWithNumber) {
      const colon = clean.indexOf(':');
      const firstNum = clean.search(/\d/);
      if (colon > 0 && (firstNum < 0 || colon < firstNum)) { name = clean.slice(0, colon); setText = clean.slice(colon + 1); }
      else if (firstNum > 0) { name = clean.slice(0, firstNum); setText = clean.slice(firstNum); }
      else { name = clean; setText = ''; }
      name = name.replace(/[\s\-–:(]+$/, '').trim();
    }
    const sets = setText ? readSets(setText) : [];
    if (name && name.length > 1) {
      if (!day) { unread.push({ line, text: raw }); continue; }
      flush();
      exercise = name.slice(0, 60);
      if (!sets.length) { pending = { line, text: raw }; continue; }
    }
    if (!sets.length) {
      if (!name || !day) unread.push({ line, text: raw });
      continue;
    }
    if (!day || !exercise) { unread.push({ line, text: raw }); continue; }
    pending = null;
    for (const s of sets) {
      rows.push({ line, date: day.date, title: day.title, exercise, muscle: '', equipment: '', weight: s.weight, reps: s.reps, rpe: null, notes: s.note });
    }
  }
  flush();
  unread.sort((a, b) => a.line - b.line);
  return { rows, unread, days: dates.size };
}

// ---------- reconocer el ejercicio del catálogo ----------

/** Nombres que la gente escribe → ejercicio del catálogo. */
export const ALIASES: Record<string, string> = {
  'banca': 'Press banca', 'press de banca': 'Press banca', 'press plano': 'Press banca', 'bench': 'Press banca', 'bench press': 'Press banca',
  'press banca mancuernas': 'Press banca con mancuernas', 'press plano mancuernas': 'Press banca con mancuernas',
  'inclinado': 'Press inclinado con mancuernas', 'press inclinado': 'Press inclinado con mancuernas', 'incline press': 'Press inclinado con mancuernas',
  'press inclinado barra': 'Press inclinado con barra', 'press inclinado multipower': 'Press inclinado en multipower',
  'chest press': 'Press de pecho en máquina', 'press pecho maquina': 'Press de pecho en máquina',
  'aperturas': 'Aperturas con mancuernas', 'pectoral': 'Peck deck en máquina', 'peck deck': 'Peck deck en máquina', 'contractor': 'Contractor en máquina',
  'cruces': 'Cruces en polea alta', 'cruces polea': 'Cruces en polea alta', 'fondos': 'Fondos en paralelas',
  'muerto': 'Peso muerto', 'deadlift': 'Peso muerto', 'peso muerto rumano': 'Peso muerto rumano', 'rumano': 'Peso muerto rumano', 'rdl': 'Peso muerto rumano',
  'dominadas': 'Dominadas pronas', 'dominada': 'Dominadas pronas', 'pull ups': 'Dominadas pronas', 'chin ups': 'Dominadas supinas',
  'jalon': 'Jalón al pecho con agarre abierto', 'jalon al pecho': 'Jalón al pecho con agarre abierto', 'jalon pecho': 'Jalón al pecho con agarre abierto',
  'lat pulldown': 'Jalón al pecho con agarre abierto', 'pull down': 'Jalón en máquina',
  'remo': 'Remo con barra', 'remo barra': 'Remo con barra', 'remo mancuerna': 'Remo con mancuerna a una mano', 'remo gironda': 'Remo Gironda con agarre cerrado',
  'remo polea': 'Remo Gironda con agarre cerrado', 'remo bajo': 'Remo Gironda con agarre cerrado', 'remo maquina': 'Remo en máquina', 'remo en t': 'Remo en T',
  'militar': 'Press militar', 'press militar': 'Press militar', 'press militar mancuernas': 'Press militar con mancuernas', 'shoulder press': 'Press de hombro en máquina',
  'laterales': 'Elevaciones laterales con mancuernas', 'elevaciones laterales': 'Elevaciones laterales con mancuernas', 'laterales polea': 'Laterales en polea',
  'laterales maquina': 'Laterales en máquina', 'frontales': 'Elevaciones frontales con mancuernas', 'pajaros': 'Pájaros con mancuernas', 'reverse fly': 'Reverse fly en máquina',
  'face pull': 'Face pull', 'encogimientos': 'Encogimientos con mancuernas', 'arnold': 'Press Arnold',
  'curl': 'Curl con mancuernas', 'biceps': 'Curl con mancuernas', 'curl biceps': 'Curl con mancuernas', 'curl de biceps': 'Curl con mancuernas',
  'curl barra': 'Curl de bíceps con barra', 'biceps barra': 'Curl de bíceps con barra', 'curl barra z': 'Curl con barra Z', 'martillo': 'Curl martillo con mancuernas',
  'curl martillo': 'Curl martillo con mancuernas', 'predicador': 'Curl predicador con barra Z', 'curl predicador': 'Curl predicador con barra Z',
  'curl bayesian': 'Curl Bayesian en polea', 'curl polea': 'Curl en polea con barra recta', 'biceps polea': 'Curl en polea con barra recta',
  'triceps': 'Extensión de tríceps en polea con barra V', 'triceps polea': 'Extensión de tríceps en polea con barra V', 'triceps cuerda': 'Extensión de tríceps en polea con cuerda',
  'triceps barra': 'Extensión de tríceps en polea con barra recta', 'press frances': 'Press francés con barra Z', 'frances': 'Press francés con barra Z',
  'patada triceps': 'Patada de tríceps con mancuerna', 'extension triceps': 'Extensión de tríceps en polea con barra V',
  'sentadilla': 'Sentadilla', 'sentadillas': 'Sentadilla', 'squat': 'Sentadilla', 'sentadilla frontal': 'Sentadilla frontal', 'bulgara': 'Sentadilla búlgara',
  'sentadilla bulgara': 'Sentadilla búlgara', 'bulgaras': 'Sentadilla búlgara', 'goblet': 'Sentadilla goblet', 'hack': 'Hack squat', 'hacka': 'Hack squat', 'pendulo': 'Sentadilla péndulo',
  'prensa': 'Prensa en máquina', 'leg press': 'Prensa en máquina', 'extension cuadriceps': 'Extensión de cuádriceps en máquina', 'extensiones': 'Extensión de cuádriceps en máquina',
  'cuadriceps': 'Extensión de cuádriceps en máquina', 'leg extension': 'Extensión de cuádriceps en máquina',
  'femoral': 'Femoral en máquina tumbado', 'femoral tumbado': 'Femoral en máquina tumbado', 'femoral sentado': 'Femoral en máquina sentado', 'curl femoral': 'Femoral en máquina tumbado',
  'leg curl': 'Femoral en máquina sentado', 'zancadas': 'Zancadas con mancuernas', 'lunges': 'Zancadas con mancuernas',
  'hip thrust': 'Hip thrust', 'hip': 'Hip thrust', 'patada gluteo': 'Patada de glúteo en polea', 'abductores': 'Abductores en máquina', 'abductor': 'Abductores en máquina',
  'aductores': 'Aductores en máquina', 'aductor': 'Aductores en máquina', 'adductor': 'Aductores en máquina',
  'gemelo': 'Gemelo en máquina de pie', 'gemelos': 'Gemelo en máquina de pie', 'gemelo sentado': 'Gemelo en máquina sentado',
  // nombres de máquinas en inglés (Technogym, Hammer…)
  'row': 'Remo en máquina', 'low row': 'Remo en máquina', 'seated row': 'Remo en máquina', 'upper back': 'Remo en máquina', 'lower back': 'Lumbar en máquina',
  'vertical traction': 'Jalón en máquina', 'iso lateral bench press': 'Press de pecho en máquina', 'wide chest press': 'Press de pecho en máquina',
  'incline chest press': 'Press inclinado en máquina', 'iso lateral shoulder press': 'Press de hombro en máquina', 'delts machine': 'Laterales en máquina',
  'arm curl': 'Curl predicador en máquina', 'arm extension': 'Extensión de tríceps en máquina', 'seated dip': 'Fondos en máquina', 'rear kick': 'Patada de glúteo en máquina',
  'prone leg curl': 'Femoral en máquina tumbado', 'seated leg curl': 'Femoral en máquina sentado', 'pec fly': 'Peck deck en máquina', 'rear delt': 'Reverse fly en máquina',
  'remo bajo maquina': 'Remo en máquina', 'remo polea triangular': 'Remo Gironda con agarre cerrado', 'aperturas maquina': 'Contractor en máquina',
  'triceps trenzas': 'Extensión de tríceps en polea con cuerda', 'triceps barra triangular': 'Extensión de tríceps en polea con barra V', 'barra triangular': 'Extensión de tríceps en polea con barra V',
  'triceps barra plana': 'Extensión de tríceps en polea con barra recta', 'elevaciones cuadriceps': 'Extensión de cuádriceps en máquina', 'biceps sentado': 'Curl con mancuernas',
  'biceps barra recta': 'Curl de bíceps con barra', 'press militar maquina': 'Press de hombro en máquina',
  'abdominales': 'Crunch', 'abs': 'Crunch', 'crunch polea': 'Crunch en polea', 'plancha': 'Plancha (segundos)', 'rueda': 'Rueda abdominal',
};

const STOP = new Set(['con', 'en', 'de', 'del', 'la', 'el', 'al', 'a', 'y', 'los', 'las', 'agarre']);
const SYN: Record<string, string> = { mancuerna: 'mancuernas', maquinas: 'maquina', multi: 'multipower', smith: 'multipower', poleas: 'polea', barras: 'barra' };
/** Palabras sin tildes, sin las de relleno y en singular («extensiones» → «extension»). */
const stem = (w: string) => (w.length > 5 && w.endsWith('es') ? w.slice(0, -2) : w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w);
const tokens = (s: string) => norm(s).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter((w) => w && !STOP.has(w)).map((w) => stem(SYN[w] ?? w));

/**
 * El ejercicio del catálogo (o de los tuyos) que corresponde a lo que escribiste, o null si no se parece a ninguno.
 * Primero los nombres de siempre (alias), luego el que más palabras comparta.
 */
export function matchExercise(written: string, names: string[]) {
  const key = norm(written).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const exact = names.find((n) => norm(n) === norm(written));
  if (exact) return exact;
  const alias = ALIASES[key] ?? ALIASES[key.replace(/\b(con|en|de|del|la|el|al)\b/g, ' ').replace(/\s+/g, ' ').trim()]
    ?? ALIASES[key.replace(/\b(unilateral|sentado|de pie|technogym|hammer|discos|polea|maquina)\b/g, ' ').replace(/\b(con|en|de|del)\b/g, ' ').replace(/\s+/g, ' ').trim()];
  if (alias && names.includes(alias)) return alias;
  const w = tokens(written);
  if (!w.length) return null;
  let best: string | null = null, score = 0;
  for (const n of names) {
    const c = tokens(n);
    const common = w.filter((x) => c.includes(x)).length;
    if (!common) continue;
    // cuántas de tus palabras están, y que no sobren muchas del catálogo
    const s = common / w.length - (c.length - common) * 0.08;
    if (s > score) { score = s; best = n; }
  }
  return score >= 0.66 ? best : null;
}

// ---------- para los ejercicios que no están en el catálogo: adivinar grupo y material ----------

const GUESS_MUSCLE: [RegExp, string][] = [
  [/biceps|curl(?!.*(femoral|pierna|leg))|arm curl/, 'Bíceps'], [/tricep|frances|fondos|dip|extension.*brazo|arm extension|patada.*tricep/, 'Tríceps'],
  [/pecho|banca|chest|aperturas|contractor|pec|cruce/, 'Pecho'], [/remo|jalon|dominad|espalda|row|traction|pull|back|lumbar/, 'Espalda'],
  [/hombro|militar|lateral|pajaro|delt|shoulder|face pull|press arnold/, 'Hombro'], [/femoral|leg curl|peso muerto rumano/, 'Femoral'],
  [/cuadricep|sentadilla|prensa|squat|zancada|leg press|leg extension|bulgara/, 'Cuádriceps'], [/gluteo|hip thrust|kick|patada/, 'Glúteo'],
  [/gemelo|calf|pantorrilla/, 'Gemelo'], [/abdom|crunch|plancha|core|oblicu/, 'Core'], [/aductor|abductor/, 'Aductores'], [/antebrazo|muñeca|wrist/, 'Antebrazo'],
];
const GUESS_EQUIPMENT: [RegExp, string][] = [
  [/maquina|machine|technogym|hammer|iso.?lateral|seated|prone|vertical/, 'Máquina'], [/polea|cable|cuerda|trenza|jalon/, 'Polea'],
  [/mancuerna|dumbbell/, 'Mancuernas'], [/multipower|smith/, 'Multipower'], [/barra z/, 'Barra Z'], [/barra|barbell/, 'Barra'],
  [/dominad|fondos|flexion|plancha|peso corporal/, 'Peso corporal'], [/kettlebell|pesa rusa/, 'Kettlebell'],
];
export function guessKind(name: string) {
  const n = norm(name);
  return {
    muscle: GUESS_MUSCLE.find(([r]) => r.test(n))?.[1] ?? 'Cuerpo completo',
    equipment: GUESS_EQUIPMENT.find(([r]) => r.test(n))?.[1] ?? 'Otro',
  };
}

/**
 * Pone a cada fila el nombre del ejercicio del catálogo que le corresponde (o el suyo tal cual, con grupo y material adivinados).
 * Devuelve qué nombres se han reconocido, para enseñarlo antes de importar.
 */
export function resolveExercises(rows: ImportRow[], names: string[]) {
  const cache = new Map<string, string | null>();
  const matched: { from: string; to: string }[] = [];
  for (const r of rows) {
    const k = norm(r.exercise);
    if (!cache.has(k)) {
      const to = matchExercise(r.exercise, names);
      cache.set(k, to);
      if (to && norm(to) !== k) matched.push({ from: r.exercise, to });
    }
    const to = cache.get(k);
    if (to) r.exercise = to;
    else Object.assign(r, guessKind(r.exercise));
  }
  return matched;
}
