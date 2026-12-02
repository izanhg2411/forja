// Sin dependencias: se usa también en el navegador (botones ± del registro).
/** Cuánto subir de peso según el material. */
export function increment(equipment: string, weight: number) {
  switch (equipment) {
    case 'Mancuernas': return 2; // las mancuernas van de 2 en 2 kg
    case 'Polea': return 5; // las poleas suben de 5 en 5 kg
    case 'Kettlebell': return 4;
    case 'Peso corporal': return 0;
    case 'Máquina': return weight >= 100 ? 5 : 2.5;
    default: return 2.5;
  }
}
