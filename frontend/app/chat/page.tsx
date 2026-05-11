"use client";
import { useEffect, useRef, useState } from "react";
import { sendChat, getChatHistory } from "@/lib/api";

type Message = {
  id?: number;
  role: "user" | "assistant";
  content: string;
  agent?: string;
};

const agentLabel: Record<string, string> = {
  juridico: "Agente Jurídico",
  instagram: "Agente Instagram",
  geral: "Assistente",
  orchestrator: "Assistente",
};

const agentColor: Record<string, string> = {
  juridico: "text-amber-400",
  instagram: "text-pink-400",
  geral: "text-blue-400",
};

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getChatHistory()
      .then((data) => {
        if (Array.isArray(data)) setMessages(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend() {
    const msg = input.trim();
    if (!msg || loading) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: msg }]);
    setLoading(true);
    try {
      const data = await sendChat(msg);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.response, agent: data.agent },
      ]);
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `Erro: ${e.message}`, agent: "geral" },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="border-b border-slate-800 p-5">
        <h1 className="text-lg font-bold text-white">Assistente Jurídico</h1>
        <p className="text-slate-400 text-xs mt-0.5">
          Tire dúvidas previdenciárias ou peça para criar posts para o Instagram
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-slate-500 mt-20">
            <p className="text-4xl mb-4">⚖</p>
            <p className="text-sm">Faça uma pergunta jurídica previdenciária</p>
            <p className="text-xs mt-1">ou peça para criar um post para o Instagram</p>
            <div className="mt-6 grid grid-cols-2 gap-2 max-w-md mx-auto">
              {[
                "Quais os requisitos para aposentadoria por idade?",
                "Crie um post sobre BPC/LOAS",
                "Reforma da previdência mudou o tempo de contribuição?",
                "Gere conteúdo sobre pensão por morte",
              ].map((s) => (
                <button
                  key={s}
                  onClick={() => setInput(s)}
                  className="text-left text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 p-3 rounded-lg transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-2xl rounded-2xl px-4 py-3 text-sm ${
                m.role === "user"
                  ? "bg-amber-500/20 text-white"
                  : "bg-slate-800 text-slate-100"
              }`}
            >
              {m.role === "assistant" && m.agent && (
                <p className={`text-xs font-medium mb-1 ${agentColor[m.agent] || "text-blue-400"}`}>
                  {agentLabel[m.agent] || "Assistente"}
                </p>
              )}
              <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-slate-800 rounded-2xl px-4 py-3">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-slate-800 p-4">
        <div className="flex gap-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
            placeholder="Digite sua pergunta jurídica ou peça um post para o Instagram..."
            className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-500 transition-colors"
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="px-5 py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-900 font-semibold rounded-xl text-sm transition-colors"
          >
            Enviar
          </button>
        </div>
      </div>
    </div>
  );
}
