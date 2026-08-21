import { Image as ImageIcon } from 'lucide-react';

export default function NoImage({ icon: Icon = ImageIcon, label = 'No Image', className = '', iconSize = 32 }) {
  return (
    <div className={`flex flex-col items-center justify-center bg-[#E6E2DC] text-ink gap-1 ${className}`}>
      <Icon size={iconSize} strokeWidth={1.5} className="text-muted" />
      {label && <span className="text-[10px] font-bold uppercase tracking-wider text-muted">{label}</span>}
    </div>
  );
}
