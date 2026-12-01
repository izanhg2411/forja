import { sql } from 'drizzle-orm';
import {
  boolean, date, doublePrecision, index, integer, pgTable, real, serial, text, timestamp, uniqueIndex, uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('users_email_idx').on(sql`lower(${t.email})`)]);

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(), // hash SHA-256 del token; el token solo vive en la cookie
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}, (t) => [index('sessions_user_idx').on(t.userId)]);

export const MUSCLES = ['Pierna', 'Pecho', 'Espalda', 'Hombro', 'Brazo', 'Core', 'Cuerpo completo'] as const;

export const exercises = pgTable('exercises', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }), // null = ejercicio base
  name: text('name').notNull(),
  muscle: text('muscle').notNull(),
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

export type User = typeof users.$inferSelect;
export type Exercise = typeof exercises.$inferSelect;
export type Workout = typeof workouts.$inferSelect;
export type WorkoutSet = typeof sets.$inferSelect;
