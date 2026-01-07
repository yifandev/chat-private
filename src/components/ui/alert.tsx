export default function Alert({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="border border-red-900 bg-red-950/50 p-4 text-center">
      <p className="text-sm font-bold text-red-500">{title}</p>
      <p className="mt-1 text-xs text-zinc-500">{description}</p>
    </div>
  );
}
