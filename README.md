# WealthMind — AI-Powered Personal Finance Platform

WealthMind is a production-ready full-stack personal finance platform combining intelligent transaction tracking, financial planning tools, and a unified AI Financial Coach powered by Claude (Anthropic).

---

## Features

### Core Finance
- **Dashboard** — balance overview, financial health score, upcoming bills, savings goals, budget progress, AI insights
- **Transactions** — manual + CSV import (SBI/HDFC/ICICI/Generic), AI auto-categorization, anomaly detection
- **Accounts** — Credit Cards, Savings, FDs, Investments, Loans with net worth summary
- **Budgets** — monthly category limits, AI suggestions, GREEN/AMBER/RED status tracking
- **Net Worth** — historical snapshots with trend chart
- **Subscriptions** — auto-detection from transaction history, pause/cancel management
- **Categories** — spending breakdown with visual bars

### New Production Features
- **Payments (Razorpay)** — create orders, secure webhook signature verification, payment history
- **Savings Goals** — track targets with progress bars, contribute amounts, completion notifications
- **Bill & EMI Reminders** — recurring reminders for credit cards, rent, utilities, loans; auto-schedule next occurrence on payment
- **Financial Health Score** — 0–100 score across 5 dimensions: savings rate, budget adherence, debt ratio, emergency fund, spending consistency
- **Notifications** — in-app notification center for budget alerts, bill reminders, goal milestones, payment confirmations, AI insights
- **AI Financial Coach** — unified page combining Q&A, spending analysis, budget advice, what-if simulations, and savings projections
- **Investment Tracker** — portfolio management for stocks, mutual funds, ETFs, crypto, gold, and fixed deposits with profit/loss tracking
- **OCR Receipt Scanner** — upload receipt images/PDFs to automatically extract merchant, amount, date, category, and payment method
- **Monthly Reports** — generate downloadable PDF, Excel, or CSV reports with income, expenses, budget performance, and financial health

---

## What Was Removed

| Removed | Reason |
|---|---|
| Mood Tags (IMPULSE/PLANNED/REGRET/NECESSITY) | Low financial value |
| Future Self module | Overlaps with AI Coach |
| What-If as separate page | Merged into AI Coach |
| Split Expenses | Outside scope of personal finance |

---

## Tech Stack

### Backend
| | |
|---|---|
| Framework | Spring Boot 3.2 (Java 17) |
| Database | MySQL 8 |
| Migrations | Flyway (V1–V4) |
| Auth | JWT + Refresh Tokens (JJWT 0.12) |
| AI | Anthropic Claude API |
| Payments | Razorpay |
| Build | Maven |

### Frontend
| | |
|---|---|
| Framework | React 18 + Vite |
| Routing | React Router v6 |
| State | Zustand |
| Server state | TanStack React Query v5 |
| Styling | Tailwind CSS v3 |
| Charts | Recharts |
| HTTP | Axios |

### Infrastructure
| | |
|---|---|
| Reverse proxy | Nginx |
| Containers | Docker + Docker Compose |

---

## Project Structure

```
aitracker/
├── backend/src/main/java/com/wealthmind/
│   ├── config/          # Security, Anthropic WebClient
│   ├── controller/      # 14 REST controllers
│   ├── dto/             # Request/response DTOs
│   ├── entity/          # 12 JPA entities
│   ├── exception/       # GlobalExceptionHandler
│   ├── repository/      # Spring Data JPA repos
│   └── service/         # Business logic (12 services)
│
├── backend/src/main/resources/
│   ├── db/migration/    # V1–V4 Flyway migrations
│   └── application.yml
│
├── frontend/src/
│   ├── components/
│   │   ├── layout/      # AppLayout, Sidebar, AiPanel
│   │   └── ui/          # BudgetBar, CategoryPill, KpiCard, Modal, etc.
│   ├── lib/             # api.js, utils.js
│   ├── pages/           # 16 page components
│   ├── store/           # Zustand authStore
│   └── App.jsx          # Routes
│
├── nginx/nginx.conf
├── docker-compose.yml
└── .env.example
```

---

## Getting Started

### Prerequisites
- [Docker](https://www.docker.com/get-started) and Docker Compose
- An [Anthropic API key](https://console.anthropic.com/)
- (Optional) A [Razorpay account](https://razorpay.com/) for payment features

### 1. Clone the repo
```bash
git clone https://github.com/your-username/aitracker.git
cd aitracker
```

### 2. Configure environment
```bash
cp .env.example .env
```
Edit `.env`:
```env
DB_PASSWORD=your_secure_password
JWT_SECRET=your_jwt_secret_min_32_chars
ANTHROPIC_API_KEY=sk-ant-your-key-here

# Optional — leave blank to use demo/mock mode
RAZORPAY_KEY_ID=rzp_test_xxxxx
RAZORPAY_KEY_SECRET=your_razorpay_secret
```

### 3. Start everything
```bash
docker compose up --build
```

Open **http://localhost** and register an account.

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `DB_PASSWORD` | MySQL root password | *(required)* |
| `JWT_SECRET` | JWT signing secret (min 32 chars) | *(required)* |
| `ANTHROPIC_API_KEY` | Claude API key | *(required for AI)* |
| `AI_MODEL` | Claude model ID | `claude-sonnet-4-20250514` |
| `AI_CALLS_PER_USER_PER_DAY` | Daily AI call limit per user | `20` |
| `RAZORPAY_KEY_ID` | Razorpay key ID | *(optional — demo mode if blank)* |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret | *(optional)* |
| `JWT_EXPIRY_MINUTES` | Access token TTL | `60` |
| `REFRESH_TOKEN_EXPIRY_DAYS` | Refresh token TTL | `30` |

---

## Database Migrations

| Migration | Description |
|---|---|
| `V1__init_schema.sql` | Core tables: users, accounts, transactions, budgets, net_worth_snapshots, subscriptions, ai tables |
| `V2__add_financial_scenarios.sql` | Financial scenarios (legacy — data preserved) |
| `V3__refactor_remove_features.sql` | Drops mood_tag column, split_expenses, financial_scenarios |
| `V4__add_new_features.sql` | Adds savings_goals, bill_reminders, health_scores, notifications, payments, user_categories |
| `V5__add_investments_and_receipts.sql` | Adds investments portfolio tracker and receipt scanner with OCR |

---

## API Reference

| Resource | Base Path |
|---|---|
| Auth | `/api/auth` |
| Transactions | `/api/transactions` |
| Accounts | `/api/accounts` |
| Budgets | `/api/budgets` |
| Insights | `/api/insights` |
| Net Worth | `/api/networth` |
| Subscriptions | `/api/subscriptions` |
| AI Coach | `/api/ai` |
| Savings Goals | `/api/goals` |
| Bill Reminders | `/api/bills` |
| Payments | `/api/payments` |
| Financial Health | `/api/health-score` |
| Notifications | `/api/notifications` |
| Profile | `/api/profile` |
| Investments | `/api/investments` |
| Receipt Scanner | `/api/receipts` |
| Reports | `/api/reports` |

All endpoints require `Authorization: Bearer <token>` except `/api/auth/**`.

---

## Payment Integration

WealthMind uses **Razorpay** for payment processing.

**Flow:**
1. Frontend calls `POST /api/payments/create-order` → backend creates Razorpay order
2. Frontend opens Razorpay checkout with the order ID
3. On success, frontend calls `POST /api/payments/verify` with the payment signature
4. Backend verifies HMAC-SHA256 signature and marks payment as PAID

**Demo mode:** If `RAZORPAY_KEY_ID` is blank, payments run in mock mode — orders are created locally and verification is auto-approved, allowing you to test the full flow without real credentials.

---

## Local Development (without Docker)

```bash
# Backend
cd backend
mvn spring-boot:run

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

Frontend dev server: **http://localhost:5173** (proxied to backend on :8080)

---

## License

MIT
