<div align="center">

# PixelMart

**Curated Digital Assets Marketplace with AI-Assisted Discovery**

[![Next.js](https://img.shields.io/badge/Next.js-App%20Router-0b3b42?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-0b3b42?style=for-the-badge&logo=typescript&logoColor=f59e0b)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-0b3b42?style=for-the-badge&logo=tailwindcss&logoColor=f59e0b)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-API-0b3b42?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-0b3b42?style=for-the-badge&logo=mongodb&logoColor=f59e0b)](https://www.mongodb.com/)

**Live App:** `https://pixelmart-client-mu.vercel.app` · **API:** `https://pixelmart-server-self-three.vercel.app/api/v1`

![PixelMart Hero & Category Preview](./public/hero-preview.png)

</div>

---

## Purpose

**PixelMart** is a full-stack digital marketplace where independent creators sell UI kits, templates, 3D assets, graphics, icons, and fonts, while buyers browse public listings, get recommendations from a dedicated AI assistant, manage wishlists, and purchase verified assets with login-gated checkout.

## Visual Direction

| Token      | Role                              | Value                   |
| :--------- | :-------------------------------- | :---------------------- |
| Deep Teal  | Primary brand & featured surfaces | `#0b3b42`               |
| Warm Cream | Editorial canvas & light sections | `#f7f7f2`               |
| Amber Gold | CTAs, highlights & badges         | `#f59e0b` / `amber-300` |

## Architecture Overview

```text
┌───────────────────────────┐       REST / JSON       ┌───────────────────────────┐
│   Next.js (App Router)    │ ───────────────────────▶ │      Express + Node       │
│  • / (Home, Sections)     │ ◀─────────────────────── │  • Auth & Role Guards     │
│  • /products & /[id]      │   JWT / Session Auth    │  • Products (Approved)    │
│  • /assistant (AI Chat)   │                         │  • Wishlist & Verification  │
└─────────────┬─────────────┘                         └─────────────┬─────────────┘
              │                                                     │
              ▼                                                     ▼
   Tailwind CSS + Lucide UI                              MongoDB (Mongoose ODM)
```

## Key Features

- **Distinct Storefront Sections:**
  - **Featured Products:** 6 approved products queried with a MongoDB limit, full-bleed photo cards with hover/tap detail overlays, and a mobile horizontal swipe rail.
  - **Trending Products:** Continuous auto-scrolling marquee with pause/resume controls, edge fade masks, and rank badges.
  - **How It Works:** Interactive buyer/seller workflow with a sticky preview panel.
  - **Animated Footer:** Full-width `#0b3b42` footer with a paused-on-hover cross-fade loop between core requirements and the 4-column directory + watermark.
- **Dedicated AI Assistant (`/assistant`):** Offloads product recommendation chat to its own route for cleaner UX and lower token overhead.
- **Guest Browsing & Protected Purchase:** Guests can inspect public product details; buying redirects to login.
- **Optional Differentiators Implemented:**
  - **Wishlist:** Embedded user array preventing duplicates, with save/remove controls.
  - **Seller Verification:** Verification submission, admin approval/rejection, and verified profile badges.

## npm Packages Used

| Package               | Purpose                                          |
| :-------------------- | :----------------------------------------------- |
| `next`                | App Router SSR/SSG, routing, and API integration |
| `react` / `react-dom` | Component UI and client interactivity            |
| `typescript`          | Static typing across frontend and backend        |
| `tailwindcss`         | Utility-first styling and responsive layouts     |
| `lucide-react`        | UI icons (arrows, stars, mail, badges, controls) |
| `better-auth`         | Authentication and session management            |
| `express`             | REST API routing and middleware                  |
| `mongoose`            | MongoDB schemas, queries, and population         |

## Local Setup

```bash
# 1. Clone the repository
git clone [https://github.com/sahad-ibne/pixelmart.git](https://github.com/sahad-ibne/pixelmart.git)
cd pixelmart

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local

# 4. Run development server
npm run dev
```
