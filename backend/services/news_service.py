import feedparser
import httpx
from datetime import datetime


PREVIDENCIARIO_RSS_FEEDS = [
    "https://www.tnu.jus.br/rss/noticias",
    "https://www.inss.gov.br/feed/",
    "https://www.jusbrasil.com.br/feed/previdenciario",
]

PREVIDENCIARIO_TOPICS = [
    "Aposentadoria por Tempo de Contribuição",
    "Aposentadoria por Idade",
    "Aposentadoria por Invalidez",
    "Benefício de Prestação Continuada (BPC/LOAS)",
    "Pensão por Morte",
    "Auxílio por Incapacidade Temporária (antigo auxílio-doença)",
    "Revisão do Teto do INSS",
    "Regras da Reforma da Previdência (EC 103/2019)",
    "Aposentadoria Especial (atividade de risco)",
    "Salário-Maternidade",
    "Auxílio-Acidente",
    "Revisão da Vida Toda",
    "Perícia médica do INSS",
    "Tempo de contribuição rural",
    "Planejamento Previdenciário",
]


async def fetch_recent_news() -> list[dict]:
    """Busca notícias recentes sobre direito previdenciário."""
    news = []
    for feed_url in PREVIDENCIARIO_RSS_FEEDS:
        try:
            feed = feedparser.parse(feed_url)
            for entry in feed.entries[:5]:
                news.append({
                    "title": entry.get("title", ""),
                    "summary": entry.get("summary", "")[:300],
                    "link": entry.get("link", ""),
                    "published": entry.get("published", ""),
                    "source": feed_url,
                })
        except Exception:
            continue
    return news


def get_topic_suggestions() -> list[str]:
    """Retorna sugestões de temas previdenciários para posts."""
    return PREVIDENCIARIO_TOPICS
