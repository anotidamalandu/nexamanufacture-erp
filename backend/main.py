from datetime import date, timedelta
import random
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session
from database import get_db

app = FastAPI(title="NexaManufacture ERP API", version="2.4.0")

# Allow Vite React frontend on localhost:5173
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- PYDANTIC SCHEMAS ---
class POLineCreate(BaseModel):
    sku: str
    qty_ordered: int = Field(gt=0)
    unit_price: float = Field(ge=0)


class POCreate(BaseModel):
    supplier_id: str
    created_by: str = "A. Malandu"
    items: List[POLineCreate]


class GRNReceiveRequest(BaseModel):
    po_id: str
    line_id: int
    accepted_qty: int = Field(ge=0)
    rejected_qty: int = Field(ge=0)
    performed_by: str = "A. Malandu (Receiving)"


class StockAdjustRequest(BaseModel):
    sku: str
    movement_type: str  # 'PROD_ISSUE' or 'CYCLE_ADJUST'
    qty_delta: int
    reference_doc: str
    performed_by: str = "A. Malandu"
    notes: Optional[str] = None


# --- ENDPOINTS ---
@app.get("/api/v1/health")
def health_check():
    return {"status": "online", "service": "NexaManufacture ERP"}


@app.get("/api/v1/products")
def list_products(db: Session = Depends(get_db)):
    rows = db.execute(text("SELECT * FROM products ORDER BY sku")).mappings().all()
    return [dict(r) for r in rows]


@app.get("/api/v1/alerts/low-stock")
def get_low_stock_alerts(db: Session = Depends(get_db)):
    rows = db.execute(
        text("SELECT * FROM products WHERE stock_on_hand <= reorder_point ORDER BY sku")
    ).mappings().all()
    return [dict(r) for r in rows]


@app.post("/api/v1/purchase-orders")
def create_purchase_order(payload: POCreate, db: Session = Depends(get_db)):
    supplier = db.execute(
        text("SELECT lead_time_days FROM suppliers WHERE supplier_id = :sid"),
        {"sid": payload.supplier_id},
    ).mappings().first()

    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    po_id = f"PO-2026-0{random.randint(895, 999)}"
    order_dt = date.today()
    expected_dt = order_dt + timedelta(days=supplier["lead_time_days"])

    db.execute(
        text("""
            INSERT INTO purchase_orders (po_id, supplier_id, order_date, expected_date, status, created_by)
            VALUES (:po_id, :sid, :odt, :edt, 'Issued', :cby)
        """),
        {
            "po_id": po_id,
            "sid": payload.supplier_id,
            "odt": order_dt,
            "edt": expected_dt,
            "cby": payload.created_by,
        },
    )

    for item in payload.items:
        db.execute(
            text("""
                INSERT INTO po_line_items (po_id, sku, qty_ordered, qty_received, unit_price)
                VALUES (:po_id, :sku, :qty, 0, :price)
            """),
            {
                "po_id": po_id,
                "sku": item.sku,
                "qty": item.qty_ordered,
                "price": item.unit_price,
            },
        )

    db.commit()
    return {"po_id": po_id, "status": "Issued", "expected_date": str(expected_dt)}


@app.post("/api/v1/grn/receive")
def receive_goods_grn(payload: GRNReceiveRequest, db: Session = Depends(get_db)):
    if payload.accepted_qty + payload.rejected_qty <= 0:
        raise HTTPException(status_code=400, detail="Total received quantity must exceed 0")

    line = db.execute(
        text("SELECT * FROM po_line_items WHERE id = :lid AND po_id = :pid"),
        {"lid": payload.line_id, "pid": payload.po_id},
    ).mappings().first()

    if not line:
        raise HTTPException(status_code=404, detail="PO line item not found")

    remaining = line["qty_ordered"] - line["qty_received"]
    if payload.accepted_qty + payload.rejected_qty > remaining:
        raise HTTPException(status_code=400, detail=f"Exceeds remaining open qty ({remaining})")

    # 1. Update PO line item received count
    db.execute(
        text("UPDATE po_line_items SET qty_received = qty_received + :acc WHERE id = :lid"),
        {"acc": payload.accepted_qty, "lid": payload.line_id},
    )

    # 2. Increment usable stock & append immutable ledger entry
    if payload.accepted_qty > 0:
        db.execute(
            text("UPDATE products SET stock_on_hand = stock_on_hand + :acc WHERE sku = :sku"),
            {"acc": payload.accepted_qty, "sku": line["sku"]},
        )
        grn_ref = f"GRN-{random.randint(410, 999)} ({payload.po_id})"
        db.execute(
            text("""
                INSERT INTO inventory_movements (sku, movement_type, qty_delta, reference_doc, performed_by, notes)
                VALUES (:sku, 'GRN_RECEIPT', :delta, :ref, :user, :notes)
            """),
            {
                "sku": line["sku"],
                "delta": payload.accepted_qty,
                "ref": grn_ref,
                "user": payload.performed_by,
                "notes": f"QA Passed: {payload.accepted_qty} | Rejected: {payload.rejected_qty}",
            },
        )

    # 3. Update supplier defect rate if rejects occurred
    if payload.rejected_qty > 0:
        db.execute(
            text("""
                UPDATE suppliers
                SET defect_rate = ROUND(defect_rate + 0.20, 2)
                WHERE supplier_id = (SELECT supplier_id FROM purchase_orders WHERE po_id = :pid)
            """),
            {"pid": payload.po_id},
        )

    # 4. Recalculate PO status
    open_lines = db.execute(
        text("SELECT COUNT(*) FROM po_line_items WHERE po_id = :pid AND qty_received < qty_ordered"),
        {"pid": payload.po_id},
    ).scalar()

    new_status = "Completed" if open_lines == 0 else "Partially Received"
    db.execute(
        text("UPDATE purchase_orders SET status = :st WHERE po_id = :pid"),
        {"st": new_status, "pid": payload.po_id},
    )

    db.commit()
    return {"po_id": payload.po_id, "po_status": new_status, "stock_added": payload.accepted_qty}


@app.post("/api/v1/inventory/adjust")
def adjust_inventory(payload: StockAdjustRequest, db: Session = Depends(get_db)):
    prod = db.execute(
        text("SELECT stock_on_hand FROM products WHERE sku = :sku"),
        {"sku": payload.sku},
    ).mappings().first()

    if not prod:
        raise HTTPException(status_code=404, detail="SKU not found")

    if prod["stock_on_hand"] + payload.qty_delta < 0:
        raise HTTPException(status_code=400, detail="Insufficient stock on hand (negative stock blocked)")

    db.execute(
        text("UPDATE products SET stock_on_hand = stock_on_hand + :delta WHERE sku = :sku"),
        {"delta": payload.qty_delta, "sku": payload.sku},
    )
    db.execute(
        text("""
            INSERT INTO inventory_movements (sku, movement_type, qty_delta, reference_doc, performed_by, notes)
            VALUES (:sku, :mtype, :delta, :ref, :user, :notes)
        """),
        {
            "sku": payload.sku,
            "mtype": payload.movement_type,
            "delta": payload.qty_delta,
            "ref": payload.reference_doc,
            "user": payload.performed_by,
            "notes": payload.notes or "",
        },
    )
    db.commit()
    return {"sku": payload.sku, "new_stock": prod["stock_on_hand"] + payload.qty_delta}


@app.get("/api/v1/analytics/powerbi-feed")
def powerbi_feed(db: Session = Depends(get_db)):
    rows = db.execute(text("SELECT * FROM vw_powerbi_procurement_summary")).mappings().all()
    return [dict(r) for r in rows]