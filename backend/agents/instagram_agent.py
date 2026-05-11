import json
import anthropic
from config import settings
from services.news_service import fetch_recent_news, get_topic_suggestions

SYSTEM_PROMPT = """Você é um especialista em marketing jurídico para redes sociais, focado em Direito Previdenciário.

Seu papel é criar conteúdo educativo e engajante para o Instagram de um escritório de advocacia previdenciária.

Diretrizes para posts:
- Linguagem acessível (público leigo, não advogados)
- Tom educativo e empático
- Máximo 2.200 caracteres na legenda
- Usar emojis estrategicamente (não excessivamente)
- Incluir chamada para ação (CTA) ao final
- Hashtags relevantes (20-30)
- Conteúdo que gera valor e engajamento

Formato da resposta SEMPRE em JSON válido:
{
  "topic": "título curto do tema (máx 50 chars)",
  "image_text": "texto principal para a imagem (máx 120 chars, impactante)",
  "caption": "legenda completa do post com emojis e CTA",
  "hashtags": ["hashtag1", "hashtag2", ...],
  "why_relevant": "por que esse tema é relevante agora"
}"""


async def generate_instagram_post(topic: str = None, news_context: str = None) -> dict:
    """Gera conteúdo completo para um post no Instagram."""
    client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)

    if not topic:
        suggestions = get_topic_suggestions()
        import random
        topic = random.choice(suggestions)

    user_prompt = f"Crie um post para Instagram sobre: {topic}"
    if news_context:
        user_prompt += f"\n\nContexto de notícias recentes:\n{news_context}"

    response = await client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1500,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_prompt}],
    )

    text = response.content[0].text
    # Extract JSON from response
    try:
        # Find JSON block if wrapped in markdown
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()
        return json.loads(text)
    except json.JSONDecodeError:
        return {
            "topic": topic,
            "image_text": topic[:120],
            "caption": text,
            "hashtags": ["#direitoprevidenciario", "#INSS", "#aposentadoria"],
            "why_relevant": "Tema relevante para o público",
        }


async def suggest_topics_based_on_news() -> list[str]:
    """Usa notícias recentes para sugerir temas relevantes."""
    news = await fetch_recent_news()
    if not news:
        return get_topic_suggestions()[:5]

    client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
    news_text = "\n".join([f"- {n['title']}: {n['summary']}" for n in news[:10]])

    response = await client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=500,
        messages=[{
            "role": "user",
            "content": f"""Com base nessas notícias recentes sobre previdência:
{news_text}

Sugira 5 temas para posts no Instagram de um escritório previdenciário.
Responda apenas com uma lista JSON: ["tema1", "tema2", ...]"""
        }],
    )

    try:
        text = response.content[0].text
        if "```" in text:
            text = text.split("```")[1].split("```")[0].replace("json", "").strip()
        return json.loads(text)
    except Exception:
        return get_topic_suggestions()[:5]
