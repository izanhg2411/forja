import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { coachReport, plateaus, rankUps, trendPerWeek, weeklyVolume, weightForE1rm, type CoachSession } from '@/lib/coach';
import { e1rm } from '@/lib/calc';
import { parseCsv } from '@/lib/importer';
import { BASE_EXERCISES } from '@/db/seed-base';

const S = (date: string, name: string, muscle: string, equipment: string, sets: [number, number][], exerciseId = name.length): CoachSession =>
  ({ date, exerciseId, name, muscle, equipment, sets: sets.map(([weight, reps]) => ({ weight, reps })) });

describe('coach', () => {
  it('la fórmula al revés devuelve el peso', () => {
    expect(weightForE1rm(e1rm(80, 8), 8)).toBeCloseTo(80, 0);
    expect(weightForE1rm(100, 1)).toBe(100);
  });

  it('calcula la pendiente semanal', () => {
    const pts = [0, 7, 14, 21].map((d, i) => ({ day: d, value: 100 + i * 2 }));
    expect(trendPerWeek(pts)).toBeCloseTo(2, 5);
    expect(trendPerWeek(pts.slice(0, 2))).toBeNull();
  });

  it('dice la serie exacta para subir de rango y cuándo', () => {
    // press banca subiendo 2,5 kg por semana, 75 kg de peso corporal
    const ss = [0, 1, 2, 3, 4, 5].map((w) => S(`2026-10-${String(1 + w * 7).padStart(2, '0')}`, 'Press banca', 'Pecho', 'Barra', [[70 + w * 2.5, 8]]));
    const [up] = rankUps(ss, 75, 'hombre', '2026-11-08');
    expect(up.muscle).toBe('Pecho');
    expect(up.target.reps).toBe(8);
    // la serie propuesta de verdad alcanza el siguiente rango
    const needed = (up.to.min / up.from.min) > 0 ? up.to.min * 1.75 * 75 : 0;
    expect(e1rm(up.target.weight, 8)).toBeGreaterThanOrEqual(needed - 0.1);
    expect(up.target.weight % 2.5).toBe(0);
    expect(up.perWeek).toBeGreaterThan(1.5);
    expect(up.eta).not.toBeNull();
  });

  it('detecta estancamientos y propone algo', () => {
    const ss = ['2026-10-01', '2026-10-08', '2026-10-15', '2026-10-22', '2026-10-29'].map((d, i) =>
      S(d, 'Sentadilla', 'Cuádriceps', 'Barra', [[i === 0 ? 100 : 97.5, 5]]));
    const [p] = plateaus(ss, 80, '2026-11-01');
    expect(p.exercise).toBe('Sentadilla');
    expect(p.sessions).toBe(4);
    expect(p.advice).toMatch(/8–10 repeticiones/);
  });

  it('no marca estancado lo que sigue mejorando', () => {
    const ss = ['2026-10-01', '2026-10-08', '2026-10-15', '2026-10-22', '2026-10-29'].map((d, i) => S(d, 'Sentadilla', 'Cuádriceps', 'Barra', [[100 + i, 5]]));
    expect(plateaus(ss, 80, '2026-11-01')).toHaveLength(0);
  });

  it('cuenta series por músculo y semana', () => {
    const ss = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23'].map((d) => S(d, 'Press banca', 'Pecho', 'Barra', [[60, 8], [60, 8], [60, 8]]));
    const v = weeklyVolume(ss, '2026-11-28').find((x) => x.muscle === 'Pecho')!;
    expect(v.perWeek).toBe(3);
    expect(v.status).toBe('poco');
  });

  it('avisa del desequilibrio empuje/tirón', () => {
    const ss = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23'].flatMap((d) => [
      S(d, 'Press banca', 'Pecho', 'Barra', Array(12).fill([60, 8])),
      S(d, 'Remo con barra', 'Espalda', 'Barra', [[60, 8], [60, 8]]),
    ]);
    const r = coachReport(ss, 75, 'hombre', '2026-11-28');
    expect(r.insights.some((i) => i.kind === 'balance' && i.text.includes('pecho'))).toBe(true);
  });

  const notes = 'tests/fixtures/notas-izan.csv';
  it.skipIf(!existsSync(notes))('funciona con un historial real', () => {
    const { rows } = parseCsv(readFileSync(notes, 'utf8'));
    const map = new Map<string, CoachSession>();
    const ids = new Map<string, number>();
    for (const r of rows) {
      if (!r.exercise || !r.reps) continue;
      const base = BASE_EXERCISES.find((b) => b.name.toLowerCase() === r.exercise.toLowerCase());
      if (!ids.has(r.exercise)) ids.set(r.exercise, ids.size + 1);
      const k = `${r.date}:${r.exercise}`;
      const s = map.get(k) ?? S(r.date, r.exercise, r.muscle || base?.muscle || 'Cuerpo completo', r.equipment || base?.equipment || 'Máquina', [], ids.get(r.exercise)!);
      s.sets.push({ weight: r.weight ?? 0, reps: r.reps });
      map.set(k, s);
    }
    const r = coachReport([...map.values()], 80, 'hombre', '2026-12-01');
    console.log(JSON.stringify({ headline: r.headline, ups: r.ups.slice(0, 4).map((u) => `${u.muscle} ${u.from.label}->${u.to.label} ${u.exercise} ${u.target.weight}x${u.target.reps} +${u.missingKg} ${u.perWeek}/sem eta ${u.eta}`), plateaus: r.plateaus.slice(0, 3).map((p) => `${p.exercise} ${p.sessions}`), insights: r.insights.map((i) => i.text), vol: r.volume.map((v) => `${v.muscle}:${v.perWeek}`).join(' ') }, null, 1));
    expect(r.ups.length).toBeGreaterThan(3);
  });
});
