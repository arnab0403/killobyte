type StatTileProps = { label: string; value: string; detail?: string };

// Shows one headline number with its context.
export function StatTile({ label, value, detail }: StatTileProps) {
  return (
    <section className="flex flex-col gap-2 rounded-2xl border bg-background p-5 shadow-sm">
      <p className="text-sm">{label}</p>
      <strong className="text-3xl font-semibold">{value}</strong>
      {detail && <p className="text-xs">{detail}</p>}
    </section>
  );
}
