# QUICK START GUIDE
## National Land Registry Demo

This guide will walk you through running the complete application locally.

---

## Prerequisites

- **Node.js** v18+ ([https://nodejs.org](https://nodejs.org))
- **Python** 3.8+ ([https://python.org](https://python.org))
- **MongoDB** running locally OR MongoDB Atlas free tier account
- **Git** (optional, if cloning)

---

## Option 1: Automated Setup (Recommended)

### Step 1: Run Setup
```powershell
.\setup.ps1
```

This will:
- Install all dependencies
- Compile smart contracts
- Run tests

### Step 2: Start All Services
```powershell
.\run-all.ps1
```

This starts everything in background jobs. Access the app at **http://localhost:3000**

### Step 3: Stop Services
```powershell
.\stop-all.ps1
```

---

## Option 2: Manual Setup (Step-by-Step)

### 1. Install Dependencies

```powershell
# Root (Hardhat)
npm install

# Backend
cd backend
npm install
cd ..

# Frontend
cd frontend
npm install
cd ..

# Python service
cd python-service
pip install -r requirements.txt
cd ..
```

### 2. Configure Environment

```powershell
# Copy .env.example to .env
copy .env.example .env
```

**Edit `.env` if needed** (defaults work for local dev):
- MongoDB URI (default: `mongodb://localhost:27017/land_registry`)
- Hardhat RPC URL (default: `http://127.0.0.1:8545`)
- JWT secret (auto-generated for demo)

### 3. Compile Contracts

```powershell
npx hardhat compile
```

### 4. Run Tests

```powershell
# Solidity tests
npx hardhat test

# Backend tests (optional)
cd backend
npm test
cd ..
```

---

## Running the Application

You need **4 separate terminal windows**. Run these commands in order:

### Terminal 1: Hardhat Local Blockchain

```powershell
npx hardhat node
```

**Keep this running.** You'll see 20 test accounts with 10,000 ETH each. The first account is used as the deployer/admin.

### Terminal 2: Deploy Contracts & Start Backend

```powershell
# Deploy contracts
npx hardhat run scripts/deploy.js --network localhost

# You should see: "LandRegistry deployed to: 0x..."

# Seed the database (creates SuperAdmin, Registrar, Citizen, 100 demo properties)
cd backend
node scripts/seedAdmin.js

# Start backend server
npm run dev
```

**Backend runs on http://localhost:4000**

### Terminal 3: Python Document Service

```powershell
cd python-service
uvicorn app:app --reload --port 8001
```

**Python service runs on http://127.0.0.1:8001**

### Terminal 4: Frontend

```powershell
cd frontend
npm run dev
```

**Frontend runs on http://localhost:3000**

---

## Access the Application

Open your browser and go to: **http://localhost:3000**

### Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| **Super Admin** | superadmin@gov.in | SuperAdmin@123 |
| **Registrar** | registrar@gov.in | Registrar@123 |
| **Citizen** | citizen@example.com | Citizen@123 |

**Note:** Super Admin and Registrar logins require OTP (printed in backend console for demo).

---

## Demo Flow (3-Minute Pitch)

Follow [pitch.txt](pitch.txt) for a complete demo script.

### Quick Demo Steps:

1. **Login as Super Admin** → Create a new Registrar
2. **Login as Registrar** → Create a Property (upload doc, generates Section 65B cert, records on-chain)
3. **Login as Citizen** (owner) → Request Transfer to another email
4. **Login as Registrar** → Approve Transfer (updates chain + MongoDB)
5. **Public Search** (no login) → Enter parcel ID → See current owner, history timeline, Section 65B cert

---

## Architecture Overview

```
┌─────────────────┐
│   React + Vite  │ :3000  Frontend (government-style UI, Tailwind)
└────────┬────────┘
         │
┌────────▼────────┐
│ Express Backend │ :4000  Node.js (JWT auth, RBAC, MongoDB)
└────┬──────┬─────┘
     │      │
     │      └──────► MongoDB (users, properties, audit logs)
     │
┌────▼─────────────┐
│ FastAPI Service  │ :8001  Python (Section 65B cert, SHA-256, OCR)
└──────────────────┘
     │
┌────▼─────────────┐
│ Hardhat Node     │ :8545  Local Ethereum (LandRegistry.sol)
└──────────────────┘
```

---

## Testing

### Solidity Tests

```powershell
npx hardhat test
```

**Tests:**
- RBAC (admin, registrar roles)
- Property creation
- Transfer proposal & approval
- Encumbrance management
- Access control enforcement

### Backend Tests (optional)

```powershell
cd backend
npm test
```

---

## Troubleshooting

### MongoDB Connection Error

**Solution:**
- Install MongoDB locally: [https://www.mongodb.com/try/download/community](https://www.mongodb.com/try/download/community)
- Or use MongoDB Atlas free tier and update `MONGO_URI` in `.env`

### Port Already in Use

**Solution:**
```powershell
# Stop all services
.\stop-all.ps1

# Or manually kill processes
Get-NetTCPConnection -LocalPort 8545 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

### Contract Address Not Set

**Solution:**
- Ensure Hardhat node is running
- Re-run: `npx hardhat run scripts/deploy.js --network localhost`
- The deploy script auto-updates `.env` with `CONTRACT_ADDRESS`

### Python Service Not Starting

**Solution:**
```powershell
cd python-service
pip install --upgrade -r requirements.txt
```

### Frontend Build Errors

**Solution:**
```powershell
cd frontend
rm -rf node_modules
npm install
```

---

## Production Deployment Notes

**⚠️ This is a DEMO. For production:**

1. **Blockchain:**
   - Replace Hardhat with **Hyperledger Besu** (IBFT) or **Quorum**
   - Use HSM-backed signers (AWS CloudHSM / Azure Key Vault)
   - Implement multi-sig for admin operations

2. **Security:**
   - Replace server-side private keys with HSM
   - Add virus scanning (ClamAV) for file uploads
   - Implement rate limiting per user
   - Add WAF (Cloudflare / AWS WAF)

3. **Storage:**
   - Use enterprise IPFS pinning or government S3 with WORM
   - Encrypt documents at rest

4. **Monitoring:**
   - Prometheus + Grafana
   - ELK stack for audit logs
   - Alerting for chain failures

5. **Legal Compliance:**
   - Consult legal counsel for Section 65B compliance
   - Obtain amendments to Registration Act as needed

See [README.md](README.md) for full details.

---

## Support

For issues, see the main [README.md](README.md) or check the code comments marked with `TODO` for production improvements.

---

**🏛️ National Land Registry Demo — Government-Grade Blockchain Property Records**
