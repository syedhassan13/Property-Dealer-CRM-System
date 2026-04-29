"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

interface SidebarProps {
  role: string;
  onClose: () => void;
}

const adminLinks = [
  { href: "/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/dashboard/leads", label: "Leads", icon: "👥" },
  { href: "/dashboard/agents", label: "Agents", icon: "🧑‍💼" },
  { href: "/dashboard/leads/new", label: "New Lead", icon: "➕" },
];

const agentLinks = [
  { href: "/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/dashboard/leads", label: "My Leads", icon: "👥" },
];

export default function Sidebar({ role, onClose }: SidebarProps) {
  const pathname = usePathname();
  const links = role === "admin" ? adminLinks : agentLinks;

  return (
    <div className="h-full flex flex-col p-4">
      {/* Logo */}
      <div className="flex items-center gap-3 px-2 mb-8">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center gradient-primary flex-shrink-0">
          <span className="text-xl">🏠</span>
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-bold text-white truncate">PropCRM</h2>
          <p className="text-xs capitalize" style={{ color: "var(--color-text-muted)" }}>
            {role} Panel
          </p>
        </div>
        <button
          onClick={onClose}
          className="md:hidden p-1 rounded-lg hover:bg-white/10"
          style={{ color: "var(--color-text-muted)" }}
        >
          ✕
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider px-3 mb-3"
          style={{ color: "var(--color-text-muted)" }}>
          Navigation
        </p>
        {links.map((link) => {
          const isActive =
            pathname === link.href ||
            (link.href !== "/dashboard" && pathname.startsWith(link.href));

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`sidebar-link ${isActive ? "active" : ""}`}
              onClick={onClose}
            >
              <span className="text-lg">{link.icon}</span>
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Section */}
      <div className="pt-4 border-t" style={{ borderColor: "var(--color-border)" }}>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="sidebar-link w-full text-left"
          style={{ color: "#fca5a5" }}
          id="logout-btn"
        >
          <span className="text-lg">🚪</span>
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
