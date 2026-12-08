CREATE TABLE IF NOT EXISTS reservation_inquiries (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  contact_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  visit_date TEXT NOT NULL,
  visit_time TEXT NOT NULL,
  guests INTEGER NOT NULL CHECK (guests BETWEEN 2 AND 999),
  course TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT ''
);
