# 🚀 Quick Start Guide

## Step 1: Open Terminal/Command Prompt
Open PowerShell, Command Prompt, or VS Code Terminal in this directory:
```
c:\Users\HARSHIT\OneDrive\Desktop\bank project
```

## Step 2: Install Dependencies
```bash
npm install
```

## Step 3: Create .env File
Copy `.env.example` to `.env`:
```bash
copy .env.example .env
```

Then edit `.env` and set:
- `DATABASE_URL=` (Supabase pooled URL, often port `6543`)
- `DIRECT_URL=` (Supabase direct URL, port `5432`)
- `NEXT_PUBLIC_SUPABASE_URL=`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY=`
- `ANTHROPIC_API_KEY=your_key_from_console.anthropic.com`

## Step 4: Set Up Database

Run:
```bash
npx prisma generate
npx prisma migrate dev --name init_supabase
npx prisma db seed
```

## Step 5: Start the Server
```bash
npm run dev
```

You should see:
```
✓ Ready in X seconds
○ Local: http://localhost:3000
```

## Step 6: Open Browser
Go to: **http://localhost:3000**

**Sign up / sign in using Supabase Auth (email + password).**

To seed sample transactions for your account, call:
- `POST /api/seed-demo` (must be logged in)

---

## Troubleshooting

**"npm is not recognized"**
- Install Node.js from https://nodejs.org/ (v20+)
- Restart your terminal after installing

**"Port 3000 already in use"**
- Kill the process using port 3000, or
- Change port: `set PORT=3001 && npm run dev`

**"Database connection error"**
- Make sure PostgreSQL is running
- Check DATABASE_URL in .env matches your PostgreSQL setup

**"Cannot find module"**
- Run `npm install` again
- Delete `node_modules` and `package-lock.json`, then `npm install`
