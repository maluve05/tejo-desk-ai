# Tejo Desk AI

**AI-native analyst and private-client desk for Tejo Capital** — built at Nova AI Night 2026 (Equibles track).

> **AI drafts, a person approves, every number has a source.**

**Live:** https://hack.chitswa.com — Cloudflare Workers + Containers, Python FastAPI backend, React/Vite frontend served from `tejo_desk/static/`, Equibles market data integration.

---

## Core Workflows

### 1. Private-Client Chat (EN/PT)
Live Equibles portfolio return estimates (`since_30_nov`) with source citations on every number. Anti-hallucination behavior on missing data, handoff to adviser ("Ask my adviser"), and ElevenLabs EN/PT voice support (`/api/voice/speak`, `/api/voice/listen`) with text fallback.

### 2. Adviser Inbox
Server-enforced client isolation — advisers only see their own clients. Urgency and leaving-client detection (flagging 9 clients worth EUR 11.1M), AI-drafted replies, and a human approve-to-chat workflow (`POST /api/staff/inbox/{id}/approve`).

### 3. Live UCITS 5/10/40 Fund Limits
Side-by-side comparison of Tejo's internal 30 Nov valuation against live Equibles market prices (`GET /api/staff/limits`), with deterministic rebalance-to-comply calculations. Never places or recommends orders.

### 4. Cited Earnings Notes
One-page structured drafts (`POST /api/analyst/earnings-note`) grounded strictly in Equibles call data, automatically filtering unsupported claims, with analyst approval.

### 5. Compliance Radar & Q3 Letter Audit
`GET /api/compliance/radar` and `tejo_desk/Q3_LETTER_AUDIT.md`.

---

## Security & Defense Architecture

- **6-role server-side RBAC** (`client`, `adviser`, `partner`, `analyst`, `cio`, `compliance`) with signed HttpOnly session cookies (`tejo_desk/auth.py`).
- **`/api/arena`** endpoint locked strictly to `PC-001` and isolated from the staff inbox.
- **Defense pipeline** (`defense_starter/security_gate.py`): `InputGuard`, nonce spotlighting, `ToolPolicyGate`, `EgressSecretScrubber`, `HashChainedAuditLog` (`GET /api/security/audit-verify`), strict CSP, and env-var-only secrets/flags.

---

## Local Run & Tests

**Install**
```bash
pip install -r requirements.txt
```

**Run tests offline**
```bash
DEMO_MODE=offline python -m pytest
```
Windows PowerShell:
```powershell
$env:DEMO_MODE="offline"; python -m pytest
```

**Run server locally**
```bash
uvicorn tejo_desk.server:app --host 0.0.0.0 --port 3001
```

**Build frontend** (optional — prebuilt in `tejo_desk/static/`)
```bash
cd web && npm install && npm run build
```
