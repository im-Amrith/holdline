/** A payment drawn as a road from you to the payee, with a level-crossing barrier across it. */
export function Barrier({ from, to }: { from: string; to: string }) {
  return (
    <div className="overflow-hidden pt-6" aria-hidden="true">
      <div className="relative h-14">
        <div className="absolute top-0 bottom-0 left-2 w-4 rounded-t bg-ink" />
        <div className="boom absolute top-2 right-0 left-0 h-9 rounded border-2 border-ink" />
      </div>
      <div className="flex items-center gap-3 border-t-4 border-ink pt-2 text-lg font-bold">
        <span className="shrink-0">{from}</span>
        <span className="flex-1 border-t-4 border-dashed border-ink" />
        <span className="max-w-[60%] truncate">{to}</span>
      </div>
    </div>
  );
}
