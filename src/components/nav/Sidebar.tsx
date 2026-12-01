"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { logout } from "@/actions/auth";

const items = [
  { href: "/", label: "Overzicht", icon: HomeIcon },
  { href: "/klanten", label: "Klanten", icon: UsersIcon },
  { href: "/meetings", label: "Meetings", icon: MeetingIcon },
  { href: "/trajecten", label: "Trajecten", icon: BoardIcon },
  { href: "/uren", label: "Uren", icon: ClockIcon },
  { href: "/taken", label: "Taken", icon: CheckIcon },
];

export function Sidebar() {
  const pathname = usePathname() ?? "/";

  return (
    <aside className="flex w-full flex-shrink-0 flex-col border-b border-slate-200 bg-white md:h-screen md:w-56 md:border-b-0 md:border-r">
      <div className="px-5 py-4">
        <Link href="/" className="text-sm font-semibold text-slate-900">
          CRM
        </Link>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:gap-0.5 md:space-y-0.5 md:overflow-visible">
        {items.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm",
                active
                  ? "bg-slate-100 font-medium text-slate-900"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <form action={logout} className="px-3 pb-3 md:mt-auto md:pb-4">
        <button
          type="submit"
          className="w-full rounded-md px-3 py-2 text-left text-sm text-slate-500 hover:bg-slate-50 hover:text-slate-900"
        >
          Uitloggen
        </button>
      </form>
    </aside>
  );
}

// Minimalistische inline icoontjes (geen extra lib nodig).
function HomeIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="none" {...props}>
      <path d="M3 10l7-6 7 6v7a1 1 0 01-1 1h-4v-5H8v5H4a1 1 0 01-1-1v-7z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
function UsersIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="none" {...props}>
      <path d="M6 8a2.5 2.5 0 100-5 2.5 2.5 0 000 5zm0 2c-2.5 0-5 1.2-5 3.5V15h10v-1.5C11 11.2 8.5 10 6 10zm8-2a2 2 0 100-4 2 2 0 000 4zm0 2c-1 0-2 .2-2.8.6a4.6 4.6 0 011.8 2.9V15h6v-1.5c0-2-1.8-3.5-5-3.5z" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}
function BoardIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="none" {...props}>
      <rect x="3" y="4" width="4" height="12" rx="1" stroke="currentColor" strokeWidth="1.5" />
      <rect x="9" y="4" width="4" height="8" rx="1" stroke="currentColor" strokeWidth="1.5" />
      <rect x="15" y="4" width="2" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
function ClockIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="none" {...props}>
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 6v4l3 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
function CheckIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="none" {...props}>
      <path d="M4 10l4 4 8-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MeetingIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="none" {...props}>
      <rect x="3" y="4.5" width="14" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3 8.5h14M7 3v3M13 3v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
