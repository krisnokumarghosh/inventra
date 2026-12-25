export default function DashboardPageHeader({ title, description }: { title: string; description: string }) {
  return (
    <header>
      <h1 className="type-h4">{title}</h1>
      <p className="mt-1 text-sm text-muted">{description}</p>
    </header>
  );
}
