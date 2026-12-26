/** Motifs géométriques originaux, calculés pour le projet. */
const f = (n: number) => Number(n.toFixed(2));

/** Khatim : étoile à huit branches née de deux carrés croisés. */
export function starPath(cx: number, cy: number, r: number): string {
  const inner = r * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);
  const pts = Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const radius = i % 2 === 0 ? r : inner;
    return `${f(cx + radius * Math.cos(a))} ${f(cy + radius * Math.sin(a))}`;
  });
  return `M${pts.join("L")}Z`;
}

/** Arc polylobé : n lobes le long d'un demi-cercle, puis deux piédroits. */
export function archPath(width: number, height: number, lobes: number, inset = 0): string {
  const cx = width / 2;
  const r = width / 2 - inset;
  const pts = Array.from({ length: lobes + 1 }, (_, i) => {
    const a = Math.PI - (i * Math.PI) / lobes;
    return [cx + r * Math.cos(a), r + inset - r * Math.sin(a) * 1.08 + r * 0.08] as const;
  });
  const chord = 2 * r * Math.sin(Math.PI / (2 * lobes));
  const arcs = pts.slice(1).map(([x, y]) => `A${f(chord * 0.56)} ${f(chord * 0.56)} 0 0 1 ${f(x)} ${f(y)}`).join("");
  const bottom = f(height - inset);
  return `M${f(pts[0]![0])} ${bottom}V${f(pts[0]![1])}${arcs}V${bottom}Z`;
}

/** Pavage étoile-et-croix : l'étoile touche les quatre bords du carreau. */
export function ZelligePattern({ id, size, star, cross, heart, grout }: {
  id: string; size: number; star: string; cross: string; heart: string; grout: string;
}) {
  return (
    <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
      <rect width={size} height={size} fill={cross} />
      <path d={starPath(size / 2, size / 2, size / 2)} fill={star} stroke={grout} strokeWidth={size * 0.035} />
      <path d={starPath(size / 2, size / 2, size * 0.24)} fill={heart} stroke={grout} strokeWidth={size * 0.025} />
    </pattern>
  );
}
