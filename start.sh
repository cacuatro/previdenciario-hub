#!/bin/bash
echo "=== Previdenciário Hub ==="

# Backend
echo "[1/2] Iniciando backend..."
cd backend
if [ ! -d ".venv" ]; then
  python3 -m venv .venv
  source .venv/bin/activate
  pip install -r requirements.txt -q
else
  source .venv/bin/activate
fi

if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "ATENÇÃO: Configure o backend/.env com suas chaves de API!"
fi

uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!
echo "Backend rodando em http://localhost:8000"

# Frontend
echo "[2/2] Iniciando frontend..."
cd ../frontend
npm run dev &
FRONTEND_PID=$!
echo "Frontend rodando em http://localhost:3000"

echo ""
echo "Acesse: http://localhost:3000"
echo "API:    http://localhost:8000/docs"
echo ""
echo "Pressione Ctrl+C para parar"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null" EXIT
wait
