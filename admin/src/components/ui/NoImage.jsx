import { Image as ImageIcon } from 'lucide-react';

export default function NoImage({
  icon: Icon = ImageIcon,
  label = '',
  className = '',
  iconSize = 20,
  style = {},
  ...props
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center bg-[var(--surface-2,#FAF7F2)] text-[var(--muted,#766A61)] select-none shrink-0 overflow-hidden ${className}`}
      style={{
        background: 'var(--surface-2, #FAF7F2)',
        ...style,
      }}
      {...props}
    >
      <Icon size={iconSize} strokeWidth={1.5} className="opacity-60 text-muted" />
      {label && (
        <span className="text-[9px] font-bold uppercase tracking-wider text-muted opacity-75 mt-0.5">
          {label}
        </span>
      )}
    </div>
  );
}
