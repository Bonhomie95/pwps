# Prince White Photography Studio 🎬

Full-stack web platform for Prince White Photography Studio, Lagos.

## Tech Stack
- **Frontend**: React + Vite, TanStack Query, Framer Motion, React Hook Form, Zustand
- **Backend**: Node.js + Express, Prisma ORM
- **Database**: PostgreSQL
- **Media**: Cloudinary
- **Notifications**: Nodemailer + Twilio WhatsApp

## Quick Start

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env        # Fill in all values
npx prisma generate
npx prisma migrate dev --name init
node src/prisma/seed.js     # Seeds DB with services, categories, defaults
npm run dev                 # Runs on http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev                 # Runs on http://localhost:5173
```

## Admin Access (after seed)
- URL: http://localhost:5173/admin
- Email: admin@princewhitestudio.com
- Password: PrinceWhite2024!
- **⚠️ Change password immediately after first login!**

## Environment Variables
See `backend/.env.example` for all required values:
- DATABASE_URL (PostgreSQL)
- JWT_SECRET
- CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET
- SMTP credentials (Gmail app password recommended)
- TWILIO_ACCOUNT_SID / AUTH_TOKEN (for WhatsApp)

## Deployment
- **Frontend** → Vercel (connect GitHub repo)
- **Backend + DB** → Railway (Node.js + PostgreSQL)
- **Media** → Cloudinary (free tier: 25GB)

## Features
✅ Public portfolio gallery with lightbox  
✅ 12 gallery categories (Wedding, Jet Set, Model, etc.)  
✅ 1-hour slot booking system with real-time availability  
✅ Service-based pricing + per-slot price overrides  
✅ Guest booking + account booking  
✅ Email + WhatsApp notifications on booking/inquiry  
✅ Admin: full booking calendar + status management  
✅ Admin: drag & drop media upload to Cloudinary  
✅ Admin: services CRUD (12 seeded defaults)  
✅ Admin: blog/stories editor  
✅ Admin: inquiry inbox  
✅ Admin: working hours + blocked dates  
✅ Admin: site settings  
✅ Dark luxury UI (black + gold)  
✅ Fully responsive  
