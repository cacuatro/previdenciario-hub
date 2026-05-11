"use client";
import { useEffect, useState } from "react";
import { getHealth, getSchedulerStatus, getInstagramPosts } from "@/lib/api";

export default function Dashboard() {
  const [health, setHealth] = useState<any>(null);
  const [scheduler, setScheduler] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    getHealth().then(setHealth).catch(() => {});
    getSchedulerStatus().then(setScheduler).catch(() => {});
    getInstagramPosts().then(setPosts).catch(() => {});
  }, []);

  const published = posts.filter((p) => p.status === "published").length;
  const pending = posts.filter((p) => p.status === "draft" || p.status === "pending").length;
  const failed = posts.filter((p) => p.status === "failed").length;

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 text-sm mt-1">Central de controle dos seus agentes</p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatusCard
          title="Agente Jurídico"
          status={health?.anthropic_configured ? "Ativo" : "Sem API Key"}
          ok={health?.anthropic_configured}
          icon="⚖"
          desc="Claude Sonnet — Direito Previdenciário"
        />
        <StatusCard
          title="Agente Instagram"
          status={health?.instagram_configured ? "Conectado" : "Não configurado"}
          ok={health?.instagram_configured}
          icon="◈"
          desc="Meta Graph API"
        />
        <StatusCard
          title="Auto-post"
          status={scheduler?.active ? "Agendado" : "Inativo"}
          ok={scheduler?.active}
          icon="⏱"
          desc={
            scheduler?.next_run
              ? `Próximo: ${new Date(scheduler.next_run).toLocaleString("pt-BR")}`
              : "Configure o horário"
          }
        />
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard label="Publicados" value={published} color="text-green-400" />
        <StatCard label="Pendentes / Rascunhos" value={pending} color="text-amber-400" />
        <StatCard label="Com erro" value={failed} color="text-red-400" />
      </div>

      {posts.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-white mb-3">Posts recentes</h2>
          <div className="space-y-2">
            {posts.slice(0, 5).map((p) => (
              <div
                key={p.id}
                className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-white">{p.topic}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {new Date(p.created_at).toLocaleString("pt-BR")}
                  </p>
                </div>
                <StatusBadge status={p.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      {!health && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 text-amber-400 text-sm">
          Backend offline. Inicie com:{" "}
          <code className="font-mono">cd backend && uvicorn main:app --reload</code>
        </div>
      )}
    </div>
  );
}

function StatusCard({ title, status, ok, icon, desc }: any) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-2xl">{icon}</span>
        <span
          className={`text-xs px-2 py-0.5 rounded-full font-medium ${
            ok ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
          }`}
        >
          {status}
        </span>
      </div>
      <p className="font-semibold text-white text-sm">{title}</p>
      <p className="text-slate-500 text-xs mt-0.5">{desc}</p>
    </div>
  );
}

function StatCard({ label, value, color }: any) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
      <p className="text-slate-400 text-sm mt-1">{label}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    published: "bg-green-500/20 text-green-400",
    pending: "bg-amber-500/20 text-amber-400",
    draft: "bg-slate-700 text-slate-300",
    failed: "bg-red-500/20 text-red-400",
  };
  const labels: Record<string, string> = {
    published: "Publicado",
    pending: "Pendente",
    draft: "Rascunho",
    failed: "Erro",
  };
  return (
    <span
      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
        styles[status] || "bg-slate-700 text-slate-300"
      }`}
    >
      {labels[status] || status}
    </span>
  );
}
