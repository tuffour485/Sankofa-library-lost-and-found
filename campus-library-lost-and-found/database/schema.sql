-- ============================================================================
-- Campus Library Lost & Found System - Relational Database Schema
-- Tables: Users, Lost_Items, Found_Items, Recovery_Requests
-- Statuses: Pending, Approved, Rejected, Matched, Recovered
-- Roles: STUDENT, ADMINISTRATOR
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS Users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name     TEXT    NOT NULL,
    student_id    TEXT    UNIQUE,
    email         TEXT    NOT NULL UNIQUE,
    phone         TEXT    NOT NULL,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'STUDENT' CHECK (role IN ('STUDENT', 'ADMINISTRATOR')),
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- 2. Lost_Items Table
CREATE TABLE IF NOT EXISTS Lost_Items (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id          INTEGER NOT NULL,
    student_name     TEXT    NOT NULL,
    student_id       TEXT    NOT NULL,
    item_name        TEXT    NOT NULL,
    category         TEXT    NOT NULL,
    description      TEXT    NOT NULL,
    date_lost        TEXT    NOT NULL,
    library_location TEXT    NOT NULL,
    contact_info     TEXT    NOT NULL,
    image_path       TEXT,
    status           TEXT    NOT NULL DEFAULT 'Pending'
                     CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Matched', 'Recovered')),
    admin_comment    TEXT    DEFAULT '',
    reviewed_by      INTEGER,
    created_at       TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id)     REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES Users(id) ON DELETE SET NULL
);

-- 3. Found_Items Table
CREATE TABLE IF NOT EXISTS Found_Items (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    reported_by      INTEGER NOT NULL,
    item_name        TEXT    NOT NULL,
    category         TEXT    NOT NULL,
    description      TEXT    NOT NULL,
    date_found       TEXT    NOT NULL,
    location_found   TEXT    NOT NULL,
    image_path       TEXT,
    status           TEXT    NOT NULL DEFAULT 'Pending'
                     CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Matched', 'Recovered')),
    admin_comment    TEXT    DEFAULT '',
    created_at       TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (reported_by) REFERENCES Users(id) ON DELETE CASCADE
);

-- 4. Recovery_Requests Table
CREATE TABLE IF NOT EXISTS Recovery_Requests (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    found_item_id     INTEGER NOT NULL,
    lost_item_id      INTEGER,
    user_id           INTEGER NOT NULL,
    proof_description TEXT    NOT NULL,
    contact_info      TEXT    NOT NULL,
    status            TEXT    NOT NULL DEFAULT 'Pending'
                      CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Matched', 'Recovered')),
    admin_comment     TEXT    DEFAULT '',
    verified_by       INTEGER,
    created_at        TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at        TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (found_item_id) REFERENCES Found_Items(id) ON DELETE CASCADE,
    FOREIGN KEY (lost_item_id)  REFERENCES Lost_Items(id)  ON DELETE SET NULL,
    FOREIGN KEY (user_id)       REFERENCES Users(id)       ON DELETE CASCADE,
    FOREIGN KEY (verified_by)   REFERENCES Users(id)       ON DELETE SET NULL
);
