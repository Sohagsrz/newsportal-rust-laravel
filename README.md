# Bartayan News (`newsportal-rust-laravel`)

A full-stack **Prothom Alo–style bilingual (Bangla & English) news portal** and **newsroom CMS** built with **[Laravel for Rust](https://laravel.com/rust/)** (`laravel-rust`, Tokio, Axum, SQLx/PostgreSQL) and **Inertia.js + React + TypeScript + Tailwind CSS**.

---

## Highlights

- **Prothom Alo–Inspired Broadsheet UI**:
  - Clean newspaper grid with signature editorial red (`#D60000`), `Noto Serif Bengali` + `Hind Siliguri` + `Playfair Display` typography.
  - Breaking News ticker, sticky category navigation, Lead + 2x2 Secondary Lead hero, tabbed **সর্বশেষ (Latest)** & **সর্বাধিক পঠিত (Most Read)** sidebar, **মতামত (Opinion)** strip, category archives, and live search.
- **Role-Based Access Control (RBAC)**:
  - Database-backed `roles`, `permissions`, `role_has_permissions`, and `user_has_roles` tables enforced by compile-time `#[policy]` guards (`ArticlePolicy`, `CategoryPolicy`, `UserPolicy`, `RolePolicy`, `CurationPolicy`, `BreakingNewsPolicy`, `AuditLogPolicy`).
  - 5 newsroom roles: `Super Admin`, `Chief Editor`, `Sub-Editor`, `Reporter`, and `Columnist`.
- **Editorial Workflow & Governance**:
  - State machine: `draft` → `pending_review` → `changes_requested` / `approved` → `published` → `archived`.
  - Automatic `article_revisions` snapshots and immutable `audit_logs` on every action.
- **Newsroom Admin Panel** (`/admin`):
  - Dashboard KPIs & pending review queue
  - Story composer & workflow transition panel
  - Homepage Lead & Secondary slot curation (`/admin/curation`)
  - Breaking News ticker manager (`/admin/breaking`)
  - Categories, Staff & Role assignment, and interactive RBAC Permission Matrix (`/admin/roles`)

---

## Project Structure

```text
news/
├── deploy/
│   └── docker-compose.yml        # PostgreSQL 16 + Redis 7 services
└── portal/                       # Laravel Rust application
    ├── database/
    │   ├── migrations/           # RBAC, editorial, curation & audit schema
    │   └── seeders/              # Roles, permissions, staff, categories & articles
    ├── resources/
    │   ├── css/app.css           # Tailwind CSS v4 + editorial theme
    │   ├── views/app.html        # Root Inertia HTML + Bengali/English fonts
    │   └── js/
    │       ├── components/       # PortalLayout, AdminLayout
    │       └── pages/            # Portal/*, Admin/*, Auth/Login
    ├── src/
    │   ├── actions/              # workflow.rs, audit.rs
    │   ├── http/handlers/        # portal.rs, auth.rs, admin/*
    │   ├── http/middleware/      # HandleInertiaRequests (shared auth, categories, breaking)
    │   ├── models/               # User, Role, Permission, Article, Category, Tag, Curation
    │   └── routes/               # web.rs, api.rs
    └── tests/
        └── newsroom.rs           # Portal & RBAC workflow feature tests
```

---

## RBAC Roles & Permissions

| Role | Key Capabilities |
| :--- | :--- |
| **Super Admin** | Full system access, user management, role/permission matrix, audit logs |
| **Chief Editor** | Edit/review/publish any article, curate homepage slots, manage categories & breaking news |
| **Sub-Editor** | Edit/review/publish submitted stories, manage breaking news |
| **Reporter** | Draft own stories and submit for desk review (cannot publish directly) |
| **Columnist** | Draft opinion pieces and submit for desk review |

---

## Local Setup

### Prerequisites
- **Rust** (`1.99+`) & **Cargo**
- **Node.js** (`20+`) & **npm**
- **PostgreSQL** (`14+`)

### 1. Database & Environment
```bash
createdb prothomalo_news
cd portal
cp .env.example .env
# Update DATABASE_URL in .env to point to your PostgreSQL instance
```

### 2. Install Frontend Dependencies & Build Assets
```bash
npm install
npm run build
```

### 3. Migrate, Seed & Run
```bash
cargo run -- migrate
cargo run -- db:seed
cargo run
```

Open **http://127.0.0.1:8000** for **Bartayan News**, or **http://127.0.0.1:8000/login** for the Newsroom Admin Panel.

### Demo Newsroom Accounts (`password`)
- **Super Admin**: `admin@prothomnews.test`
- **Chief Editor**: `editor@prothomnews.test`
- **Sub-Editor**: `desk@prothomnews.test`
- **Reporter**: `reporter@prothomnews.test`

---

## Testing

```bash
cd portal
npm run types:check
cargo test --test newsroom
```
