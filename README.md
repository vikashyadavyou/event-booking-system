# Gather — Event Booking System

**Gather** is a full-stack event discovery and ticket booking web application designed to help users find local experiences, reserve seats, and manage their upcoming plans in one place.

---

## Key Features

* **Event Discovery & Search:** Browse upcoming events with real-time seat availability and pricing, and narrow down results using keyword search, location, and filters.
* **User Authentication:** Full account lifecycle including sign-up, sign-in, account management, and sign-out.
* **Ticket Booking:** Book tickets for available events with automatic seat count tracking and pricing calculation.
* **Booking Management:** View all confirmed reservations in a dedicated **My Bookings** dashboard.
* **Booking Details & Cancellation:** Inspect individual booking confirmations with unique UUID booking references, event schedules, and one-click booking cancellation.

---

## Screenshots

> **Note:** Create a `screenshots/` folder in your repository root and place your three screenshots inside it using the filenames below (or update the paths to match your repository).

### 1. Discover Events

Browse upcoming events, search by keyword or location, and check live seat availability. ![Discover Events](./screenshots/discover-events.jpeg)

### 2. My Bookings

Track all confirmed upcoming events and ticket counts from a single dashboard. ![My Bookings](./screenshots/my-bookings.jpeg)

### 3. Booking Details & Cancellation

View full confirmation details, unique booking reference IDs, and cancel bookings when plans change. ![Booking Details](./screenshots/booking-details.jpeg)

---

## Local Setup & Installation

### Prerequisites

Make sure you have the following installed on your machine:

* **Git**
* **Node.js** (v18+ recommended) and **npm** / **pnpm**
* **Database** (e.g., PostgreSQL / MongoDB / SQLite — *update to match your stack*)
* *(If using Python/Django/FastAPI for the backend)* **Python 3.10+**

### 1. Clone the Repository

```bash
git clone https://github.com/vikashyadavyou/event-booking-system.git
cd event-booking-system
```

### 2. Backend Setup

Navigate to the backend directory, install dependencies, configure environment variables, and start the server.

```bash
cd backend
```

**Install dependencies:**

```bash
# For Node.js / Express:
npm install

# OR for Python / Django / FastAPI:
# python -m venv venv
# source venv/bin/activate  # On Windows: venv\Scripts\activate
# pip install -r requirements.txt
```

**Configure Environment Variables:** Create a `.env` file in the `backend/` directory and add your configuration:

```env
PORT=8000
DATABASE_URL=your_database_connection_string
JWT_SECRET=your_jwt_secret_key
CORS_ORIGIN=http://localhost:3000
```

**Run Database Migrations & Start the Server:**

```bash
# For Node.js (e.g., Prisma / Express):
# npx prisma migrate dev
npm run dev

# OR for Django:
# python manage.py migrate
# python manage.py runserver
```

The backend API should now be running (e.g., at `http://localhost:8000`).

### 3. Frontend Setup

Open a new terminal window, navigate to the frontend directory, install dependencies, and start the development server.

```bash
cd frontend
npm install
```

**Configure Environment Variables:** Create a `.env.local` (or `.env`) file in the `frontend/` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
# OR for Vite/React:
# VITE_API_URL=http://localhost:8000/api
```

**Start the Frontend:**

```bash
npm run dev
```

Open `http://localhost:3000` (or the port shown in your terminal) in your browser to use **Gather**.

---

## My AI Usage

AI tools were used strategically during the development of this project to accelerate boilerplate generation and UI prototyping while maintaining full manual control over architecture, integration, and testing.

### Frontend — v0 by Vercel

* **How it was used:** Used **v0 by Vercel** to generate initial UI layouts, component structures, and styling for the **Gather** interface—including the Discover Events search bar, event cards, My Bookings list, and the Booking Details confirmation view.
* **Manual refinement:** Connected the generated components to live backend APIs, implemented client-side state management and authentication flows, handled loading/error states, and refined responsiveness and copy.

### Backend — OpenAI Codex

* **How it was used:** Used **Codex** to assist with scaffolding REST API endpoints, database models/schemas (events, users, bookings), validation logic, and boilerplate for booking/cancellation workflows.
* **Manual refinement:** Reviewed all generated code for security and edge cases (such as preventing overbooking when seat counts reach zero and ensuring users can only view or cancel their own bookings), configured environment variables, and verified all endpoints end-to-end with the frontend.

### Reflection

Using **v0** and **Codex** significantly reduced time spent on repetitive setup and visual styling, allowing more focus on end-to-end integration, data consistency, and overall user experience. Every AI-generated snippet was manually reviewed, tested, and adapted to fit the project's requirements.