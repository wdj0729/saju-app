import Link from 'next/link';

interface BackButtonProps {
  href: string;
  label: string;
}

export default function BackButton({ href, label }: BackButtonProps) {
  return (
    <Link
      href={href}
      className="min-h-11 inline-flex items-center shrink-0 text-muted text-sm hover:text-primary transition-colors"
    >
      ← {label}
    </Link>
  );
}
