-- Xevli Paddle Billing - Database Migration
-- Run this in your Supabase SQL editor or PostgreSQL client

ALTER TABLE licenses ADD COLUMN IF NOT EXISTS paddle_transaction_id VARCHAR(255) UNIQUE;
CREATE INDEX IF NOT EXISTS idx_licenses_paddle_transaction ON licenses(paddle_transaction_id);