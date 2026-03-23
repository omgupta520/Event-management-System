# Mini Event Management System

A RESTful API built with **Node.js (Express)** and **MySQL** that lets users browse events, book tickets, and check in at events.

---

## Table of Contents
- [Features](#features)
- [Project Structure](#project-structure)
- [Setup – Local](#setup--local)
- [Setup – Docker (one-click)](#setup--docker-one-click)
- [API Reference](#api-reference)
- [Race Condition Handling](#race-condition-handling)

---

## Features

- List upcoming events
- Create events
- Book tickets (with race-condition-safe transaction)
- Unique booking code (UUID v4) per booking
- Event check-in via booking code
- Full Swagger/OpenAPI documentation at `/api-docs`
- Docker + docker-compose for one-click deployment

---

## Project Structure

```
event-management/
├── src/
│   ├── app.js                      # Express entry point
│   ├── config/
│   │   └── db.js                   # MySQL connection pool
│   ├── controllers/
│   │   ├── eventController.js
│   │   ├── bookingController.js
│   │   └── attendanceController.js
│   ├── routes/
│   │   ├── events.js
│   │   ├── bookings.js
│   │   └── users.js
│   └── middleware/
│       ├── validate.js             # Joi input validation
│       └── errorHandler.js        # Centralised error handling
├── sql/
│   └── schema.sql                  # DB schema + seed data
├── docs/
│   └── swagger.yaml                # OpenAPI 3.0 spec
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── package.json
```

---

## Setup – Local

### Prerequisites
- Node.js 18+
- MySQL 8.0+

### Steps

```bash
# 1. Clone / enter the project
cd event-management

# 2. Install dependencies
npm install

# 3. Create your .env file
cp .env.example .env
# Edit .env with your MySQL credentials

# 4. Set up the database
mysql -u root -p < sql/schema.sql

# 5. Start the server
npm run dev        # development (nodemon)
# or
npm start          # production
```

Server runs at **http://localhost:3000**  
Swagger UI at **http://localhost:3000/api-docs**

---

## Setup – Docker (one-click)

```bash
docker-compose up --build
```

This starts MySQL and the API together. The schema is automatically loaded on first run.

- API: http://localhost:3000
- Swagger UI: http://localhost:3000/api-docs

---

## API Reference

| Method | Endpoint                  | Description                             |
|--------|---------------------------|-----------------------------------------|
| GET    | /events                   | List all upcoming events                |
| POST   | /events                   | Create a new event                      |
| POST   | /bookings                 | Book a ticket (returns booking_code)    |
| GET    | /users/:id/bookings       | Get all bookings for a user             |
| POST   | /events/:id/attendance    | Check in using booking_code             |
| GET    | /health                   | Health check                            |

Full request/response documentation: **http://localhost:3000/api-docs**

---

## Race Condition Handling

The `POST /bookings` endpoint uses a **MySQL transaction with `SELECT ... FOR UPDATE`**:

1. A connection is obtained from the pool.
2. A transaction begins.
3. The event row is locked with `SELECT ... FOR UPDATE` — no other transaction can modify it until this one commits or rolls back.
4. `remaining_tickets` is checked; if 0, the transaction rolls back and a 409 is returned.
5. The booking is inserted and `remaining_tickets` is decremented atomically.
6. The transaction commits and the connection is released.

This prevents two simultaneous requests from both seeing `remaining_tickets = 1` and both successfully booking the last ticket.
