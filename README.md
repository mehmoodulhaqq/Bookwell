# Bookwell — Full-Stack Online Bookstore

Bookwell is a full-stack online bookstore designed to provide a complete and convenient book-shopping experience. Customers can explore books, manage their shopping carts, place orders, make payments, and manage their accounts. Administrators can manage the bookstore's catalogue, inventory, orders, customers, reviews, and store settings.

The application is built using React, Node.js, Express, and PostgreSQL, with integrated services for authentication, media storage, email delivery, and online payments.

## Project Links

- **Live Website:** https://bookwell-haven.vercel.app
- **GitHub Repository:** https://github.com/mehmoodulhaqq/Bookwell

---

## Features

### 1. Customer Features

**Book Discovery**
- Browse the complete book catalogue.
- Explore books by categories and collections.
- Search by book title, author, ISBN, and publisher.
- Filter books based on available criteria.
- Sort book listings.
- Navigate paginated book results.
- View featured and recommended collections.

**Book Details**
- View detailed book information.
- Explore descriptions, authors, publishers, and ISBN information.
- View book prices and availability.
- See related books.
- Read customer reviews and ratings.

**Authentication and Account Management**
- Customer registration and login.
- Secure authentication through Supabase Auth.
- Manage personal profile information.
- Update account details.
- Manage saved delivery addresses.
- Access protected customer account features.

**Shopping Cart**
- Add books to the shopping cart.
- Increase or decrease book quantities.
- Remove books from the cart.
- View cart items and pricing.
- Review the order before checkout.

**Wishlist**
- Add books to a personal wishlist.
- Remove books from the wishlist.
- View saved books.
- Manage favourite titles.

**Checkout and Orders**
- Guest and registered-user checkout.
- Enter customer and delivery information.
- Select available payment methods.
- Review order details before placing an order.
- View order confirmation.
- Access order history.
- View individual order details.

**Reviews**
- Read customer reviews.
- Submit book reviews and ratings.
- Access available review information on book detail pages.

### 2. Admin Features

**Dashboard**
- Access a protected administration dashboard.
- View relevant store information and management sections.

**Book Management**
- Add new books.
- Edit existing book information.
- Update book descriptions and pricing.
- Manage book cover images.
- Manage catalogue information.

**Category Management**
- Create and manage book categories.
- Update category information.
- Organize the bookstore catalogue.

**Inventory Management**
- Manage available stock.
- Update inventory quantities.
- Monitor book availability.

**Order Management**
- View customer orders.
- Access order details.
- Manage order information and processing.

**Customer Management**
- View customer information.
- Access customer-related store records.

**Review Management**
- View submitted reviews.
- Moderate customer reviews.

**Promotions and Store Settings**
- Manage promotions and coupons.
- Configure available store settings.

---

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React 19 | User interface development |
| Vite | Development server and build tool |
| Tailwind CSS 4 | Styling and responsive layouts |
| React Router 7 | Client-side routing |
| React Context API | Shared application state |
| Lucide React | Icons |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express 5 | REST API and backend framework |
| PostgreSQL | Relational database |
| node-postgres (`pg`) | PostgreSQL database connection |
| SQL Migrations | Database schema management |
| Zod | Data validation |
| Multer | File upload handling |
| Helmet | HTTP security headers |
| Express Rate Limit | API rate limiting |

### Authentication and External Services

| Service / Package | Purpose |
|---|---|
| Supabase Auth | Customer authentication |
| Cloudinary | Book cover and media storage |
| Nodemailer | Sending transactional emails |
| Brevo SMTP | Email delivery provider |
| Safepay | Hosted online payment checkout |
| Vercel | Frontend deployment |

### Development Tools

- Git
- GitHub
- ESLint
- VS Code

---

## Application Architecture

Bookwell follows a separate frontend and backend architecture.

The frontend and backend are maintained in separate directories within one GitHub repository.

### Frontend Architecture

The React frontend is responsible for:

- Rendering application pages and components.
- Handling navigation and routing.
- Managing shared application state.
- Communicating with backend REST APIs.
- Handling customer interactions.
- Displaying catalogue, cart, wishlist, and order information.
- Managing frontend authentication state.

### Backend Architecture

The Express backend is responsible for:

- Providing REST API endpoints.
- Processing application business logic.
- Verifying authentication tokens.
- Managing database operations.
- Handling book catalogue and inventory operations.
- Processing shopping carts and orders.
- Managing order-related operations.
- Handling media uploads.
- Sending transactional emails.
- Creating and verifying payment operations.

### Database Architecture

PostgreSQL is used as the primary relational database.

The database stores application information such as:

- Customer profiles.
- User roles.
- Books.
- Categories.
- Inventory.
- Shopping carts.
- Wishlists.
- Orders.
- Order items.
- Payment records.
- Reviews.
- Promotions and related store information.

Database operations are performed through the backend using the `pg` package and SQL queries.

The frontend does not connect directly to PostgreSQL.

---

## Authentication System

Bookwell uses Supabase Auth for customer authentication.

The authentication flow works as follows:

1. A customer registers or logs in through the frontend.
2. Supabase Auth handles the authentication process.
3. The frontend receives an access token.
4. The frontend sends the token with protected API requests.
5. The Express backend verifies the token through Supabase Auth.
6. The backend identifies the authenticated user and maps that identity to the corresponding PostgreSQL user profile.
7. The backend applies the required authorization rules before processing protected operations.

Customer authentication and application data are handled separately: Supabase Auth manages authentication, while PostgreSQL stores the application's user profiles and related business data.

---

## Payment Integration

Bookwell supports multiple payment methods.

### Cash on Delivery
Customers can place orders and pay when their orders are delivered.

### Bank Transfer
Customers can select bank transfer as an available payment method.

### Safepay
Safepay provides hosted online payment checkout.

The payment flow uses backend processing and webhook verification.

**Important:** A browser redirect after checkout is not sufficient proof that a payment succeeded. The backend must verify the payment through the appropriate webhook process before treating it as confirmed.

---

## Email System

Bookwell uses Nodemailer and Brevo SMTP for email delivery.

### Backend Transactional Emails

The Express backend uses:

- Nodemailer as the email-sending package.
- Brevo as the SMTP email delivery provider.

This setup is intended for custom application emails, such as transactional and order-related notifications.

### Supabase Authentication Emails

Supabase Auth uses Brevo through Supabase Custom SMTP.

This configuration is intended for authentication-related emails, such as:

- Email verification.
- Password reset.
- Authentication and account security messages.

The two email integrations have separate responsibilities: Supabase handles authentication emails, while the Express backend handles custom application emails.

---

## Media Storage

Bookwell uses Cloudinary for book cover images and media storage.

Cloudinary handles uploaded media, while the backend manages the upload process and the application stores the relevant media references.

Private Cloudinary credentials remain on the backend.

---

## Project Structure

The repository contains two separate application directories:

```text
Bookwell/
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── .env
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── database/
│   │   │   ├── migrations/
│   │   │   └── seed.sql
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── .env
│   └── package.json
│
└── README.md
```

The structure above shows the main application organization rather than every individual source file.

---

## Getting Started

Follow these steps to run Bookwell locally.

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- PostgreSQL
- Git

You will also need accounts and configuration for the external services you intend to use, including Supabase, Cloudinary, Brevo, and Safepay.

### 1. Clone the Repository

```bash
git clone https://github.com/mehmoodulhaqq/Bookwell.git
```

Navigate into the project:

```bash
cd Bookwell
```

### 2. Backend Installation

Open a terminal and navigate to the backend directory:

```bash
cd backend
```

Install the dependencies:

```bash
npm install
```

Create a `.env` file in the backend directory.

Add the required backend environment variables.

### 3. Database Configuration

Create a PostgreSQL database for Bookwell.

Configure the database connection using `DATABASE_URL` in the backend `.env` file.

Run the database migrations in the correct order:

```text
001_initial_schema.sql
002_supabase_auth.sql
```

The initial migration creates the main application database schema.

The second migration integrates the existing user structure with Supabase Auth.

Use `seed.sql` when initial or sample database records are needed.

### 4. Start the Backend

From the backend directory, use the development script defined in `backend/package.json`.

For example:

```bash
npm run dev
```

### 5. Frontend Installation

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install the dependencies:

```bash
npm install
```

Create a `.env` file in the frontend directory.

Configure the required Supabase environment variables.

### 6. Start the Frontend

Run the Vite development server:

```bash
npm run dev
```

Vite will provide a local development URL in the terminal.

Open that URL in your browser to access Bookwell.

---

## Environment Variables

Bookwell uses environment variables to configure its database, authentication, media storage, email delivery, and payment integrations.

Never commit actual credentials or private API keys to GitHub.

### Backend Environment Variables

Create `backend/.env`:

```env
NODE_ENV=development
PORT=5000

FRONTEND_URL=http://localhost:5173,https://bookwell-haven.vercel.app
TRUST_PROXY=false

DATABASE_URL=postgresql://postgres:your_password@localhost:5432/bookwell
DB_POOL_MAX=10

SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_PUBLISHABLE_KEY=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
EMAIL_FROM=Bookwell <no-reply@example.com>

PAYMENT_PROVIDER=safepay
PAYMENT_ENV=sandbox
PAYMENT_API_KEY=
PAYMENT_API_SECRET=
PAYMENT_WEBHOOK_SECRET=

ADMIN_NOTIFICATION_EMAIL=
```

Use the actual values from your service configurations.

Only configure variables that are required by the backend implementation and enabled integrations. For Supabase, use the appropriate project key expected by the application rather than unnecessarily configuring multiple alternatives.

### Frontend Environment Variables

Create `frontend/.env`:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

If the frontend is configured to use the Supabase publishable key instead, use the variable name expected by the frontend code.

**Security Notes:**

- Never expose private API secrets in frontend environment variables.
- Never commit `.env` files.
- Keep database credentials on the backend.
- Keep Cloudinary API secrets on the backend.
- Keep Safepay private credentials and webhook secrets on the backend.
- Use production credentials and verified sender addresses when deploying.

---

## Deployment

The frontend is deployed through Vercel.

**Production Website:**

https://bookwell-haven.vercel.app

The frontend requires the appropriate production environment variables to connect to the configured services.

The backend and database must also be accessible to the deployed frontend through the configured API and service endpoints.

---

## Security Considerations

Bookwell uses several security practices:

- Supabase Auth for customer authentication.
- Backend verification of access tokens.
- Protected API routes and authorization middleware.
- Zod validation for incoming data.
- Helmet for HTTP security headers.
- Express Rate Limit for limiting repeated API requests.
- Backend-controlled database operations.
- Server-side handling of private credentials.
- Payment verification through backend webhook processing.

Sensitive credentials must never be included in frontend source code or committed to the repository.

---

## Project Information

| Detail | Information |
|---|---|
| Project | Bookwell |
| Project Number | Project 4 |
| Course Milestone | After Module 21 |
| Type | Full-Stack Web Application |
| Category | Online Bookstore |
| Currency | PKR |
| Frontend | React |
| Backend | Node.js and Express |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Deployment | Vercel |
| Status | Completed — Current Course Milestone |
| Repository | GitHub |

---

## Future Improvements

Potential improvements for future development include:

- Advanced product recommendation functionality.
- Enhanced analytics and sales reporting.
- More comprehensive inventory reporting.
- Additional payment and delivery integrations.
- Improved order management workflows.
- Additional customer account features.
- Further performance and accessibility improvements.

---

## License

This project was developed for educational and portfolio purposes.