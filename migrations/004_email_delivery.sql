-- Xevli Email Delivery - Database Migration
-- Run this in your Supabase SQL editor or PostgreSQL client

ALTER TABLE licenses ADD COLUMN IF NOT EXISTS email_sent BOOLEAN DEFAULT false;
ALTER TABLE licenses ADD COLUMN IF NOT EXISTS buyer_email VARCHAR(255);