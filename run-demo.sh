#!/usr/bin/env bash
# =============================================================================
# run-demo.sh — One-command launcher for the National Land Registry demo
# =============================================================================
# Usage: bash run-demo.sh
# Requires: Node.js >= 18, Python 3.9+, MongoDB running locally (or Atlas URI in .env)
# =============================================================================

set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

echo "============================================="
echo "  National Land Registry — Demo Launcher"
echo "============================================="

# ---- 0. Env setup ----
if [ ! -f .env ]; then
  echo "[1/8] Creating .env from .env.example..."
  cp .env.example .env
else
  echo "[1/8] .env already exists"
fi

# ---- 1. Install root deps (Hardhat / Solidity) ----
echo "[2/8] Installing root dependencies..."
npm install --silent

# ---- 2. Compile contracts ----
echo "[3/8] Compiling Solidity contracts..."
npx hardhat compile

# ---- 3. Start Hardhat node in background ----
echo "[4/8] Starting Hardhat local node..."
npx hardhat node > /tmp/hardhat-node.log 2>&1 &
HARDHAT_PID=$!
echo "  Hardhat PID: $HARDHAT_PID"
sleep 3

# ---- 4. Deploy contract ----
echo "[5/8] Deploying LandRegistry contract..."
npx hardhat run scripts/deploy.js --network localhost

# ---- 5. Start Python service in background ----
echo "[6/8] Starting Python FastAPI service..."
cd python-service
pip install -r requirements.txt --quiet 2>/dev/null || pip3 install -r requirements.txt --quiet
uvicorn app:app --port 8001 > /tmp/python-service.log 2>&1 &
PYTHON_PID=$!
echo "  Python service PID: $PYTHON_PID"
cd "$ROOT_DIR"
sleep 2

# ---- 6. Install & seed backend ----
echo "[7/8] Setting up backend..."
cd backend
npm install --silent
echo "  Seeding database (SuperAdmin + Registrar + Citizen + 100 parcels)..."
node scripts/seedAdmin.js
echo "  Starting backend server..."
npm run dev > /tmp/backend.log 2>&1 &
BACKEND_PID=$!
echo "  Backend PID: $BACKEND_PID"
cd "$ROOT_DIR"
sleep 2

# ---- 7. Start frontend ----
echo "[8/8] Starting frontend..."
cd frontend
npm install --silent
npm run dev > /tmp/frontend.log 2>&1 &
FRONTEND_PID=$!
echo "  Frontend PID: $FRONTEND_PID"
cd "$ROOT_DIR"
sleep 3

echo ""
echo "============================================="
echo "  ✅  All services running!"
echo "============================================="
echo ""
echo "  Frontend:        http://localhost:3000"
echo "  Backend API:     http://localhost:4000"
echo "  Python Service:  http://localhost:8001"
echo "  Hardhat RPC:     http://127.0.0.1:8545"
echo ""
echo "  Demo Credentials:"
echo "    Super Admin:   superadmin@gov.in / SuperAdmin@123"
echo "    Registrar:     registrar@gov.in / Registrar@123"
echo "    Citizen:       citizen@example.com / Citizen@123"
echo ""
echo "  PIDs: Hardhat=$HARDHAT_PID Python=$PYTHON_PID Backend=$BACKEND_PID Frontend=$FRONTEND_PID"
echo "  To stop all: kill $HARDHAT_PID $PYTHON_PID $BACKEND_PID $FRONTEND_PID"
echo ""
echo "  Now follow pitch.txt for the 3-minute demo walkthrough!"

# Keep script alive (press Ctrl+C to stop all)
trap "echo 'Shutting down...'; kill $HARDHAT_PID $PYTHON_PID $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" SIGINT SIGTERM
wait
