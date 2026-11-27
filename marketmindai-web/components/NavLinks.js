'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  ['/dashboard', 'Home'],
  ['/generate', 'Generate'],
  ['/campaigns', 'Campaigns'],
  ['/schedule', 'Schedule'],
  ['/email', 'Email builder'],
  ['/library', 'Library'],
  ['/analytics', 'Analytics'],
  ['/billing', 'Billing'],
  ['/brand', 'Brand'],
];

export default function NavLinks() {
  const path = usePathname();
  return (
    <nav className="navlinks" aria-label="Sections">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
