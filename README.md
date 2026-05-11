# Previdenciário Hub

Sistema multi-agente com IA para escritórios de advocacia previdenciária.

## O que faz

- **Agente Jurídico** — responde dúvidas de Direito Previdenciário (aposentadorias, BPC, pensões, etc.)
- **Agente Instagram** — gera posts educativos e publica automaticamente
- **Leitor de Publicações PJE** — lê o diário do dia e resume o que precisa ser feito em cada processo
- **Dashboard web** — painel central para acessar tudo

---

## Requisitos

- Python 3.9+
- Node.js 18+
- Git

---

## Instalação em um novo PC

### 1. Clone o repositório

```bash
git clone https://github.com/cacuatro/previdenciario-hub.git
cd previdenciario-hub
```

### 2. Configure as chaves de API

```bash
cp backend/.env.example backend/.env
```

Edite o arquivo `backend/.env` e preencha:

```env
ANTHROPIC_API_KEY=sk-ant-...        # console.anthropic.com
INSTAGRAM_ACCESS_TOKEN=...          # developers.facebook.com
INSTAGRAM_ACCOUNT_ID=...            # ID numérico da conta Business
BASE_IMAGE_URL=https://seusite.com  # URL pública do servidor (para Instagram)
```

> **Mínimo para funcionar:** só a `ANTHROPIC_API_KEY` já habilita o chat jurídico e o leitor do PJE.

### 3. Instale as dependências do backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Mac/Linux
# ou: .venv\Scripts\activate     # Windows
pip install -r requirements.txt
playwright install chromium
```

### 4. Instale as dependências do frontend

```bash
cd ../frontend
npm install
```

---

## Como rodar

### Opção A — Script automático (Mac/Linux)

```bash
bash start.sh
```

### Opção B — Manual (dois terminais)

**Terminal 1 — Backend:**
```bash
cd backend
source .venv/bin/activate
uvicorn main:app --reload --port 8000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

Acesse: **http://localhost:3000**
API docs: **http://localhost:8000/docs**

---

## Estrutura do projeto

```
previdenciario-hub/
├── backend/
│   ├── agents/
│   │   ├── orchestrator.py      # Cérebro — roteia para o agente certo
│   │   ├── legal_agent.py       # Agente jurídico previdenciário
│   │   └── instagram_agent.py   # Agente de conteúdo Instagram
│   ├── services/
│   │   ├── pje_scraper.py       # Lê publicações do PJE via API do CNJ
│   │   ├── instagram_service.py # Publica no Instagram via Meta Graph API
│   │   ├── image_service.py     # Gera imagens 1080x1080 para posts
│   │   └── news_service.py      # Busca notícias previdenciárias
│   ├── database/                # SQLite — histórico de chats e posts
│   ├── main.py                  # API FastAPI + agendador automático
│   ├── config.py                # Configurações via .env
│   └── requirements.txt
├── frontend/
│   ├── app/
│   │   ├── page.tsx             # Dashboard
│   │   ├── chat/page.tsx        # Chat com agentes
│   │   ├── publicacoes/page.tsx # Leitor de publicações PJE
│   │   ├── instagram/page.tsx   # Painel Instagram
│   │   └── settings/page.tsx   # Configurações
│   ├── components/Sidebar.tsx
│   └── lib/api.ts               # Chamadas à API do backend
├── start.sh                     # Inicia backend + frontend
├── salvar.sh                    # Salva e envia ao GitHub
└── .env.example                 # Modelo de variáveis de ambiente
```

---

## Manter atualizado com o GitHub

Para salvar e enviar alterações:

```bash
./salvar.sh
```

Para baixar atualizações em outro PC:

```bash
git pull
```

---

## Tecnologias

| Camada | Tecnologia |
|--------|-----------|
| IA | Claude Sonnet (Anthropic) |
| Backend | Python + FastAPI |
| Frontend | Next.js + Tailwind CSS |
| Banco de dados | SQLite |
| Instagram | Meta Graph API |
| PJE | API do CNJ (comunicaapi.pje.jus.br) |
| Imagens | Pillow |
| Agendamento | APScheduler |
