# Smart Community Matching Platform

This is a comprehensive full-stack matching platform built for the MCA final year project. 

## Tech Stack
- **Frontend:** React.js + Vite + Vanilla CSS
- **Backend:** Node.js + Express
- **Database:** PostgreSQL + Prisma ORM
- **Authentication:** JWT + bcrypt

## Folder Structure
- `/client`: The React.js frontend repository.
- `/server`: The Express backend repository featuring Prisma ORM integration.

## Getting Started

1. Set up your PostgreSQL database (pgAdmin or Docker).
2. Inside `/server`, duplicate `.env.example` to `.env` (or configure the provided `.env`) and add your `DATABASE_URL`.
3. Run migrations from the server directory:
   `npm run prisma:push`
4. Start both servers:
   - Server: `cd server && npm run dev`
   - Client: `cd client && npm run dev`
