-- OilPro Inventory Database Schema for Supabase

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Locations Table
CREATE TABLE locations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    phone VARCHAR(20) NOT NULL,
    manager VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Users Table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'worker')),
    location_id INTEGER REFERENCES locations(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Products Table
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(100) UNIQUE NOT NULL,
    category VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    reorder_level INTEGER NOT NULL DEFAULT 5,
    image TEXT,
    location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    added_by VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sales Table
CREATE TABLE sales (
    id SERIAL PRIMARY KEY,
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    product_name VARCHAR(255) NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    stock_before INTEGER NOT NULL,
    stock_after INTEGER NOT NULL,
    location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    location_name VARCHAR(255) NOT NULL,
    sold_by VARCHAR(255) NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Activity Logs Table
CREATE TABLE activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    user_name VARCHAR(255) NOT NULL,
    location_id INTEGER REFERENCES locations(id) ON DELETE SET NULL,
    location_name VARCHAR(255),
    action VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for better performance
CREATE INDEX idx_products_location ON products(location_id);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_sales_product ON sales(product_id);
CREATE INDEX idx_sales_location ON sales(location_id);
CREATE INDEX idx_sales_date ON sales(created_at);
CREATE INDEX idx_activity_logs_user ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_date ON activity_logs(created_at);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_location ON users(location_id);

-- Insert default locations (Ekiti locations)
INSERT INTO locations (name, address, phone, manager) VALUES
('Otun Ekiti Store', 'Otun Ekiti, Ekiti State', '+234 803 456 7890', 'John Adebayo'),
('Ikere Ekiti Branch', 'Ikere Ekiti, Ekiti State', '+234 805 123 4567', 'Sarah Ibrahim'),
('Ado Ekiti Outlet', 'Ado Ekiti, Ekiti State', '+234 807 890 1234', 'Michael Okonkwo'),
('Oye Ekiti Office', 'Oye Ekiti, Ekiti State', '+234 809 345 6789', 'Fatima Usman');

-- Enable Row Level Security (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Locations: Everyone can read
CREATE POLICY "Allow read access to all locations" ON locations
    FOR SELECT USING (true);

-- Products: Workers can only see their location, Admins see all
CREATE POLICY "Workers see own location products" ON products
    FOR SELECT USING (
        auth.jwt() ->> 'role' = 'admin' OR 
        location_id = (auth.jwt() ->> 'location_id')::integer
    );

CREATE POLICY "Workers can insert products at their location" ON products
    FOR INSERT WITH CHECK (
        location_id = (auth.jwt() ->> 'location_id')::integer
    );

CREATE POLICY "Admins can do everything with products" ON products
    FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- Sales: Similar to products
CREATE POLICY "Workers see own location sales" ON sales
    FOR SELECT USING (
        auth.jwt() ->> 'role' = 'admin' OR 
        location_id = (auth.jwt() ->> 'location_id')::integer
    );

CREATE POLICY "Workers can create sales at their location" ON sales
    FOR INSERT WITH CHECK (
        location_id = (auth.jwt() ->> 'location_id')::integer
    );

CREATE POLICY "Admins can do everything with sales" ON sales
    FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- Activity Logs: Users see their own, Admins see all
CREATE POLICY "Users see own activity logs" ON activity_logs
    FOR SELECT USING (
        auth.jwt() ->> 'role' = 'admin' OR 
        user_id = (auth.jwt() ->> 'user_id')::integer
    );

CREATE POLICY "Everyone can insert activity logs" ON activity_logs
    FOR INSERT WITH CHECK (true);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
