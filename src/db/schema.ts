import { sql } from 'drizzle-orm';
import {
  jsonb,
  boolean, date, doublePrecision, index, integer, pgTable, real, serial, text, timestamp, uniqueIndex, uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  username: text('username'), // @usuario: único (sin distinguir mayúsculas), para distinguir a gente con el mismo nombre
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  isDemo: boolean('is_demo').notNull().default(false),
  isAdmin: boolean('is_admin').notNull().default(false),
  lastActiveAt: timestamp('last_active_at', { withTimezone: true }),
  // perfil
  gender: text('gender').$type<'hombre' | 'mujer' | 'otro'>(),
  birthDate: date('birth_date', { mode: 'string' }),
  heightCm: integer('height_cm'),
  isPrivate: boolean('is_private').notNull().default(true), // privada hasta que el usuario elija
  showBodyStats: boolean('show_body_stats').notNull().default(false),
  avatar: text('avatar'), // foto de perfil: imagen de 1024 px en data URL, sin servicio externo
  instagram: text('instagram'),
  tiktok: text('tiktok'),
  rankPicks: jsonb('rank_picks').$type<Record<string, number>>(), // músculo → ejercicio que elige para representarlo en «Cuerpo y rangos»
  gym: text('gym'), // gimnasio (texto libre) para el ranking de tu gym; null = no sale en ningún ranking
  onboardedAt: timestamp('onboarded_at', { withTimezone: true }),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('users_email_idx').on(sql`lower(${t.email})`), uniqueIndex('users_username_idx').on(sql`lower(${t.username})`)]);

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(), // hash SHA-256 del token; el token solo vive en la cookie
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  // si la sesión es de un admin «dentro» de la cuenta de otro usuario, aquí está el admin
  impersonatorId: uuid('impersonator_id').references(() => users.id, { onDelete: 'cascade' }),
}, (t) => [index('sessions_user_idx').on(t.userId)]);

/** Enlaces de un solo uso que se mandan por correo (confirmar correo, nueva contraseña). Solo se guarda el hash. */
export const emailTokens = pgTable('email_tokens', {
  id: text('id').primaryKey(), // hash SHA-256 del token
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind').$type<'verify' | 'reset'>().notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('email_tokens_user_idx').on(t.userId)]);

export const MUSCLES = [
  'Pecho', 'Espalda', 'Hombro', 'Bíceps', 'Tríceps', 'Antebrazo',
  'Cuádriceps', 'Femoral', 'Glúteo', 'Aductores', 'Gemelo', 'Core', 'Cuerpo completo',
] as const;

export const EQUIPMENT = ['Barra', 'Mancuernas', 'Polea', 'Máquina', 'Multipower', 'Barra Z', 'Peso corporal', 'Kettlebell', 'Otro'] as const;

export const exercises = pgTable('exercises', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }), // null = ejercicio base
  name: text('name').notNull(),
  muscle: text('muscle').notNull(),
  equipment: text('equipment').notNull().default(''),
}, (t) => [
  uniqueIndex('exercises_base_name_idx').on(sql`lower(${t.name})`).where(sql`${t.userId} is null`),
  uniqueIndex('exercises_user_name_idx').on(t.userId, sql`lower(${t.name})`).where(sql`${t.userId} is not null`),
]);

export const workouts = pgTable('workouts', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  date: date('date', { mode: 'string' }).notNull(),
  title: text('title').notNull().default(''),
  notes: text('notes').notNull().default(''),
  // día de la rutina del que sale este entrenamiento (si lo hay)
  routineDayId: integer('routine_day_id').references(() => routineDays.id, { onDelete: 'set null' }),
  // al terminar: nota del 1 al 10 y valoración
  finishedAt: timestamp('finished_at', { withTimezone: true }),
  score: integer('score'),
  review: jsonb('review').$type<WorkoutReview>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('workouts_user_date_idx').on(t.userId, t.date)]);

export const sets = pgTable('sets', {
  id: serial('id').primaryKey(),
  workoutId: integer('workout_id').notNull().references(() => workouts.id, { onDelete: 'cascade' }),
  exerciseId: integer('exercise_id').notNull().references(() => exercises.id, { onDelete: 'cascade' }),
  weight: doublePrecision('weight').notNull(),
  reps: integer('reps').notNull(),
  rpe: real('rpe'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('sets_workout_idx').on(t.workoutId), index('sets_exercise_idx').on(t.exerciseId)]);

// ---------- Rutina semanal fija (una por usuario) ----------

export const routines = pgTable('routines', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull().default('Mi rutina'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('routines_user_idx').on(t.userId)]);

/** Un día de la semana de la rutina. weekday: 1 = lunes … 7 = domingo. Sin ejercicios = descanso. */
export const routineDays = pgTable('routine_days', {
  id: serial('id').primaryKey(),
  routineId: integer('routine_id').notNull().references(() => routines.id, { onDelete: 'cascade' }),
  weekday: integer('weekday').notNull(),
  title: text('title').notNull().default(''),
}, (t) => [uniqueIndex('routine_days_weekday_idx').on(t.routineId, t.weekday)]);

export const routineItems = pgTable('routine_items', {
  id: serial('id').primaryKey(),
  dayId: integer('day_id').notNull().references(() => routineDays.id, { onDelete: 'cascade' }),
  exerciseId: integer('exercise_id').notNull().references(() => exercises.id, { onDelete: 'cascade' }),
  position: integer('position').notNull().default(0),
  sets: integer('sets').notNull().default(3),
  reps: text('reps').notNull().default('8-12'),
}, (t) => [index('routine_items_day_idx').on(t.dayId)]);

// ---------- Seguir ----------

/** A sigue a B. pending si B tiene la cuenta privada y aún no lo ha aceptado. */
export const follows = pgTable('follows', {
  id: serial('id').primaryKey(),
  followerId: uuid('follower_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  followingId: uuid('following_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  status: text('status').$type<'pending' | 'accepted'>().notNull().default('accepted'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex('follows_pair_idx').on(t.followerId, t.followingId),
  index('follows_following_idx').on(t.followingId),
]);

/** Historial de peso corporal (el último es el actual). */
export const bodyWeights = pgTable('body_weights', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  date: date('date', { mode: 'string' }).notNull(),
  weightKg: doublePrecision('weight_kg').notNull(),
}, (t) => [uniqueIndex('body_weights_user_date_idx').on(t.userId, t.date)]);

/** Objetivos de PR en el calendario: «el martes 9, press banca 100 × 1». Conseguido = se calcula con las series. */
export const prGoals = pgTable('pr_goals', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  exerciseId: integer('exercise_id').notNull().references(() => exercises.id, { onDelete: 'cascade' }),
  date: date('date', { mode: 'string' }).notNull(),
  weight: doublePrecision('weight').notNull(),
  reps: integer('reps').notNull(),
  createdOn: date('created_on', { mode: 'string' }).notNull(),
}, (t) => [index('pr_goals_user_date_idx').on(t.userId, t.date)]);

// ---------- Publicaciones ----------

export const POST_KINDS = ['entreno', 'progreso', 'puntuame', 'tecnica', 'corrigeme'] as const;
export type PostKind = (typeof POST_KINDS)[number];

/** Publicación con foto o vídeo: «entreno hecho», «ya se me nota la espalda», «puntuadme el pecho», técnica… */
export const posts = pgTable('posts', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind').$type<PostKind>().notNull(),
  caption: text('caption').notNull().default(''),
  mediaType: text('media_type').$type<'image' | 'video'>(),
  mediaUrl: text('media_url'), // URL de Vercel Blob (o data URL de la foto si no hay Blob, en local/tests)
  exerciseId: integer('exercise_id').references(() => exercises.id, { onDelete: 'set null' }),
  workoutId: integer('workout_id').references(() => workouts.id, { onDelete: 'set null' }),
  bestCommentId: integer('best_comment_id'), // «Mejor corrección» elegida por el autor
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('posts_user_idx').on(t.userId, t.createdAt), index('posts_created_idx').on(t.createdAt)]);

export const postLikes = pgTable('post_likes', {
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
}, (t) => [uniqueIndex('post_likes_pair_idx').on(t.postId, t.userId)]);

export const postComments = pgTable('post_comments', {
  id: serial('id').primaryKey(),
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  parentId: integer('parent_id'), // respuesta a otro comentario
  body: text('body').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('post_comments_post_idx').on(t.postId)]);

/** Nota del 1 al 10 en las publicaciones «Puntúame». */
export const postRatings = pgTable('post_ratings', {
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  score: integer('score').notNull(),
}, (t) => [uniqueIndex('post_ratings_pair_idx').on(t.postId, t.userId)]);

export const reports = pgTable('reports', {
  id: serial('id').primaryKey(),
  reporterId: uuid('reporter_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  postId: integer('post_id').references(() => posts.id, { onDelete: 'cascade' }),
  commentId: integer('comment_id').references(() => postComments.id, { onDelete: 'cascade' }),
  reason: text('reason').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/** A bloquea a B: no se ven las publicaciones ni los comentarios del otro. */
export const blocks = pgTable('blocks', {
  blockerId: uuid('blocker_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  blockedId: uuid('blocked_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
}, (t) => [uniqueIndex('blocks_pair_idx').on(t.blockerId, t.blockedId)]);

// ---------- Contacto ----------

/** Mensajes del formulario de contacto (dudas, problemas, sugerencias). Solo los ve el admin. */
export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  email: text('email').notNull(),
  topic: text('topic').$type<'duda' | 'problema' | 'sugerencia' | 'otro'>().notNull(),
  body: text('body').notNull(),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ---------- Retos 1 contra 1 (gana quien más mejora su PR en %) ----------

export const challenges = pgTable('challenges', {
  id: serial('id').primaryKey(),
  creatorId: uuid('creator_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  opponentId: uuid('opponent_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  exerciseId: integer('exercise_id').notNull().references(() => exercises.id, { onDelete: 'cascade' }),
  weeks: integer('weeks').notNull(),
  status: text('status').$type<'pending' | 'active' | 'declined' | 'cancelled'>().notNull().default('pending'),
  // al aceptar: fechas y el PR (1RM estimado) de cada uno al empezar
  startDate: date('start_date', { mode: 'string' }),
  endDate: date('end_date', { mode: 'string' }),
  creatorBase: doublePrecision('creator_base'),
  opponentBase: doublePrecision('opponent_base'),
  endNotified: boolean('end_notified').notNull().default(false), // aviso de fin ya enviado
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('challenges_creator_idx').on(t.creatorId), index('challenges_opponent_idx').on(t.opponentId)]);

// ---------- Liga semanal (opcional): divisiones, puntos por semana, suben 3 y bajan 3 ----------

export const leagueMembers = pgTable('league_members', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  division: integer('division').notNull().default(0), // 0 bronce … 4 diamante
  joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Resultado de cada semana cerrada (la semana se cierra una vez, la primera visita después del domingo). */
export const leagueResults = pgTable('league_results', {
  id: serial('id').primaryKey(),
  week: date('week', { mode: 'string' }).notNull(), // lunes de la semana
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  division: integer('division').notNull(),
  points: integer('points').notNull(),
  place: integer('place').notNull(),
  move: integer('move').notNull(), // +1 sube, 0 se queda, -1 baja
  notified: boolean('notified').notNull().default(false), // aviso del resultado ya enviado
}, (t) => [uniqueIndex('league_results_week_user_idx').on(t.week, t.userId)]);

export const leagueWeeks = pgTable('league_weeks', {
  week: date('week', { mode: 'string' }).primaryKey(),
  closedAt: timestamp('closed_at', { withTimezone: true }).notNull().defaultNow(),
});

// ---------- Notificaciones push (avisos en el móvil) ----------

/** Cada dispositivo donde el usuario activó los avisos. */
export const pushSubscriptions = pgTable('push_subscriptions', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  endpoint: text('endpoint').notNull(),
  p256dh: text('p256dh').notNull(),
  auth: text('auth').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('push_subscriptions_endpoint_idx').on(t.endpoint), index('push_subscriptions_user_idx').on(t.userId)]);

/** Qué avisos quiere cada usuario (si no hay fila, todos activados). */
export const notifyPrefs = pgTable('notify_prefs', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  retos: boolean('retos').notNull().default(true),
  liga: boolean('liga').notNull().default(true),
  peso: boolean('peso').notNull().default(true),
  lastWeighReminder: date('last_weigh_reminder', { mode: 'string' }),
});

/** Claves que la app genera ella sola la primera vez (las de los avisos push). */
export const appKeys = pgTable('app_keys', {
  name: text('name').primaryKey(),
  value: text('value').notNull(),
});

export type WorkoutReview = {
  score: number;
  headline: string;
  good: string[];
  missing: string[];
  parts: { label: string; points: number; max: number }[];
};

export type User = typeof users.$inferSelect;
export type Exercise = typeof exercises.$inferSelect;
export type Workout = typeof workouts.$inferSelect;
export type WorkoutSet = typeof sets.$inferSelect;
export type RoutineDay = typeof routineDays.$inferSelect;
export type RoutineItem = typeof routineItems.$inferSelect;
