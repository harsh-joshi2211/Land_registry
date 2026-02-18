# 🏛️ National Land Registry — Permissioned Ethereum Demo

A complete, production-ready demo implementing a government-grade land registry system with blockchain, RBAC, document verification (Section 65B), and multilingual support.

## 🎯 Overview

**Tech Stack:**
- **Blockchain:** Solidity smart contracts on Hardhat local network
- **Backend:** Node.js (Express) + Python (FastAPI)
- **Frontend:** React + Tailwind CSS
- **Database:** MongoDB
- **Document Processing:** Section 65B certificate generation, SHA-256 hashing
- **Optional:** IPFS via Pinata (configurable)

**Key Features:**
- ✅ Role-Based Access Control (Super Admin, Registrar, Citizen)
- ✅ On-chain property creation, transfers with registrar approval
- ✅ Off-chain document storage (IPFS/local) with hash anchoring
- ✅ Section 65B certificate generation (Indian Evidence Act)
- ✅ **Official Title Deed PDF** with government styling and embedded certificate
- ✅ **OCR Processing** for uploaded document images (Tesseract)
- ✅ **Transactional Safety** — PENDING_ON_CHAIN pattern prevents ghost records
- ✅ Encumbrance management (bank liens)
- ✅ Public property search with masked PII
- ✅ Audit logs for all critical actions
- ✅ Multilingual (English + Hindi)
- ✅ WCAG AA accessibility
- ✅ 2FA simulation for elevated roles

---

## 🚀 Quick Start (Local Demo)

### Prerequisites

- **Node.js** >= 18.x ([Download](https://nodejs.org/))
- **Python** >= 3.9 ([Download](https://www.python.org/downloads/))
- **MongoDB** (local or [Atlas free tier](https://www.mongodb.com/cloud/atlas))
- **Git** ([Download](https://git-scm.com/))
- **Tesseract OCR** (Optional, for document OCR feature)
  - Windows: [Download installer](https://github.com/UB-Mannheim/tesseract/wiki)
  - macOS: `brew install tesseract`
  - Linux: `sudo apt install tesseract-ocr`
  
  > **Note:** OCR is optional. If Tesseract is not installed, the `/ocr` endpoint will gracefully skip OCR processing and the application will continue to work.

### 1. Clone & Setup

```bash
# Clone repository
git clone <your-repo-url>
cd "national registry 1"

# Copy environment template
copy .env.example .env
# Edit .env and set MONGO_URI if not using local MongoDB
```

### 2. Install Dependencies

```bash
# Root (Hardhat)
npm install

# Backend
cd backend
npm install
cd ..

# Python service
cd python-service
pip install -r requirements.txt
cd ..

# Frontend
cd frontend
npm install
cd ..
```

### 3. Start Services (in separate terminals)

**Terminal 1 — Hardhat Node:**
```bash
npx hardhat node
```
*Keep this running. Note the RPC URL (usually http://127.0.0.1:8545)*

**Terminal 2 — Deploy Contract:**
```bash
npx hardhat run scripts/deploy.js --network localhost
```
*This writes CONTRACT_ADDRESS to .env*

**Terminal 3 — Python Service:**
```bash
cd python-service
uvicorn app:app --reload --port 8001
```

**Terminal 4 — Backend:**
```bash
cd backend
npm run dev
```

**Terminal 5 — Seed Database:**
```bash
cd backend
node scripts/seedAdmin.js
```
*Creates Super Admin, Registrar, Citizen + 100 demo properties*

**Terminal 6 — Frontend:**
```bash
cd frontend
npm run dev
```

### 4. Access the App

Open **http://localhost:3000**

**Demo Credentials:**
- **Super Admin:** `superadmin@gov.in` / `SuperAdmin@123`
- **Registrar:** `registrar@gov.in` / `Registrar@123`
- **Citizen:** `citizen@example.com` / `Citizen@123`

For Super Admin / Registrar login, check the **backend console** for the OTP.

---

## 📂 Project Structure

```
national-registry/
├── contracts/                 # Solidity smart contracts
│   └── LandRegistry.sol      # Main registry contract (OpenZeppelin AccessControl)
├── scripts/
│   └── deploy.js             # Hardhat deployment script
├── tests/
│   └── solidity/             # Hardhat unit tests
├── backend/                  # Node.js Express API
│   ├── config/               # DB, env, ABI
│   ├── models/               # Mongoose schemas
│   ├── controllers/          # Request handlers
│   ├── routes/               # API routes
│   ├── middleware/           # Auth, error handling
│   ├── services/             # Blockchain & IPFS wrappers
│   ├── utils/                # Hash, validators
│   ├── scripts/
│   │   └── seedAdmin.js      # Seed script
│   └── server.js             # Express app entry
├── python-service/           # FastAPI microservice
│   ├── app.py                # Document hashing, Section 65B cert
│   ├── keys/                 # Auto-generated RSA keys (demo)
│   └── requirements.txt
├── frontend/                 # React + Tailwind
│   ├── src/
│   │   ├── pages/            # Dashboard pages
│   │   ├── components/       # Reusable UI
│   │   ├── context/          # Auth context
│   │   └── i18n.js           # i18next setup
│   ├── i18n/                 # English + Hindi translations
│   └── vite.config.js
├── .env.example              # Environment variables template
├── hardhat.config.js         # Hardhat config
├── package.json              # Root scripts
└── README.md                 # This file
```

---

## 🧪 Testing

### Solidity Tests

```bash
npx hardhat test
```

Expected: 20+ passing tests covering RBAC, property CRUD, transfers, encumbrances.

### Backend Tests (optional)

```bash
cd backend
npm test
```

---

## 🎬 Demo Script (3-Minute Pitch)

See `pitch.txt` for a step-by-step demo flow to present to stakeholders.

**Quick Demo Flow:**
1. Login as **Registrar** → Create property with deed upload
2. Watch console for Section 65B certificate generation
3. Property recorded on blockchain → view txHash
4. Login as **Citizen** → request transfer to another citizen
5. Switch back to **Registrar** → approve transfer
6. Blockchain updates, MongoDB reflects new owner
7. Public search → view property history timeline
8. **Download Title Deed PDF** → `/public/title-deed/{parcelId}` (official certified copy)
9. Switch to **Super Admin** → view audit logs, create new registrar

---

## 📋 Public API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/public/search?parcelId=ABC123` | GET | Search property by Parcel ID (PII masked) |
| `/public/section65b/:parcelId` | GET | View Section 65B certificate |
| `/public/title-deed/:parcelId` | GET | **Download official Title Deed PDF** with Section 65B cert |
| `/public/history/:parcelId` | GET | Get property transfer history from blockchain |

---

## 🔐 Security & Production Notes

### ⚠️ DEMO ONLY — Not Production-Ready

This is a **demonstration** for proof-of-concept. For production deployment:

### Blockchain
- ❌ **DO NOT** use Hardhat local network in production
- ✅ Deploy to permissioned network:
  - **Hyperledger Besu** (IBFT2 consensus)
  - **Quorum** (IBFT/Raft consensus)
  - **Polygon Supernets** (permissioned mode)
- ✅ Use **multi-sig** for admin operations (Gnosis Safe)
- ✅ Implement **HSM** for key management (AWS CloudHSM / Azure Key Vault)
- ✅ Enable contract upgradeability (TransparentUpgradeableProxy)

### Authentication & Keys
- ❌ **DO NOT** store private keys in .env files
- ✅ Use HSM / Key Vault for all signing operations
- ✅ Implement OAuth 2.0 / SAML for SSO
- ✅ Use hardware tokens (YubiKey) for 2FA (not console OTP)
- ✅ Rotate JWT secrets regularly via secrets manager

### Document Storage
- ❌ **DO NOT** store documents in local ./uploads folder
- ✅ Use government-grade cloud storage:
  - AWS S3 with WORM (Write Once Read Many)
  - Azure Blob Storage (immutable)
  - Enterprise IPFS pinning (Pinata Pro / Infura)
- ✅ Encrypt documents at rest (AES-256)
- ✅ Virus scan all uploads (ClamAV integration)
- ✅ Enforce file size limits & type validation

### Database
- ✅ Use MongoDB Atlas (M10+) or self-hosted replica set
- ✅ Enable encryption at rest
- ✅ Implement backup & disaster recovery
- ✅ Use connection string encryption

### API Security
- ✅ Deploy behind reverse proxy (Nginx) with TLS 1.3
- ✅ Implement rate limiting per user/IP (not just global)
- ✅ Add WAF (CloudFlare / AWS WAF)
- ✅ Enable CORS only for known domains
- ✅ Use Helmet.js (already included)

### Monitoring & Compliance
- ✅ Integrate Prometheus + Grafana for metrics
- ✅ Centralize logs (ELK stack / CloudWatch)
- ✅ Set up alerting for failed transactions
- ✅ Conduct regular security audits
- ✅ Implement GDPR/data protection controls

### Legal & Regulatory
- ✅ Consult legal counsel for:
  - Amendments to Registration Act
  - Section 65B certificate validity
  - Digital signature compliance (IT Act)
  - Data retention policies
- ✅ Obtain government approvals for blockchain use
- ✅ Define dispute resolution mechanisms

---

## 🌍 Internationalization

The UI supports **English** and **Hindi** via i18next. To add more languages:

1. Create `frontend/i18n/{lang}.json` (e.g., `ta.json` for Tamil)
2. Add resource in `frontend/src/i18n.js`
3. Test with `localStorage.setItem('lang', 'ta')` and reload

---

## 🛠️ Troubleshooting

### Contract not deployed
```bash
# Ensure Hardhat node is running first
npx hardhat node

# Then deploy
npx hardhat run scripts/deploy.js --network localhost
```

### MongoDB connection error
- Check MongoDB is running: `mongod --version`
- Or use Atlas: update `MONGO_URI` in `.env`

### Python service not starting
```bash
cd python-service
pip install --upgrade pip
pip install -r requirements.txt
uvicorn app:app --port 8001
```

### OTP not showing
Check the **backend terminal** — OTP is printed there for demo purposes.

### Port already in use
Change ports in:
- Backend: `PORT=4000` in `.env`
- Python: `uvicorn app:app --port 8001`
- Frontend: `vite.config.js` → `server.port: 3000`

---

## 📊 Sample Dataset

The seed script creates:
- **1 Super Admin**
- **1 Registrar**
- **1 Citizen**
- **100 demo properties** (first 10 on-chain for speed)

Properties use realistic parcel IDs (e.g., `DEMO-00001`) across 5 states.

---

## 🤝 Contributing

This is a demo project. For production use, fork and adapt to your requirements.

---

## 📄 License

MIT License — see LICENSE file.

---

## 📞 Support

For questions or issues during demo setup, check:
- Hardhat docs: https://hardhat.org/docs
- FastAPI docs: https://fastapi.tiangolo.com/
- React Router: https://reactrouter.com/

---

## ✅ Acceptance Criteria Checklist

- [x] Super Admin can create Registrar → role granted on-chain
- [x] Registrar can create property → txHash returned
- [x] Section 65B certificate generated & stored
- [x] Citizen can request transfer → stored in DB as PENDING
- [x] Registrar approves transfer → chain updated, owner changed
- [x] Permission enforcement → citizen cannot call createProperty
- [x] Public search masks PII (email)
- [x] Property history timeline from blockchain events
- [x] Failure case: chain error stored in DB audit log
- [x] Hardhat RBAC tests pass
- [x] Multilingual UI (EN + HI)
- [x] WCAG AA accessibility (keyboard nav, contrast, aria labels)

---

**Built with ❤️ for transparent land administration**
