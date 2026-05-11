import anthropic
from config import settings

SYSTEM_PROMPT = """Você é um assistente jurídico especializado em Direito Previdenciário brasileiro.

Seu papel é auxiliar advogados previdenciaristas com:
- Análise de casos e estratégias jurídicas
- Interpretação da legislação previdenciária (Lei 8.213/91, Lei 8.212/91, EC 103/2019)
- Jurisprudência do STJ, STF e TNU sobre benefícios previdenciários
- Requisitos para aposentadorias (tempo de contribuição, idade, invalidez, especial)
- BPC/LOAS, pensão por morte, auxílio-doença, salário-maternidade
- Revisões administrativas e recursos no INSS
- Planejamento previdenciário para clientes
- Prazos processuais e procedimentos

Responda de forma técnica, citando artigos de lei e jurisprudência quando relevante.
Seja objetivo e direto. Quando houver divergência jurisprudencial, apresente os entendimentos.
Use linguagem jurídica adequada mas acessível.

IMPORTANTE: Sempre que mencionar um benefício, cite a base legal correspondente."""


async def ask_legal_agent(question: str, history: list[dict] = None) -> str:
    client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)

    messages = []
    if history:
        messages.extend(history[-10:])  # Mantém últimas 10 mensagens de contexto
    messages.append({"role": "user", "content": question})

    response = await client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=2048,
        system=SYSTEM_PROMPT,
        messages=messages,
    )

    return response.content[0].text
