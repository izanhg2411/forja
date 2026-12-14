/** Datos estructurados (schema.org) en JSON-LD. Solo hechos comprobables: nada de valoraciones ni descargas. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
