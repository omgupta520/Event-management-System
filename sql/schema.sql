-- ============================================================
-- Mini Event Management System - Database Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS event_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE event_management;

-- ------------------------------------------------------------
-- Table: users
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id          INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100)    NOT NULL,
  email       VARCHAR(255)    NOT NULL,
  created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- Table: events
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS events (
  id                  INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  title               VARCHAR(255)    NOT NULL,
  description         TEXT,
  date                DATETIME        NOT NULL,
  total_capacity      INT UNSIGNED    NOT NULL,
  remaining_tickets   INT UNSIGNED    NOT NULL,
  created_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  -- Ensure remaining tickets never exceed total capacity
  CONSTRAINT chk_remaining CHECK (remaining_tickets <= total_capacity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- Table: bookings
-- Unique code generated per booking (UUID) used for attendance
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bookings (
  id            INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  user_id       INT UNSIGNED    NOT NULL,
  event_id      INT UNSIGNED    NOT NULL,
  booking_date  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  booking_code  VARCHAR(36)     NOT NULL,       -- UUID v4

  PRIMARY KEY (id),
  UNIQUE KEY uq_booking_code (booking_code),
  -- One user can only book the same event once
  UNIQUE KEY uq_user_event (user_id, event_id),
  CONSTRAINT fk_bookings_user
    FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
  CONSTRAINT fk_bookings_event
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- Table: event_attendance
-- Records when a booked user checks in using their booking code
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS event_attendance (
  id            INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  booking_id    INT UNSIGNED    NOT NULL,
  user_id       INT UNSIGNED    NOT NULL,
  event_id      INT UNSIGNED    NOT NULL,
  entry_time    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  -- A booking can only be checked-in once
  UNIQUE KEY uq_attendance_booking (booking_id),
  CONSTRAINT fk_attendance_booking
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_attendance_user
    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  CONSTRAINT fk_attendance_event
    FOREIGN KEY (event_id)   REFERENCES events(id)   ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- Seed data for testing
-- ------------------------------------------------------------
INSERT INTO users (name, email) VALUES
  ('Alice Johnson', 'alice@example.com'),
  ('Bob Smith',     'bob@example.com'),
  ('Carol White',   'carol@example.com');

INSERT INTO events (title, description, date, total_capacity, remaining_tickets) VALUES
  ('Tech Conference 2025', 'Annual technology conference covering AI, Cloud, and DevOps.', '2025-09-15 09:00:00', 500, 500),
  ('Music Festival',       'An outdoor music festival with live bands.',                   '2025-08-20 18:00:00', 1000, 1000),
  ('Node.js Workshop',     'Hands-on Node.js and Express workshop for beginners.',          '2025-07-10 10:00:00', 30,  30);
