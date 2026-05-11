import anthropic
from config import settings
from agents.legal_agent import ask_legal_agent
from agents.instagram_agent import generate_instagram_post, suggest_topics_based_on_news

ROUTER_PROMPT = """Você é o roteador central de um sistema de agentes para um escritório de advocacia previdenciária.

Analise a mensagem do usuário e classifique em UMA das categorias:
- "juridico": dúvidas jurídicas, análise de casos, legislação, jurisprudência, estratégia processual
- "instagram": criar posts, sugerir temas, conteúdo para redes sociais, marketing
- "geral": saudações, perguntas sobre o sistema, outras mensagens

Responda APENAS com o JSON: {"agent": "juridico"|"instagram"|"geral", "reason": "motivo breve"}"""


async def route_and_respond(message: str, history: list[dict] = None) -> dict:
    """Roteia a mensagem para o agente correto e retorna a resposta."""
    client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)

    # Route the message
    route_response = await client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=100,
        system=ROUTER_PROMPT,
        messages=[{"role": "user", "content": message}],
    )

    import json
    try:
        route_text = route_response.content[0].text
        if "```" in route_text:
            route_text = route_text.split("```")[1].split("```")[0].replace("json", "").strip()
        route_data = json.loads(route_text)
        agent = route_data.get("agent", "geral")
    except Exception:
        agent = "geral"

    # Dispatch to the right agent
    if agent == "juridico":
        response_text = await ask_legal_agent(message, history)
        return {"agent": "juridico", "response": response_text}

    elif agent == "instagram":
        # Check if user wants to create a post or just suggestions
        lower = message.lower()
        if any(w in lower for w in ["cria", "gera", "fazer", "post sobre", "escreve"]):
            post_data = await generate_instagram_post(topic=message)
            return {
                "agent": "instagram",
                "response": f"Post gerado sobre: **{post_data['topic']}**\n\n**Texto da imagem:**\n{post_data['image_text']}\n\n**Legenda:**\n{post_data['caption']}\n\n**Hashtags:**\n{' '.join(post_data['hashtags'])}",
                "post_data": post_data,
            }
        else:
            topics = await suggest_topics_based_on_news()
            topics_text = "\n".join([f"{i+1}. {t}" for i, t in enumerate(topics)])
            return {
                "agent": "instagram",
                "response": f"Sugestões de temas para posts baseados no que está em alta:\n\n{topics_text}\n\nQuer que eu crie um post sobre algum desses temas?",
            }

    else:
        # General response
        general_resp = await client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=500,
            system="Você é o assistente de um escritório de advocacia previdenciária. Responda de forma amigável e direcione o usuário para o que pode fazer: tirar dúvidas jurídicas previdenciárias ou criar conteúdo para o Instagram.",
            messages=[{"role": "user", "content": message}],
        )
        return {"agent": "geral", "response": general_resp.content[0].text}
