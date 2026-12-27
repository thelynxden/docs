import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Finder } from "./Finder.tsx";
import { Menu } from "./Menu.tsx";

interface Props { open: boolean; onClose(): void }
function Dialog({ open, onClose, label, className, children }: Props & { label: string; className: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) ref.current?.showModal(); else ref.current?.close(); }, [open]);
  return (
    <dialog ref={ref} aria-label={label} onClose={onClose} onClick={e => { if (e.target === ref.current) onClose(); }} className={`bg-frost text-ink backdrop:bg-ink/60 ${className}`}>
      {open && children}
    </dialog>
  );
}

export function SearchDialog({ go, ...props }: Props & { go(href: string): void }) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (props.open) input.current?.focus(); }, [props.open]);
  return (
    <Dialog {...props} label="Search the docs" className="mx-auto mt-[11vh] max-h-[80vh] w-[min(720px,100%-32px)] overflow-y-auto rounded-2xl p-3.5 open:animate-arrive">
      <Finder go={go} inputRef={input} />
    </Dialog>
  );
}

export function MenuDialog({ current, ...props }: Props & { current?: string }) {
  return (
    <Dialog {...props} label="Documentation menu" className="m-0 h-dvh max-h-none w-[min(330px,88vw)] p-[18px] open:animate-slide">
      <button onClick={props.onClose} className="mb-[22px] inline-flex items-center gap-2 rounded-[10px] px-4 py-1.5 text-base font-semibold shadow-[inset_0_0_0_1.5px_var(--color-ink)] hover:bg-ink hover:text-snow"><X />Close</button>
      <nav aria-label="Documentation"><Menu current={current} /></nav>
    </Dialog>
  );
}
