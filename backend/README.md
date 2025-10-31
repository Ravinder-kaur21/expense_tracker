# Expense Tracker - Backend

Simple Node.js + Express backend for the Expense Tracker app.

Prerequisites
- Node.js v18+ installed
- MongoDB (local or Atlas)

Setup
1. Copy .env.example to .env and set values.
2. Install dependencies: npm install
3. Start in dev: npm run dev

Available endpoints
- POST /api/auth/register
- POST /api/auth/login
- GET /api/transactions
- POST /api/transactions
- PUT /api/transactions/:id
- DELETE /api/transactions/:id
