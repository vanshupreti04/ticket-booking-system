export default function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-stamp-tint px-3 py-2 text-sm font-semibold text-stamp">
      {message}
    </p>
  );
}
