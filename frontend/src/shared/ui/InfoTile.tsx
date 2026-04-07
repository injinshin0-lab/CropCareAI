import type { PropsWithChildren } from 'react';

type InfoTileProps = PropsWithChildren<{
  label?: string;
}>;

export function InfoTile({ label, children }: InfoTileProps) {
  return (
    <div className="rounded-2xl bg-slate-50 p-4">
      {label ? (
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</p>
      ) : null}
      <div className={label ? 'mt-2' : undefined}>{children}</div>
    </div>
  );
}
