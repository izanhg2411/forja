import type { Metadata } from 'next';
import { getDb } from '@/db';
import { EQUIPMENT, MUSCLES } from '@/db/schema';
import { ExerciseManager } from '@/components/ExerciseManager';
import { getUser } from '@/lib/auth';
import { listExercises } from '@/lib/data';

export const metadata: Metadata = { title: 'Ejercicios' };

export default async function ExercisesPage() {
  const user = (await getUser())!;
  const list = await listExercises(await getDb(), user.id);
  return (
    <div className="stack" style={{ gap: '1.5rem' }}>
      <div>
        <h1>Ejercicios</h1>
        <p className="muted" style={{ marginTop: '0.4rem' }}>{list.length} ejercicios con sus agarres y variantes. Si falta alguno, añádelo.</p>
      </div>
      <ExerciseManager initial={list.map((e) => ({ id: e.id, name: e.name, muscle: e.muscle, equipment: e.equipment, own: e.userId !== null }))} muscles={[...MUSCLES]} equipment={[...EQUIPMENT]} />
    </div>
  );
}
