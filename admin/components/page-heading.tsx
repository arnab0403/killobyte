// Names a section and explains what its numbers cover.
export function PageHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-2xl">{title}</h1>
      <p className="text-sm">{description}</p>
    </div>
  );
}
