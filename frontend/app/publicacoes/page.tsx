"use client";
import { useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type Publicacao = {
  processo: string;
  tribunal: string;
  orgao: string;
  tipo_comunicacao: string;
  partes: Record<string, string>;
  partes_resumo: string;
  publicacao: string;
  tipo: string;
  resumo: string;
  acao_necessaria: string;
  prazo: string;
  urgencia: "alta" | "media" | "baixa";
};

const urgenciaStyle: Record<string, string> = {
  alta: "border-l-red-500",
  media: "border-l-amber-500",
  baixa: "border-l-green-500",
};

const urgenciaBadge: Record<string, string> = {
  alta: "bg-red-500/20 text-red-400 border-red-500/30",
  media: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  baixa: "bg-green-500/20 text-green-400 border-green-500/30",
};

const urgenciaLabel: Record<string, string> = {
  alta: "Urgente",
  media: "Médio prazo",
  baixa: "Baixa prioridade",
};

export default function PublicacoesPage() {
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<{ data: string; total: number; publicacoes: Publicacao[] } | null>(null);
  const [erro, setErro] = useState("");
  const [nomeAdvogado, setNomeAdvogado] = useState("maicon lazier");
  const [dataConsulta, setDataConsulta] = useState(new Date().toISOString().split("T")[0]);
  const [expandidos, setExpandidos] = useState<Set<number>>(new Set());

  function toggleExpandido(i: number) {
    setExpandidos((prev) => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  }

  async function buscar() {
    setLoading(true);
    setErro("");
    setResultado(null);
    setExpandidos(new Set());
    try {
      const res = await fetch(`${API}/api/pje/publicacoes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome_advogado: nomeAdvogado, data: dataConsulta }),
      });
      if (!res.ok) throw new Error(await res.text());
      setResultado(await res.json());
    } catch (e: any) {
      setErro("Erro: " + e.message);
    } finally {
      setLoading(false);
    }
  }

  const ordenadas = resultado
    ? [
        ...resultado.publicacoes.filter((p) => p.urgencia === "alta"),
        ...resultado.publicacoes.filter((p) => p.urgencia === "media"),
        ...resultado.publicacoes.filter((p) => p.urgencia === "baixa"),
      ]
    : [];

  const counts = {
    alta: resultado?.publicacoes.filter((p) => p.urgencia === "alta").length ?? 0,
    media: resultado?.publicacoes.filter((p) => p.urgencia === "media").length ?? 0,
    baixa: resultado?.publicacoes.filter((p) => p.urgencia === "baixa").length ?? 0,
  };

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Publicações do Dia</h1>
        <p className="text-slate-400 text-sm mt-1">Leitura automática do PJE com análise do que precisa ser feito</p>
      </div>

      {/* Filtros */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 mb-6 flex gap-4 items-end flex-wrap">
        <div className="flex-1 min-w-48">
          <label className="text-xs text-slate-400 mb-1.5 block">Nome do advogado</label>
          <input
            value={nomeAdvogado}
            onChange={(e) => setNomeAdvogado(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white outline-none focus:border-amber-500 transition-colors"
          />
        </div>
        <div>
          <label className="text-xs text-slate-400 mb-1.5 block">Data</label>
          <input
            type="date"
            value={dataConsulta}
            onChange={(e) => setDataConsulta(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white outline-none focus:border-amber-500 transition-colors"
          />
        </div>
        <button
          onClick={buscar}
          disabled={loading}
          className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-900 font-semibold rounded-lg text-sm transition-colors whitespace-nowrap"
        >
          {loading ? "Analisando..." : "Buscar publicações"}
        </button>
      </div>

      {loading && (
        <div className="text-center py-16">
          <div className="inline-flex gap-1 mb-4">
            {[0, 150, 300].map((d) => (
              <span key={d} className="w-3 h-3 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />
            ))}
          </div>
          <p className="text-slate-400 text-sm">Buscando no PJE e analisando com IA...</p>
        </div>
      )}

      {erro && <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400 text-sm">{erro}</div>}

      {resultado && (
        <div>
          {/* Cabeçalho de resultado */}
          <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
            <p className="text-slate-400 text-sm">
              <span className="text-white font-medium">{resultado.total}</span> publicação(ões) em{" "}
              <span className="text-amber-400">
                {new Date(resultado.data + "T12:00:00").toLocaleDateString("pt-BR")}
              </span>
            </p>
            <div className="flex gap-2 text-xs">
              {counts.alta > 0 && <Chip label={`${counts.alta} urgente${counts.alta > 1 ? "s" : ""}`} color="bg-red-500/20 text-red-400" />}
              {counts.media > 0 && <Chip label={`${counts.media} médio prazo`} color="bg-amber-500/20 text-amber-400" />}
              {counts.baixa > 0 && <Chip label={`${counts.baixa} baixa prioridade`} color="bg-green-500/20 text-green-400" />}
            </div>
          </div>

          {ordenadas.length === 0 || ordenadas[0]?.processo === "-" ? (
            <div className="text-center py-12 text-slate-500">
              <p className="text-4xl mb-3">📭</p>
              <p>Nenhuma publicação encontrada para esta data.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {ordenadas.map((pub, i) => (
                <div
                  key={i}
                  className={`bg-slate-900 border border-slate-800 border-l-4 rounded-xl overflow-hidden ${urgenciaStyle[pub.urgencia]}`}
                >
                  {/* Cabeçalho do card */}
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="font-mono text-amber-400 text-sm font-semibold">{pub.processo}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${urgenciaBadge[pub.urgencia]}`}>
                            {urgenciaLabel[pub.urgencia]}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400">
                          <span className="bg-slate-800 px-2 py-0.5 rounded font-medium text-slate-300">{pub.tribunal}</span>
                          <span>{pub.orgao}</span>
                          <span className="text-slate-600">·</span>
                          <span>{pub.tipo || pub.tipo_comunicacao}</span>
                        </div>
                      </div>
                    </div>

                    {/* Partes */}
                    {(pub.partes_resumo || Object.keys(pub.partes).length > 0) && (
                      <div className="mb-3 bg-slate-800/50 rounded-lg px-3 py-2">
                        <p className="text-xs text-slate-500 mb-1 uppercase tracking-wide font-medium">Partes</p>
                        {pub.partes_resumo ? (
                          <p className="text-sm text-slate-300">{pub.partes_resumo}</p>
                        ) : (
                          <div className="space-y-0.5">
                            {Object.entries(pub.partes).map(([papel, nome]) => (
                              <p key={papel} className="text-sm text-slate-300">
                                <span className="text-slate-500">{papel}:</span> {nome}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Resumo da IA */}
                    {pub.resumo && <p className="text-slate-200 text-sm mb-3 leading-relaxed">{pub.resumo}</p>}

                    {/* O que fazer */}
                    {pub.acao_necessaria && (
                      <div className="bg-slate-800/60 rounded-lg p-3 mb-3">
                        <p className="text-xs text-slate-400 mb-1 font-medium uppercase tracking-wide">O que fazer</p>
                        <p className="text-sm text-white leading-relaxed">{pub.acao_necessaria}</p>
                        {pub.prazo && (
                          <p className="text-xs text-amber-400 mt-1.5 font-medium">⏱ Prazo: {pub.prazo}</p>
                        )}
                      </div>
                    )}

                    {/* Botão expandir publicação */}
                    <button
                      onClick={() => toggleExpandido(i)}
                      className="text-xs text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-1"
                    >
                      {expandidos.has(i) ? "▲ Ocultar publicação completa" : "▼ Ver publicação completa"}
                    </button>
                  </div>

                  {/* Publicação completa (expansível) */}
                  {expandidos.has(i) && pub.publicacao && (
                    <div className="border-t border-slate-800 bg-slate-950 p-5">
                      <p className="text-xs text-slate-500 mb-2 uppercase tracking-wide font-medium">Publicação original</p>
                      <p className="text-xs text-slate-400 leading-relaxed whitespace-pre-wrap font-mono">{pub.publicacao}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!resultado && !loading && !erro && (
        <div className="text-center py-16 text-slate-600">
          <p className="text-5xl mb-4">⚖</p>
          <p className="text-sm">Clique em "Buscar publicações" para ler o PJE de hoje</p>
        </div>
      )}
    </div>
  );
}

function Chip({ label, color }: { label: string; color: string }) {
  return <span className={`px-2 py-1 rounded-full font-medium ${color}`}>{label}</span>;
}
