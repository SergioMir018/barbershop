import { Scissors } from 'lucide-react';

export function Brand({ name, href = '/' }: { name: string; href?: string }) {
  return (
    <a className="brand" href={href}>
      <span className="brand-mark"><Scissors aria-hidden="true" size={21} strokeWidth={1.7} /></span>
      <span>{name}</span>
    </a>
  );
}
