"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/", label: "Dashboard", icon: "⊞" },
  { href: "/chat", label: "Assistente Jurídico", icon: "⚖" },
  { href: "/publicacoes", label: "Publicações PJE", icon: "📋" },
  { href: "/instagram", label: "Instagram", icon: "◈" },
  { href: "/settings", label: "Configurações", icon: "⚙" },
];

export default function Sidebar() {
  const path = usePathname();
  return (
    <aside className="w-60 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0">
      <div className="p-5 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-amber-400 text-2xl">⚖</span>
          <div>
            <p className="font-bold text-white text-sm leading-tight">Previdenciário</p>
            <p className="text-amber-400 text-xs">Hub de Agentes</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
              path === item.href
                ? "bg-amber-500/20 text-amber-400 font-medium"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
          >
            <span className="text-base">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="p-4 border-t border-slate-800">
        <p className="text-xs text-slate-500">Powered by Claude AI</p>
      </div>
    </aside>
  );
}
