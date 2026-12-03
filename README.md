# ADUKKALA — Frontend (`ADUKKALA-Frontend`)

Standalone React + TypeScript + Vite web application for **ADUKKALA (അടുക്കള)**.

## Features

- **Customer Dine-In Experience (`/`, `/orders`, `/menu?table=5` → `/?table=5`)**
  - Minimalist hero, category filters, search, responsive 2/3/4 menu grid with View More / Show Less
  - Description-free dish cards with verified average customer ratings and rating modal
  - Swiggy-style `ADD +` / `- qty +` controls, table selection, live 2-minute order edit window, and order tracking without login
- **Role-Based Operations Portals**
  - **Staff (`/staff`, `/staff/dashboard`, `/admin/orders`)**: Kitchen & table service order queue
  - **Manager (`/manager/*`, `/admin/foods`, `/admin/categories`, `/admin/orders`, `/admin/reviews`, `/admin/tables`)**: Menu, category, order, table QR, and customer review moderation
  - **Admin (`/admin/*`, `/website`)**: Full operations, user account management (`Staff` & `Manager` creation), analytics, payments, settings, and Site Studio
  - **HTTP 403 (`/unauthorized`)**: Clean Access Denied screen for insufficient permissions

## Local Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Configure `VITE_API_URL` in `.env` (for example `http://localhost:5000/api` locally, or your deployed backend `/api` URL in production).

## Available Scripts

- `npm run dev` — Start Vite development server (`http://localhost:5173`)
- `npm run build` — Typecheck (`tsc -b`) and build production bundle to `dist/`
- `npm run lint` — Run `oxlint`
- `npm run preview` — Preview production build locally
