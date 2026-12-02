export default function EditorSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="mb-6 h-9 w-56 rounded bg-neutral-200" />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <div className="h-14 rounded-md bg-white" />
          <div className="h-10 rounded-md bg-white" />
          <div className="h-24 rounded-md bg-white" />
          <div className="h-[460px] rounded-md bg-white" />
        </div>
        <div className="space-y-5">
          <div className="h-48 rounded-lg bg-white" />
          <div className="h-36 rounded-lg bg-white" />
          <div className="h-56 rounded-lg bg-white" />
        </div>
      </div>
    </div>
  );
}
