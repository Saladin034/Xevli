-- Xevli License System - Database Migration
-- Run this in your Supabase SQL editor or PostgreSQL client

CREATE TABLE IF NOT EXISTS licenses (
  id SERIAL PRIMARY KEY,
  key VARCHAR(255) UNIQUE NOT NULL,
  active BOOLEAN DEFAULT true,
  device_limit INTEGER DEFAULT 3,
  created_at TIMESTAMP DEFAULT NOW(),
  revoked_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS activations (
  id SERIAL PRIMARY KEY,
  license_key VARCHAR(255) NOT NULL REFERENCES licenses(key) ON DELETE CASCADE,
  device_id VARCHAR(255) NOT NULL,
  activated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(license_key, device_id)
);

CREATE INDEX IF NOT EXISTS idx_activations_license_key ON activations(license_key);
CREATE INDEX IF NOT EXISTS idx_activations_device_id ON activations(device_id);

-- Seed a demo license (remove in production)
INSERT INTO licenses (key, active, device_limit) VALUES ('XEVLI-PRO-DEMO-1234', true, 3)
ON CONFLICT (key) DO NOTHING;