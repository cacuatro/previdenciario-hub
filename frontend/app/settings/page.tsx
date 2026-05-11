"use client";
import { useState } from "react";
import { updateSchedule, runSchedulerNow } from "@/lib/api";

const SCHEDULE_PRESETS = [
  { label: "3x por semana (Seg, Qua, Sex às 10h)", value: "0 10 * * 1,3,5" },
  { label: "Diário às 9h", value: "0 9 * * *" },
  { label: "Diário às 18h", value: "0 18 * * *" },
  { label: "5x por semana (Seg-Sex às 10h)", value: "0 10 * * 1-5" },
  { label: "1x por semana (Segunda às 9h)", value: "0 9 * * 1" },
];

export default function SettingsPage() {
  const [cron, setCron] = useState("0 10 * * 1,3,5");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await updateSchedule(cron);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e: any) {
      alert("Erro: " + e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-8 max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Configurações</h1>
        <p className="text-slate-400 text-sm mt-1">Configure as chaves de API e agendamentos</p>
      </div>

      {/* API Keys */}
      <section className="mb-8">
        <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <span className="text-amber-400">⚙</span> Chaves de API
        </h2>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <ConfigItem
            label="Anthropic API Key"
            env="ANTHROPIC_API_KEY"
            hint="Obtenha em console.anthropic.com"
            type="password"
          />
          <ConfigItem
            label="Instagram Access Token"
            env="INSTAGRAM_ACCESS_TOKEN"
            hint="Meta Developer — Token de longa duração"
            type="password"
          />
          <ConfigItem
            label="Instagram Account ID"
            env="INSTAGRAM_ACCOUNT_ID"
            hint="ID numérico da conta Business do Instagram"
          />
          <ConfigItem
            label="Base Image URL"
            env="BASE_IMAGE_URL"
            hint="URL pública do servidor (ex: https://meusite.com) para servir imagens ao Instagram"
          />
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-xs text-amber-300">
            Configure essas variáveis no arquivo <code className="font-mono">backend/.env</code> e reinicie o servidor.
          </div>
        </div>
      </section>

      {/* Scheduler */}
      <section className="mb-8">
        <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <span className="text-amber-400">⏱</span> Agendamento de posts
        </h2>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <label className="text-xs text-slate-400 mb-2 block">Frequência</label>
          <div className="space-y-2 mb-4">
            {SCHEDULE_PRESETS.map((p) => (
              <label key={p.value} className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="radio"
                  name="schedule"
                  value={p.value}
                  checked={cron === p.value}
                  onChange={() => setCron(p.value)}
                  className="accent-amber-500"
                />
                <span className={`text-sm ${cron === p.value ? "text-white" : "text-slate-400 group-hover:text-slate-300"}`}>
                  {p.label}
                </span>
              </label>
            ))}
          </div>

          <label className="text-xs text-slate-400 mb-2 block">Expressão Cron personalizada</label>
          <input
            value={cron}
            onChange={(e) => setCron(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-white mb-4 outline-none focus:border-amber-500"
          />

          <div className="flex gap-3">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-900 font-semibold rounded-lg text-sm transition-colors"
            >
              {saved ? "Salvo!" : saving ? "Salvando..." : "Salvar agendamento"}
            </button>
            <button
              onClick={runSchedulerNow}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm transition-colors border border-slate-700"
            >
              Testar agora
            </button>
          </div>
        </div>
      </section>

      {/* Instagram setup guide */}
      <section>
        <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <span className="text-amber-400">◈</span> Como configurar o Instagram
        </h2>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3 text-sm text-slate-300">
          <Step n={1} text="Acesse developers.facebook.com e crie um App do tipo Business" />
          <Step n={2} text="Conecte sua conta Instagram Business ao App" />
          <Step n={3} text="Gere um Token de Acesso com permissões: instagram_content_publish, instagram_manage_insights" />
          <Step n={4} text="Troque por um Token de Longa Duração (60 dias) via Graph API" />
          <Step n={5} text="Obtenha seu Instagram Account ID na Graph API: /me/accounts" />
          <Step n={6} text="Adicione BASE_IMAGE_URL com a URL pública do seu servidor VPS" />
        </div>
      </section>
    </div>
  );
}

function ConfigItem({ label, env, hint, type = "text" }: any) {
  return (
    <div>
      <p className="text-sm font-medium text-white mb-0.5">{label}</p>
      <p className="text-xs text-slate-500 mb-1">
        Variável: <code className="font-mono text-amber-400">{env}</code> — {hint}
      </p>
    </div>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <div className="flex gap-3">
      <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 text-xs flex items-center justify-center shrink-0 mt-0.5">
        {n}
      </span>
      <p className="text-slate-400">{text}</p>
    </div>
  );
}
