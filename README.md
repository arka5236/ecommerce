# ecommerce

# Ecommerce Platform

A full-stack ecommerce application with a React storefront, an Express API, PostgreSQL persistence, and Stripe payment integration.

## Features

- Product catalog and category browsing
- Customer registration, sign-in, and token-based authentication
- Shopping cart and order management
- Stripe payment and webhook endpoints
- Admin page and seeded example products

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS, React Router, Axios
- **Backend:** Node.js, Express
- **Database:** PostgreSQL
- **Payments:** Stripe

## Requirements

- Node.js 20.19+ (or 22.12+) and npm
- PostgreSQL
- Stripe test API keys for payment functionality

## Getting started

Run these commands from the project root.

### 1. Install dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 2. Configure the backend

Create `server/.env` with your local PostgreSQL connection string, long random JWT secrets, and Stripe test credentials:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/ecommerce
CLIENT_URL=http://localhost:5173
JWT_ACCESS_SECRET=replace_with_a_long_random_secret
JWT_REFRESH_SECRET=replace_with_a_different_long_random_secret
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_stripe_webhook_secret
```

Create the `ecommerce` database in PostgreSQL before continuing. Keep `.env` files and real credentials private; do not commit them.

### 3. Configure the frontend

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
```

The API URL defaults to `http://localhost:5000/api` if `VITE_API_URL` is omitted.

### 4. Initialize and seed the database

From the project root:

```bash
cd server
npm run db:seed
```

This command runs `server/db/001_init.sql` and inserts sample categories, products, and an admin user. The seed code assigns the admin account a known development password; change or remove that credential before deploying anywhere other than a local development environment.

### 5. Start the application

Open two terminals from the project root.

Terminal 1 — backend:

```bash
cd server
npm run dev
```

Terminal 2 — frontend:

```bash
cd client
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The API listens on [http://localhost:5000](http://localhost:5000).

## API routes

All API routes are prefixed with `/api`.

| Route | Purpose |
| --- | --- |
| `/auth` | Registration, sign-in, sign-out, and token refresh |
| `/products` | Product catalog |
| `/cart` | Customer cart |
| `/orders` | Customer orders |
| `/payments` | Stripe payment operations |
| `/payments/webhook` | Stripe webhook receiver |

## Useful commands

Run commands from the relevant package directory (`client` or `server`).

| Command | Package | Description |
| --- | --- | --- |
| `npm run dev` | `client` | Start the Vite development server |
| `npm run build` | `client` | Build the frontend for production |
| `npm run preview` | `client` | Preview the production frontend build |
| `npm run lint` | `client` | Lint the frontend |
| `npm run dev` | `server` | Start the API with Node watch mode |
| `npm start` | `server` | Start the API |
| `npm run lint` | `server` | Lint the backend |
| `npm run db:seed` | `server` | Create the schema and insert seed data |

## Project structure

```text
client/
  src/
    api/             API client
    components/      Shared UI components
    context/         React context
    pages/           Storefront pages
server/
  db/                SQL schema and seed script
  src/
    config/          Database configuration
    controllers/     Request controllers
    middleware/      Authentication middleware
    routes/          API route handlers
```

## Notes

- The SQL schema is in `server/db/001_init.sql`.
- Use Stripe test credentials during local development. Stripe webhooks need a valid webhook signing secret.
- The server's `npm test` command is currently a placeholder; no automated backend tests are configured yet.
