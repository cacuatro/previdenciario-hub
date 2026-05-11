"use client";
import { useEffect, useState } from "react";
import {
  getInstagramPosts,
  getInstagramStatus,
  generatePost,
  publishPost,
  getTopics,
  getSchedulerStatus,
  runSchedulerNow,
} from "@/lib/api";

export default function InstagramPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [igStatus, setIgStatus] = useState<any>(null);
  const [scheduler, setScheduler] = useState<any>(null);
  const [topics, setTopics] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState("");
  const [customTopic, setCustomTopic] = useState("");
  const [generatedPost, setGeneratedPost] = useState<any>(null);
  const [publishing, setPublishing] = useState<number | null>(null);

  async function load() {
    getInstagramPosts().then(setPosts).catch(() => {});
    getInstagramStatus().then(setIgStatus).catch(() => {});
    getSchedulerStatus().then(setScheduler).catch(() => {});
    getTopics().then((d) => setTopics(d.topics || [])).catch(() => {});
  }

  useEffect(() => { load(); }, []);

  async function handleGenerate() {
    setGenerating(true);
    setGeneratedPost(null);
    try {
      const topic = customTopic || selectedTopic || undefined;
      const data = await generatePost(topic);
      setGeneratedPost(data);
      load();
    } catch (e: any) {
      alert("Erro ao gerar post: " + e.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handlePublish(postId: number) {
    setPublishing(postId);
    try {
      const result = await publishPost(postId);
      if (result.success) {
        alert("Post publicado com sucesso!");
      } else {
        alert("Erro ao publicar: " + (result.error || "Erro desconhecido"));
      }
      load();
    } finally {
      setPublishing(null);
    }
  }

  async function handleRunNow() {
    if (!confirm("Gerar e publicar um post agora?")) return;
    await runSchedulerNow();
    alert("Post automático disparado!");
    load();
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Instagram</h1>
          <p className="text-slate-400 text-sm mt-1">Gere e publique posts automaticamente</p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border ${
            igStatus?.connected
              ? "border-green-500/30 text-green-400 bg-green-500/10"
              : "border-red-500/30 text-red-400 bg-red-500/10"
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${igStatus?.connected ? "bg-green-400" : "bg-red-400"}`} />
            {igStatus?.connected ? `@${igStatus.username}` : "Não conectado"}
          </div>
          <button
            onClick={handleRunNow}
            className="text-sm px-4 py-2 bg-pink-500/20 hover:bg-pink-500/30 text-pink-400 rounded-lg border border-pink-500/30 transition-colors"
          >
            Postar agora
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6 mb-8">
        {/* Generate post panel */}
        <div className="col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="font-semibold text-white mb-4">Gerar novo post</h2>

          <div className="mb-4">
            <label className="text-xs text-slate-400 mb-2 block">Escolha um tema sugerido</label>
            <div className="flex flex-wrap gap-2">
              {topics.slice(0, 8).map((t) => (
                <button
                  key={t}
                  onClick={() => { setSelectedTopic(t); setCustomTopic(""); }}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    selectedTopic === t
                      ? "bg-amber-500/20 border-amber-500/50 text-amber-300"
                      : "border-slate-700 text-slate-400 hover:border-slate-500"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <label className="text-xs text-slate-400 mb-2 block">Ou escreva um tema personalizado</label>
            <input
              value={customTopic}
              onChange={(e) => { setCustomTopic(e.target.value); setSelectedTopic(""); }}
              placeholder="Ex: Aposentadoria especial para professores..."
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-500 transition-colors"
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={generating}
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-900 font-semibold rounded-lg text-sm transition-colors"
          >
            {generating ? "Gerando..." : "Gerar post com IA"}
          </button>

          {generatedPost && (
            <div className="mt-5 bg-slate-800 rounded-lg p-4 space-y-3">
              <div>
                <p className="text-xs text-slate-400 mb-1">Tema</p>
                <p className="text-sm font-medium text-white">{generatedPost.topic}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 mb-1">Texto da imagem</p>
                <p className="text-sm text-amber-300 font-medium">{generatedPost.image_text}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 mb-1">Legenda</p>
                <p className="text-sm text-slate-300 whitespace-pre-wrap max-h-32 overflow-y-auto">{generatedPost.caption}</p>
              </div>
              <button
                onClick={() => handlePublish(generatedPost.id)}
                disabled={publishing === generatedPost.id || !igStatus?.connected}
                className="w-full py-2 bg-pink-500/20 hover:bg-pink-500/30 disabled:opacity-40 text-pink-400 font-medium rounded-lg text-sm border border-pink-500/30 transition-colors"
              >
                {publishing === generatedPost.id ? "Publicando..." : igStatus?.connected ? "Publicar no Instagram" : "Configure o Instagram primeiro"}
              </button>
            </div>
          )}
        </div>

        {/* Scheduler */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="font-semibold text-white mb-4">Auto-post</h2>
          <div className={`flex items-center gap-2 mb-4 text-sm ${scheduler?.active ? "text-green-400" : "text-slate-400"}`}>
            <span className={`w-2 h-2 rounded-full ${scheduler?.active ? "bg-green-400" : "bg-slate-600"}`} />
            {scheduler?.active ? "Ativo" : "Inativo"}
          </div>
          {scheduler?.next_run && (
            <div className="text-xs text-slate-400 mb-2">
              Próximo post:{" "}
              <span className="text-amber-400">{new Date(scheduler.next_run).toLocaleString("pt-BR")}</span>
            </div>
          )}
          <div className="text-xs text-slate-500 mb-4">
            Cronograma atual:<br />
            <code className="text-slate-300">{scheduler?.schedule || "—"}</code>
          </div>
          <p className="text-xs text-slate-500">
            Altere o cronograma em Configurações
          </p>
        </div>
      </div>

      {/* Posts list */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-3">Histórico de posts</h2>
        {posts.length === 0 ? (
          <p className="text-slate-500 text-sm">Nenhum post gerado ainda.</p>
        ) : (
          <div className="space-y-2">
            {posts.map((p) => (
              <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{p.topic}</p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">{p.caption}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-slate-500">{new Date(p.created_at).toLocaleDateString("pt-BR")}</span>
                  <StatusBadge status={p.status} />
                  {(p.status === "draft" || p.status === "failed") && igStatus?.connected && (
                    <button
                      onClick={() => handlePublish(p.id)}
                      disabled={publishing === p.id}
                      className="text-xs px-3 py-1 bg-pink-500/20 hover:bg-pink-500/30 text-pink-400 rounded border border-pink-500/30 transition-colors"
                    >
                      {publishing === p.id ? "..." : "Publicar"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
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
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${styles[status] || "bg-slate-700 text-slate-300"}`}>
      {labels[status] || status}
    </span>
  );
}
