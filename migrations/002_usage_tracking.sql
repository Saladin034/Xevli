-- Xevli Usage Tracking - Database Migration
-- Run this in your Supabase SQL editor or PostgreSQL client

CREATE TABLE IF NOT EXISTS usage_tracking (
  id SERIAL PRIMARY KEY,
  fingerprint VARCHAR(255) NOT NULL,
  operation_type VARCHAR(50) NOT NULL,
  operation_count INTEGER DEFAULT 1,
  window_start TIMESTAMP NOT NULL,
  window_end TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_usage_fingerprint ON usage_tracking(fingerprint);
CREATE INDEX IF NOT EXISTS idx_usage_window ON usage_tracking(window_end);

-- Composite index for efficient lookups
CREATE INDEX IF NOT EXISTS idx_usage_fingerprint_window ON usage_tracking(fingerprint, window_end);