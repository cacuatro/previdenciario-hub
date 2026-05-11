import json
import re
import httpx
from datetime import date
from typing import Optional
from html.parser import HTMLParser
import anthropic
from config import settings

PJE_API = "https://comunicaapi.pje.jus.br/api/v1/comunicacao"

# Papéis processuais para extrair do texto
PAPEIS = [
    "EXEQUENTE", "EXECUTADO", "EXECUTADA",
    "AUTOR", "AUTORA", "RÉU", "RÉU(S)", "RÉ",
    "REQUERENTE", "REQUERIDO", "REQUERIDA",
    "APELANTE", "APELADO", "APELADA",
    "AGRAVANTE", "AGRAVADO", "AGRAVADA",
    "RECORRENTE", "RECORRIDO", "RECORRIDA",
    "IMPETRANTE", "IMPETRADO", "IMPETRADA",
    "EMBARGANTE", "EMBARGADO", "EMBARGADA",
    "INVENTARIANTE", "ESPÓLIO",
    "ADVOGADO", "ADVOGADO(A)",
]


class HTMLTextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.text_parts = []

    def handle_data(self, data):
        stripped = data.strip()
        if stripped:
            self.text_parts.append(stripped)

    def get_text(self):
        return " ".join(self.text_parts)


def html_to_text(html: str) -> str:
    parser = HTMLTextExtractor()
    parser.feed(html)
    return parser.get_text()


def extrair_partes(texto: str) -> dict:
    """Extrai as partes processuais do texto da publicação."""
    partes = {}
    linhas = texto.split(" ")

    for papel in PAPEIS:
        # Padrão: PAPEL : NOME ou PAPEL: NOME
        pattern = rf'{papel}\s*:\s*([A-ZÁÉÍÓÚÃÕÂÊÎÔÛÀÈÌÒÙÇ][A-ZÁÉÍÓÚÃÕÂÊÎÔÛÀÈÌÒÙÇa-záéíóúãõâêîôûàèìòùç\s\-\.]+?)(?:\s*\(|$|\n|(?:ADVOGADO|EXEQUENTE|AUTOR|RÉU|REQUERENTE|APELANTE|AGRAVANTE))'
        match = re.search(pattern, texto)
        if match:
            nome = match.group(1).strip()
            if len(nome) > 3:
                partes[papel] = nome

    return partes


async def scrape_pje_publicacoes(
    nome_advogado: str = "maicon lazier",
    data: Optional[str] = None,
) -> list[dict]:
    """Busca publicações do PJE via API REST diretamente."""
    if not data:
        data = date.today().isoformat()

    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(PJE_API, params={
            "pagina": 1,
            "itensPorPagina": 50,
            "dataDisponibilizacaoInicio": data,
            "dataDisponibilizacaoFim": data,
            "nomeAdvogado": nome_advogado,
        })
        resp.raise_for_status()
        data_json = resp.json()

    if data_json.get("status") != "success":
        return []

    items = data_json.get("items", [])
    total = data_json.get("count", 0)

    if total > 50:
        async with httpx.AsyncClient(timeout=30) as client:
            for pagina in range(2, (total // 50) + 2):
                resp = await client.get(PJE_API, params={
                    "pagina": pagina,
                    "itensPorPagina": 50,
                    "dataDisponibilizacaoInicio": data,
                    "dataDisponibilizacaoFim": data,
                    "nomeAdvogado": nome_advogado,
                })
                if resp.status_code == 200:
                    items.extend(resp.json().get("items", []))

    publicacoes = []
    for item in items:
        texto_html = item.get("texto", "")
        texto_limpo = html_to_text(texto_html)

        processos = re.findall(r'\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}', texto_limpo)
        numero_processo = processos[0] if processos else "Não identificado"

        partes = extrair_partes(texto_limpo)

        publicacoes.append({
            "id": item.get("id"),
            "data": item.get("data_disponibilizacao"),
            "tribunal": item.get("siglaTribunal", ""),
            "tipo_comunicacao": item.get("tipoComunicacao", ""),
            "orgao": item.get("nomeOrgao", ""),
            "numero_processo": numero_processo,
            "partes": partes,
            "texto_completo": texto_limpo,
            "texto": texto_limpo[:1500],
        })

    return publicacoes


async def resumir_publicacoes(publicacoes: list[dict]) -> list[dict]:
    """Usa Claude para analisar cada publicação e retorna análise completa."""
    if not publicacoes:
        return [{
            "processo": "-",
            "tribunal": "-",
            "orgao": "-",
            "partes": {},
            "tipo": "Sem publicações",
            "resumo": "Nenhuma publicação encontrada para esta data.",
            "acao_necessaria": "Nenhuma ação necessária.",
            "prazo": "-",
            "urgencia": "baixa",
            "publicacao": "",
        }]

    client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)

    texto_para_analise = ""
    for i, pub in enumerate(publicacoes):
        partes_str = " | ".join([f"{k}: {v}" for k, v in pub["partes"].items()]) or "Ver texto"
        texto_para_analise += (
            f"\n--- Publicação {i+1} ---\n"
            f"Processo: {pub['numero_processo']}\n"
            f"Tribunal: {pub['tribunal']} | {pub['orgao']}\n"
            f"Tipo: {pub['tipo_comunicacao']}\n"
            f"Partes: {partes_str}\n"
            f"Conteúdo: {pub['texto'][:700]}\n"
        )

    response = await client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=4000,
        system="""Você é um assistente jurídico especializado em Direito Previdenciário.
Analise cada publicação do PJE. Para CADA publicação retorne um objeto JSON com:

{
  "processo": "número completo do processo",
  "tipo": "tipo da comunicação (Intimação/Decisão/Sentença/Despacho/Acórdão)",
  "partes_resumo": "Autor/Réu ou Exequente/Executado — nomes das partes principais",
  "resumo": "o que aconteceu em 2-3 frases objetivas, incluindo o conteúdo da decisão",
  "acao_necessaria": "ação específica e detalhada que o advogado deve tomar",
  "prazo": "prazo exato ou estimado (ex: 15 dias corridos a partir da publicação)",
  "urgencia": "alta|media|baixa"
}

Urgência ALTA: sentença/acórdão desfavorável, prazo ≤5 dias, cumprimento de decisão.
Urgência MÉDIA: intimações com prazo de 15 dias, recursos, manifestações.
Urgência BAIXA: ciência de decisão favorável, vistas dos autos, informativos.

Responda APENAS com JSON array válido, sem texto antes ou depois.""",
        messages=[{
            "role": "user",
            "content": f"Analise estas {len(publicacoes)} publicações:\n{texto_para_analise[:7000]}"
        }],
    )

    text = response.content[0].text.strip()
    try:
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()
        analises = json.loads(text)
    except Exception:
        analises = []

    # Mescla análise do Claude com dados brutos
    resultado = []
    for i, pub in enumerate(publicacoes):
        analise = analises[i] if i < len(analises) else {}
        resultado.append({
            # Dados brutos da API
            "processo": pub["numero_processo"],
            "tribunal": pub["tribunal"],
            "orgao": pub["orgao"],
            "tipo_comunicacao": pub["tipo_comunicacao"],
            "partes": pub["partes"],
            "publicacao": pub["texto_completo"],
            # Análise do Claude
            "tipo": analise.get("tipo", pub["tipo_comunicacao"]),
            "partes_resumo": analise.get("partes_resumo", ""),
            "resumo": analise.get("resumo", ""),
            "acao_necessaria": analise.get("acao_necessaria", ""),
            "prazo": analise.get("prazo", ""),
            "urgencia": analise.get("urgencia", "media"),
        })

    return resultado
