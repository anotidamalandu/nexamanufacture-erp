CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. SUPPLIERS
CREATE TABLE suppliers (
    supplier_id     VARCHAR(16) PRIMARY KEY,
    name            VARCHAR(120) NOT NULL,
    category        VARCHAR(80) NOT NULL,
    contact_name    VARCHAR(80) NOT NULL,
    email           VARCHAR(120) UNIQUE NOT NULL,
    lead_time_days  INT NOT NULL CHECK (lead_time_days > 0),
    on_time_rate    NUMERIC(5,2) NOT NULL DEFAULT 95.00,
    defect_rate     NUMERIC(5,2) NOT NULL DEFAULT 0.50,
    rating          NUMERIC(3,2) NOT NULL DEFAULT 4.50,
    status          VARCHAR(24) NOT NULL DEFAULT 'Active'
);

-- 2. PRODUCTS
CREATE TABLE products (
    sku             VARCHAR(24) PRIMARY KEY,
    name            VARCHAR(150) NOT NULL,
    category        VARCHAR(60) NOT NULL,
    uom             VARCHAR(30) NOT NULL DEFAULT 'Units',
    unit_cost       NUMERIC(10,2) NOT NULL CHECK (unit_cost >= 0),
    stock_on_hand   INT NOT NULL DEFAULT 0 CHECK (stock_on_hand >= 0),
    reorder_point   INT NOT NULL DEFAULT 10 CHECK (reorder_point >= 0),
    reorder_qty     INT NOT NULL DEFAULT 50 CHECK (reorder_qty > 0),
    supplier_id     VARCHAR(16) NOT NULL REFERENCES suppliers(supplier_id),
    bin_location    VARCHAR(30) NOT NULL
);

-- 3. PURCHASE ORDERS
CREATE TABLE purchase_orders (
    po_id           VARCHAR(24) PRIMARY KEY,
    supplier_id     VARCHAR(16) NOT NULL REFERENCES suppliers(supplier_id),
    order_date      DATE NOT NULL DEFAULT CURRENT_DATE,
    expected_date   DATE NOT NULL,
    status          VARCHAR(24) NOT NULL DEFAULT 'Issued',
    created_by      VARCHAR(60) NOT NULL
);

-- 4. PO LINE ITEMS
CREATE TABLE po_line_items (
    id              SERIAL PRIMARY KEY,
    po_id           VARCHAR(24) NOT NULL REFERENCES purchase_orders(po_id) ON DELETE CASCADE,
    sku             VARCHAR(24) NOT NULL REFERENCES products(sku),
    qty_ordered     INT NOT NULL CHECK (qty_ordered > 0),
    qty_received    INT NOT NULL DEFAULT 0 CHECK (qty_received >= 0),
    unit_price      NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0)
);

-- 5. IMMUTABLE INVENTORY MOVEMENTS LEDGER
CREATE TABLE inventory_movements (
    mov_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    sku             VARCHAR(24) NOT NULL REFERENCES products(sku),
    movement_type   VARCHAR(24) NOT NULL CHECK (movement_type IN ('GRN_RECEIPT', 'PROD_ISSUE', 'CYCLE_ADJUST')),
    qty_delta       INT NOT NULL,
    reference_doc   VARCHAR(60) NOT NULL,
    performed_by    VARCHAR(60) NOT NULL,
    notes           TEXT
);

-- POWER BI REPORTING VIEW
CREATE OR REPLACE VIEW vw_powerbi_procurement_summary AS
SELECT
    s.supplier_id,
    s.name AS supplier_name,
    s.on_time_rate,
    s.defect_rate,
    COUNT(DISTINCT po.po_id) AS total_orders,
    COALESCE(SUM(li.qty_ordered * li.unit_price), 0) AS committed_spend_usd
FROM suppliers s
LEFT JOIN purchase_orders po ON s.supplier_id = po.supplier_id
LEFT JOIN po_line_items li ON po.po_id = li.po_id
GROUP BY s.supplier_id, s.name, s.on_time_rate, s.defect_rate;

-- SEED DATA
INSERT INTO suppliers VALUES
('SUP-101', 'RheinMetall Alloy GmbH', 'Raw Metals & Extrusions', 'Klaus Weber', 'k.weber@rheinmetall-alloy.de', 5, 96.4, 0.8, 4.8, 'Preferred'),
('SUP-102', 'PrecisionFasteners Corp', 'CNC Hardware & Fasteners', 'Elena Rostova', 'erostova@precisionfast.com', 3, 91.2, 1.4, 4.4, 'Active'),
('SUP-103', 'Nordic Polymer & Resins', 'Industrial Polymers', 'Soren Lindqvist', 'orders@nordicpoly.se', 7, 84.5, 3.1, 3.7, 'Under Review'),
('SUP-104', 'VoltDrive MicroSystems', 'PCBs & Servo Actuators', 'Marcus Vance', 'mvance@voltdrive.io', 10, 98.0, 0.3, 4.9, 'Preferred');

INSERT INTO products VALUES
('RM-AL-6061', '6061-T6 Aluminum Billet (100mm)', 'Raw Material', 'Units', 42.50, 85, 100, 150, 'SUP-101', 'WH-A1-04'),
('HW-M8-SS316', 'M8 Hex Socket Cap Screw (SS316)', 'Fasteners', 'Boxes (100ct)', 18.00, 42, 50, 100, 'SUP-102', 'WH-B2-11'),
('PL-ABS-BLK', 'High-Impact ABS Pellet Resin (25kg)', 'Polymers', 'Bags', 68.00, 190, 80, 120, 'SUP-103', 'WH-C1-02'),
('EL-SRV-400W', '400W Brushless Servo Motor Assembly', 'Sub-Assembly', 'Units', 185.00, 18, 25, 40, 'SUP-104', 'WH-D4-01');