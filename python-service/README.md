# Python Document Service

FastAPI microservice for the National Land Registry.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/hash-document` | Upload a file, returns SHA-256 hash |
| POST | `/generate-section65b` | Generate signed Section 65B certificate |
| POST | `/ocr` | OCR an image (requires Tesseract) |
| GET  | `/health` | Health check |

## Run

```bash
cd python-service
pip install -r requirements.txt
uvicorn app:app --reload --port 8001
```

## Demo Signing Key

On first run, a demo RSA-2048 key pair is auto-generated in `keys/`.

**PRODUCTION**: Replace with HSM-backed key (AWS CloudHSM / Azure Key Vault).

## OCR (Optional)

Install Tesseract:
- **Windows**: https://github.com/UB-Mannheim/tesseract/wiki
- **Linux**: `sudo apt-get install tesseract-ocr`
- **macOS**: `brew install tesseract`
