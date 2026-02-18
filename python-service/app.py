"""
FastAPI microservice for document processing:
  - /hash-document     — compute SHA-256 of uploaded file
  - /generate-section65b — generate & sign a Section 65B certificate (JSON)
  - /ocr               — OCR via pytesseract (optional)

PRODUCTION NOTES:
  - Replace demo signing key with HSM-backed key.
  - Add virus scanning (ClamAV) before processing.
  - Add file-size & type validation.
  - Deploy behind a reverse proxy with TLS.
  - Use proper certificate chain for Section 65B signing.
"""
import hashlib
import json
import os
import base64
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.backends import default_backend

app = FastAPI(
    title="Land Registry Document Service",
    description="Section 65B certificate generation, document hashing, OCR",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:4000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---- Key Management ----
KEYS_DIR = Path(__file__).parent / "keys"
PRIVATE_KEY_PATH = KEYS_DIR / "signing_key.pem"
PUBLIC_KEY_PATH = KEYS_DIR / "signing_key_pub.pem"


def ensure_keys():
    """Generate demo RSA key pair if not present."""
    KEYS_DIR.mkdir(parents=True, exist_ok=True)
    if not PRIVATE_KEY_PATH.exists():
        private_key = rsa.generate_private_key(
            public_exponent=65537,
            key_size=2048,
            backend=default_backend(),
        )
        with open(PRIVATE_KEY_PATH, "wb") as f:
            f.write(
                private_key.private_bytes(
                    encoding=serialization.Encoding.PEM,
                    format=serialization.PrivateFormat.PKCS8,
                    encryption_algorithm=serialization.NoEncryption(),
                )
            )
        with open(PUBLIC_KEY_PATH, "wb") as f:
            f.write(
                private_key.public_key().public_bytes(
                    encoding=serialization.Encoding.PEM,
                    format=serialization.PublicFormat.SubjectPublicKeyInfo,
                )
            )
        print("Generated demo RSA key pair in", KEYS_DIR)


ensure_keys()


def load_private_key():
    with open(PRIVATE_KEY_PATH, "rb") as f:
        return serialization.load_pem_private_key(f.read(), password=None, backend=default_backend())


def load_public_key():
    with open(PUBLIC_KEY_PATH, "rb") as f:
        return serialization.load_pem_public_key(f.read(), backend=default_backend())


# ---- Models ----
class Section65BRequest(BaseModel):
    documentHash: str
    fileName: str
    uploadedBy: str
    chainOfCustody: Optional[list] = None
    ocrConfidence: Optional[float] = None


class HashResponse(BaseModel):
    sha256: str
    fileName: str


class Section65BResponse(BaseModel):
    certificate: dict
    signature: str
    publicKey: str


class OCRResponse(BaseModel):
    text: str
    confidence: float
    fileName: str


# ---- Endpoints ----

@app.get("/health")
async def health():
    return {"status": "ok", "service": "python-document-service"}


@app.post("/hash-document", response_model=HashResponse)
async def hash_document(file: UploadFile = File(...)):
    """Compute SHA-256 hash of an uploaded document."""
    contents = await file.read()
    digest = hashlib.sha256(contents).hexdigest()
    return HashResponse(sha256=digest, fileName=file.filename or "unknown")


@app.post("/generate-section65b", response_model=Section65BResponse)
async def generate_section65b(req: Section65BRequest):
    """
    Generate a Section 65B certificate (Indian Evidence Act) as a signed JSON.

    The certificate attests that the electronic record is a true copy
    produced from the computer system during ordinary operation.

    LEGAL NOTE: In production, this certificate must be signed by a
    person holding a responsible position. The signing key must be
    protected by HSM. Consult legal counsel for compliance with
    Section 65B of the Indian Evidence Act, 1872 (as amended).
    """
    certificate = {
        "type": "Section65B_Certificate",
        "version": "1.0",
        "documentHash": req.documentHash,
        "hashAlgorithm": "SHA-256",
        "fileName": req.fileName,
        "uploadedBy": req.uploadedBy,
        "uploadedAt": datetime.now(timezone.utc).isoformat(),
        "chainOfCustody": req.chainOfCustody or [
            {
                "action": "uploaded",
                "by": req.uploadedBy,
                "at": datetime.now(timezone.utc).isoformat(),
                "system": "National Land Registry Demo",
            }
        ],
        "ocrConfidence": req.ocrConfidence,
        "attestation": (
            "I hereby certify that the electronic record identified by the above hash "
            "is produced by the computer system during its ordinary operation and the "
            "information contained therein is derived from information fed into the "
            "computer in the ordinary course of activities. This certificate is issued "
            "under Section 65B of the Indian Evidence Act, 1872."
        ),
        "signerInfo": {
            "system": "National Land Registry — Demo Instance",
            "keyType": "RSA-2048 (DEMO — replace with HSM in production)",
        },
        "generatedAt": datetime.now(timezone.utc).isoformat(),
    }

    # Sign the certificate JSON
    cert_bytes = json.dumps(certificate, sort_keys=True).encode("utf-8")
    private_key = load_private_key()
    signature = private_key.sign(
        cert_bytes,
        padding.PSS(
            mgf=padding.MGF1(hashes.SHA256()),
            salt_length=padding.PSS.MAX_LENGTH,
        ),
        hashes.SHA256(),
    )
    sig_b64 = base64.b64encode(signature).decode("utf-8")

    # Public key for verification
    pub_pem = load_public_key().public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    ).decode("utf-8")

    return Section65BResponse(
        certificate=certificate,
        signature=sig_b64,
        publicKey=pub_pem,
    )


@app.post("/ocr", response_model=OCRResponse)
async def ocr_document(file: UploadFile = File(...)):
    """
    Optional OCR endpoint using pytesseract.
    Returns extracted text and confidence score.

    NOTE: Requires Tesseract installed on the system.
    On Windows: download from https://github.com/UB-Mannheim/tesseract/wiki
    On Linux: apt-get install tesseract-ocr
    """
    try:
        import pytesseract
        from PIL import Image
        import io

        contents = await file.read()
        image = Image.open(io.BytesIO(contents))
        data = pytesseract.image_to_data(image, output_type=pytesseract.Output.DICT)

        text = pytesseract.image_to_string(image)
        confidences = [int(c) for c in data["conf"] if int(c) > 0]
        avg_confidence = sum(confidences) / len(confidences) if confidences else 0.0

        return OCRResponse(
            text=text,
            confidence=round(avg_confidence / 100, 2),
            fileName=file.filename or "unknown",
        )
    except ImportError:
        raise HTTPException(
            status_code=501,
            detail="pytesseract not available. Install Tesseract OCR engine.",
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
