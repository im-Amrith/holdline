/**
 * A payment drawn as a road from you to the payee. Closed: a level-crossing barrier drops across it.
 * Open: the money travels along it.
 */
export function Barrier({ from, to, open = false }: { from: string; to: string; open?: boolean }) {
  return (
    <div className="overflow-hidden pt-6" aria-hidden="true">
      {!open && (
        <div className="relative h-14">
          <div className="absolute top-0 bottom-0 left-2 w-4 rounded-t bg-current" />
          <div className="boom absolute top-2 right-0 left-0 h-9 rounded border-2 border-ink" />
        </div>
      )}
      <div className={`flex items-center gap-3 border-current pt-2 text-lg font-bold ${open ? "" : "border-t-4"}`}>
        <span className="shrink-0">{from}</span>
        <span className="relative flex-1 border-t-4 border-dashed border-current">
          {open && <span className="traveller absolute -top-3 size-5 rounded-full bg-caution" />}
        </span>
        <span className="max-w-[60%] truncate">{to}</span>
      </div>
    </div>
  );
}
