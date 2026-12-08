import { useState } from 'react';
import { FileText, Layers, GitBranch, CheckSquare, Database, ClipboardCheck } from 'lucide-react';

export default function BaSuite() {
  const [baTab, setBaTab] = useState('brd');

  const navItems = [
    { id: 'brd', label: '1. Business Requirements (BRD)', icon: FileText },
    { id: 'frd', label: '2. Functional Requirements', icon: Layers },
    { id: 'bpmn', label: '3. Process Flow Diagrams', icon: GitBranch },
    { id: 'stories', label: '4. User Stories & Criteria', icon: CheckSquare },
    { id: 'erd', label: '5. PostgreSQL ERD & FastAPI', icon: Database },
    { id: 'qa', label: '6. Test Cases & UAT Report', icon: ClipboardCheck }
  ];

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
      <aside className="lg:col-span-3 space-y-1.5">
        <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          BA &amp; Architecture Artifacts
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = baTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setBaTab(item.id)}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-left transition-all ${
                active
                  ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-400' : ''}`} />
              <span>{item.label}</span>
            </button>
          );
        })}

        <div className="mt-6 p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="text-xs font-semibold text-white">Target Enterprise Stack</div>
          <ul className="text-[11px] text-slate-400 space-y-1">
            <li>• <strong>Database:</strong> PostgreSQL 16</li>
            <li>• <strong>Backend:</strong> Python / FastAPI</li>
            <li>• <strong>Frontend:</strong> React + Tailwind CSS</li>
            <li>• <strong>Reporting:</strong> Power BI DirectQuery</li>
            <li>• <strong>PM &amp; Docs:</strong> Jira + Draw.io / MD</li>
          </ul>
        </div>
      </aside>

      <main className="lg:col-span-9 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 text-xs">
        {baTab === 'brd' && (
          <div className="space-y-4">
            <div className="border-b border-slate-800 pb-3 flex justify-between items-center">
              <div>
                <span className="font-mono text-cyan-400">DOC-ID: BRD-ERP-2026-01</span>
                <h2 className="text-xl font-bold text-white mt-0.5">Business Requirements Document (BRD)</h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold">Approved</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                <h3 className="font-bold uppercase text-indigo-400 mb-2">1.1 Problem Statement</h3>
                <p className="text-slate-300 leading-relaxed">
                  Manual spreadsheet tracking and email-based Purchase Orders caused <strong>14% unplanned production stoppages</strong>, duplicate vendor orders, and zero audit trail for stock adjustments.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                <h3 className="font-bold uppercase text-emerald-400 mb-2">1.2 Measurable Objectives (KPIs)</h3>
                <ul className="text-slate-300 space-y-1.5">
                  <li>• Reduce raw material stockouts by <strong>85%</strong> within 90 days.</li>
                  <li>• Cut PO creation cycle time from <strong>48 hrs to under 2 hrs</strong>.</li>
                  <li>• Maintain <strong>99.5% digital-to-physical bin accuracy</strong>.</li>
                  <li>• Automate supplier On-Time &amp; QA Defect SLA scorecards.</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {baTab === 'frd' && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white border-b border-slate-800 pb-3">Functional Requirements Specification (FR-01 to FR-08)</h2>
            <div className="space-y-2.5 text-slate-300">
              {[
                ['FR-01 Supplier Master', 'Maintain vendor profiles, lead times, contact info, and Preferred/Active/Review status.'],
                ['FR-02 SKU & Thresholds', 'Enforce unique SKUs, warehouse bin locations, unit costs, and safety reorder thresholds.'],
                ['FR-03 Automated Alerts', 'Trigger real-time Low-Stock Alerts whenever Stock_On_Hand <= Reorder_Point.'],
                ['FR-04 Purchase Orders', 'Create POs linked to approved vendors with auto-calculated expected delivery dates.'],
                ['FR-05 Goods Receiving', 'Support full or partial GRN deliveries splitting QA Passed vs. QA Rejected quantities.'],
                ['FR-06 Atomic Stock Sync', 'Increment Stock_On_Hand only by QA Passed units and update vendor defect metrics.'],
                ['FR-07 Immutable Ledger', 'Log every GRN, Production Issue, and Cycle Count with timestamp, user, and reference ID.'],
                ['FR-08 Negative-Stock Guard', 'Block any production material issue that would drop Stock_On_Hand below zero.']
              ].map(([code, desc]) => (
                <div key={code} className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <strong className="text-cyan-400">{code}:</strong> {desc}
                </div>
              ))}
            </div>
          </div>
        )}

        {baTab === 'bpmn' && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white border-b border-slate-800 pb-3">Process Flow Diagrams (Draw.io / BPMN 2.0)</h2>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/40"><strong className="text-amber-400">1. Reorder Trigger</strong><p className="text-slate-400 mt-1">Stock drops at or below Reorder Point.</p></div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-indigo-500/40"><strong className="text-indigo-300">2. PO Issued</strong><p className="text-slate-400 mt-1">Buyer issues PO to Approved Vendor.</p></div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-500/40"><strong className="text-cyan-300">3. Dock QA Gate</strong><p className="text-slate-400 mt-1">Inspector splits Passed vs. Rejected.</p></div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/40"><strong className="text-emerald-300">4. GRN Posted</strong><p className="text-slate-400 mt-1">Stock increments; PO status updates.</p></div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-700"><strong className="text-white">5. Ledger &amp; BI</strong><p className="text-slate-400 mt-1">Audit row written; Power BI updates.</p></div>
            </div>
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-300">
              <strong className="text-rose-400">Partial Delivery &amp; QA Exception Gate:</strong> If <code>Qty_Received &lt; Qty_Ordered</code>, the PO moves to <strong>Partially Received</strong> and keeps the open balance eligible for future dock receipts.
            </div>
          </div>
        )}

        {baTab === 'stories' && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white border-b border-slate-800 pb-3">Jira User Stories &amp; Gherkin Acceptance Criteria</h2>
            {[
              {
                id: 'ERP-101 (5 Pts)',
                title: 'As a procurement officer, I want to create purchase orders when stock reaches its reorder threshold so that the business can avoid stock shortages.',
                ac: 'GIVEN Stock_On_Hand <= Reorder_Point, WHEN I click Generate PO on the alert, THEN the PO modal pre-fills the preferred supplier and default reorder quantity and issues a tracked PO.'
              },
              {
                id: 'ERP-102 (8 Pts)',
                title: 'As a warehouse clerk, I want to record Goods Received Notes with QA Passed and Rejected counts so only defect-free materials enter usable inventory.',
                ac: 'WHEN I post a GRN with 20 Passed and 2 Rejected units, THEN Stock_On_Hand increases by +20, vendor defect rate updates, and an immutable GRN_RECEIPT entry is logged.'
              },
              {
                id: 'ERP-103 (3 Pts)',
                title: 'As a production supervisor, I want negative-stock validation when issuing materials to work orders so digital stock never goes below zero.',
                ac: 'WHEN an issue quantity exceeds Stock_On_Hand, THEN the transaction is blocked with an error alert and zero inventory change.'
              }
            ].map((s) => (
              <div key={s.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="font-bold text-indigo-400">{s.id}</div>
                <p className="text-white font-medium">{s.title}</p>
                <p className="font-mono text-emerald-400 bg-slate-900 p-2.5 rounded-lg">{s.ac}</p>
              </div>
            ))}
          </div>
        )}

        {baTab === 'erd' && (
          <div className="space-y-4 font-mono">
            <h2 className="text-xl font-bold text-white font-sans border-b border-slate-800 pb-3">PostgreSQL 16 Entity Relationship Diagram &amp; FastAPI</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-slate-300">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-indigo-500/40"><strong className="text-indigo-400">suppliers</strong>: supplier_id (PK), name, lead_time_days, on_time_rate, defect_rate</div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/40"><strong className="text-emerald-400">products</strong>: sku (PK), supplier_id (FK), stock_on_hand, reorder_point, unit_cost</div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-500/40"><strong className="text-cyan-400">purchase_orders</strong>: po_id (PK), supplier_id (FK), status, order_date, expected_date</div>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/40"><strong className="text-amber-400">inventory_movements</strong>: mov_id (PK), sku (FK), movement_type, qty_delta, reference_doc</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 space-y-1">
              <div className="font-sans font-bold text-white mb-1">FastAPI REST Endpoints</div>
              <div>GET /api/v1/alerts/low-stock • POST /api/v1/purchase-orders • POST /api/v1/grn/receive • GET /api/v1/analytics/powerbi-feed</div>
            </div>
          </div>
        )}

        {baTab === 'qa' && (
          <div className="space-y-4">
            <div className="border-b border-slate-800 pb-3 flex justify-between items-center">
              <h2 className="text-xl font-bold text-white">System Test Cases &amp; UAT Sign-Off Report</h2>
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold">UAT Passed (6/6)</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-slate-300">
              <div><strong className="text-emerald-400">[PASS] TC-01:</strong> Low-stock alert triggers immediately when SKU drops to or below reorder point.</div>
              <div><strong className="text-emerald-400">[PASS] TC-02:</strong> 1-click PO generation pre-fills vendor and default reorder quantity.</div>
              <div><strong className="text-emerald-400">[PASS] TC-03:</strong> Partial GRN delivery updates PO status to Partially Received and increments stock.</div>
              <div><strong className="text-emerald-400">[PASS] TC-04:</strong> QA Rejected units do not inflate stock and correctly adjust supplier defect rate.</div>
              <div><strong className="text-emerald-400">[PASS] TC-05:</strong> Negative-stock guard blocks production issues exceeding Stock_On_Hand.</div>
              <div><strong className="text-emerald-400">[PASS] TC-06:</strong> Immutable Inventory Movements Ledger records all transactions chronologically.</div>
              <div className="pt-3 border-t border-slate-800 text-emerald-400 font-bold">UAT Sign-Off: APPROVED FOR PRODUCTION • Lead BA: A. Malandu</div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}