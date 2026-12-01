# Sales Savvy — Frontend

A responsive e-commerce web application built with **React** and **Vite**. The frontend connects to the Sales Savvy Spring Boot REST API to display products and categories, manage the shopping experience, authenticate users, and complete checkout.

**Live application:** https://salessavvy-frontend-nine.vercel.app/  
**Backend repository:** https://github.com/Mahadevswamy06/SalesSavvy-Backend

## Overview

Sales Savvy provides a customer-facing shopping interface with dedicated routes for product discovery, cart management, checkout, orders, account access, and wishlists. The application uses React Context to share authentication, cart, wishlist, theme, and notification state across the interface.

## Features

- Browse products and categories
- View individual product details and product images
- Add products to the shopping cart and manage cart items
- Save and view wishlist items
- Register and log in to a customer account
- Proceed through checkout and Razorpay payment flow
- View orders and account information
- Responsive navigation for desktop and mobile screens
- Shared application state using React Context

> **Note:** Wishlist state is currently browser-local. Persistent wishlist behavior depends on backend API support. Payment and order behavior depends on the configured backend and Razorpay credentials.

## Technology Stack

- **React 19** — component-based user interface
- **Vite 8** — development server and build tooling
- **React Router 7** — client-side routing
- **JavaScript (ES Modules)**
- **CSS** — application styling
- **Fetch API** — communication with the backend REST API
- **Razorpay Checkout** — payment interface

## Project Structure

```text
SalesSavvy-Frontend/
├── public/
├── src/
│   ├── api/             # API client and backend service functions
│   ├── components/      # Shared UI components
│   ├── context/         # Authentication, cart, wishlist and UI state
│   ├── pages/           # Application pages
│   ├── utils/           # Utility functions
│   ├── App.jsx          # Routes and application layout
│   ├── index.css        # Global styles
│   └── main.jsx         # Application entry point
├── index.html
├── package.json
└── vite.config.js
```

## Getting Started

### Prerequisites

- Node.js (current LTS version recommended)
- npm
- Sales Savvy backend running locally or a deployed backend URL

### 1. Clone the repository

```bash
git clone https://github.com/Mahadevswamy06/SalesSavvy-Frontend.git
cd SalesSavvy-Frontend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
VITE_API_BASE_URL=http://localhost:9090/api
VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
```

For a deployed backend, set `VITE_API_BASE_URL` to its API base URL, including the `/api` prefix.

### 4. Start the development server

```bash
npm run dev
```

Open the local URL printed by Vite. The configured project setup uses:

```text
http://localhost:5174
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint |

## Backend Integration

The frontend communicates with the Sales Savvy backend through the centralized API client.

- Local backend API: `http://localhost:9090/api`
- Configure the API base URL with `VITE_API_BASE_URL`.
- Requests include browser credentials to support the backend authentication cookie.
- The frontend uses the backend for product, category, user, cart, order, and payment operations where the corresponding API endpoints are available.
- Authentication uses the backend-issued HTTP-only cookie; the frontend does not read or persist JWTs in localStorage.
- State-changing requests include a CSRF preflight header and rely on the backend's trusted-origin validation.

See the [Sales Savvy Backend repository](https://github.com/Mahadevswamy06/SalesSavvy-Backend) for backend setup and configuration.

## Deployment

The frontend is deployed on Vercel.

When deploying or changing environment variables, configure:

- `VITE_API_BASE_URL` — deployed backend API base URL, including `/api`
- `VITE_RAZORPAY_KEY_ID` — Razorpay public Key ID

Rebuild and redeploy the application after changing Vite environment variables.

## Security Notes

- Variables prefixed with `VITE_` are exposed to the browser; treat them as public.
- Never add database passwords, JWT signing secrets, private API keys, or the Razorpay Key Secret to frontend environment variables.
- Keep private payment credentials and authentication signing secrets on the backend.
- Do not commit local `.env` files.

## Related Repository

- **Backend:** https://github.com/Mahadevswamy06/SalesSavvy-Backend

---

Developed as a full-stack e-commerce project.
