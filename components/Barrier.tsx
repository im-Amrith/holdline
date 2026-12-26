/**
 * A payment drawn as a road from you to the payee. Closed: a level-crossing barrier drops across it
 * under a flashing signal. Open: the money travels along it.
 */
export function Barrier({ from, to, open = false }: { from: string; to: string; open?: boolean }) {
  return (
    <div className="overflow-hidden pt-5" aria-hidden="true">
      {!open && (
        <div className="relative h-24">
          <div className="absolute top-3 bottom-0 left-[1.35rem] w-3 bg-linear-to-r from-[#3d4a45] via-[#13231e] to-black" />
          <div className="absolute top-0 left-0 z-10 flex gap-2 rounded-full bg-black px-2 py-1.5 shadow-lg"><i className="lamp" /><i className="lamp" /></div>
          <div className="boom absolute right-1 bottom-3 left-0 h-9 rounded-md" />
        </div>
      )}
      <div className={`flex items-center gap-3 border-current pt-2.5 text-lg font-bold ${open ? "" : "border-t-4"}`}>
        <span className="shrink-0">{from}</span>
        <span className="relative flex-1 border-t-4 border-dotted border-current">
          {open && <span className="traveller absolute -top-3.5 size-6 rounded-full bg-caution shadow-[0_0_1rem_0.2rem_rgb(255_200_30/0.7)]" />}
        </span>
        <span className="max-w-[60%] truncate">{to}</span>
      </div>
    </div>
  );
}
