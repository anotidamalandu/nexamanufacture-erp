import { useState, useMemo } from 'react';
import {
  LayoutDashboard, Package, Truck, ShoppingCart, ClipboardCheck,
  ArrowLeftRight, FileText, AlertTriangle, Plus, Search, CheckCircle2,
  XCircle, Clock, TrendingUp, BarChart3, Building2, ArrowUpRight,
  SlidersHorizontal, ShieldCheck, ChevronRight, X
} from 'lucide-react';
import {
  INITIAL_SUPPLIERS,
  INITIAL_PRODUCTS,
  INITIAL_POS,
  INITIAL_MOVEMENTS,
  MONTHLY_SPEND_DATA
} from './data';
import BaSuite from './BaSuite';

export default function App() {
  const [appMode, setAppMode] = useState('erp');
  const [erpTab, setErpTab] = useState('dashboard');

  const [suppliers, setSuppliers] = useState(INITIAL_SUPPLIERS);
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [purchaseOrders, setPurchaseOrders] = useState(INITIAL_POS);
  const [movements, setMovements] = useState(INITIAL_MOVEMENTS);
  const [toast, setToast] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showPoModal, setShowPoModal] = useState(false);
  const [poDraft, setPoDraft] = useState({ supplierId: 'SUP-101', sku: 'RM-AL-6061', qty: 150 });
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [newSupplier, setNewSupplier] = useState({ name: '', category: 'Raw Metals & Extrusions', contact: '', email: '', leadTimeDays: 5 });
  const [showProductModal, setShowProductModal] = useState(false);
  const [newProduct, setNewProduct] = useState({ sku: '', name: '', category: 'Raw Material', uom: 'Units', unitCost: 25, stockOnHand: 50, reorderPoint: 30, reorderQty: 60, supplierId: 'SUP-101', location: 'WH-A1-09' });
  const [adjustModal, setAdjustModal] = useState(null);
  const [grnModal, setGrnModal] = useState(null);

  const triggerToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const lowStockProducts = useMemo(() => products.filter((p) => p.stockOnHand <= p.reorderPoint), [products]);
  const totalInventoryValue = useMemo(() => products.reduce((sum, p) => sum + p.stockOnHand * p.unitCost, 0), [products]);
  const openPoCount = useMemo(() => purchaseOrders.filter((po) => po.status !== 'Completed').length, [purchaseOrders]);
  const openPoValue = useMemo(
    () => purchaseOrders.filter((po) => po.status !== 'Completed').reduce((sum, po) => sum + po.items.reduce((s, item) => s + (item.qtyOrdered - item.qtyReceived) * item.unitPrice, 0), 0),
    [purchaseOrders]
  );
  const avgOnTimeDelivery = useMemo(() => (suppliers.reduce((sum, s) => sum + s.onTimeRate, 0) / suppliers.length).toFixed(1), [suppliers]);

  const handleQuickReorder = (product) => {
    setPoDraft({ supplierId: product.supplierId, sku: product.sku, qty: product.reorderQty });
    setShowPoModal(true);
  };

  const handleCreatePO = (e) => {
    e.preventDefault();
    const selectedProduct = products.find((p) => p.sku === poDraft.sku);
    if (!selectedProduct || Number(poDraft.qty) <= 0) return;

    const newPoId = `PO-2026-0${Math.floor(893 + Math.random() * 100)}`;
    const today = new Date().toISOString().slice(0, 10);
    const supplier = suppliers.find((s) => s.id === poDraft.supplierId);
    const expDate = new Date(Date.now() + (supplier?.leadTimeDays || 5) * 86400000).toISOString().slice(0, 10);

    setPurchaseOrders([
      { id: newPoId, supplierId: poDraft.supplierId, orderDate: today, expectedDate: expDate, status: 'Issued', createdBy: 'A. Malandu', items: [{ sku: selectedProduct.sku, qtyOrdered: Number(poDraft.qty), qtyReceived: 0, unitPrice: selectedProduct.unitCost }] },
      ...purchaseOrders
    ]);
    setShowPoModal(false);
    setErpTab('procurement');
    triggerToast(`Purchase Order ${newPoId} issued to ${supplier?.name}`);
  };

  const handleProcessGRN = (e) => {
    e.preventDefault();
    if (!grnModal) return;
    const { po, lineIndex, acceptedQty, rejectedQty } = grnModal;
    const accepted = Number(acceptedQty);
    const rejected = Number(rejectedQty);
    const lineItem = po.items[lineIndex];
    const remaining = lineItem.qtyOrdered - lineItem.qtyReceived;

    if (accepted + rejected <= 0 || accepted + rejected > remaining) {
      triggerToast(`Invalid receipt quantity. Max remaining: ${remaining}`, 'error');
      return;
    }

    setPurchaseOrders(
      purchaseOrders.map((existingPo) => {
        if (existingPo.id !== po.id) return existingPo;
        const updatedItems = existingPo.items.map((item, idx) => (idx === lineIndex ? { ...item, qtyReceived: item.qtyReceived + accepted } : item));
        const allCompleted = updatedItems.every((i) => i.qtyReceived >= i.qtyOrdered);
        return { ...existingPo, items: updatedItems, status: allCompleted ? 'Completed' : 'Partially Received' };
      })
    );

    if (accepted > 0) {
      setProducts((prev) => prev.map((prod) => (prod.sku === lineItem.sku ? { ...prod, stockOnHand: prod.stockOnHand + accepted } : prod)));
      setMovements((prev) => [
        {
          id: `MOV-${Math.floor(9042 + Math.random() * 900)}`,
          timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
          sku: lineItem.sku,
          type: 'GRN_RECEIPT',
          qtyChange: accepted,
          reference: `GRN-${Math.floor(403 + Math.random() * 90)} (${po.id})`,
          user: 'A. Malandu (Receiving)',
          notes: `QA Passed: ${accepted} units${rejected > 0 ? ` | Rejected: ${rejected} units` : ''}`
        },
        ...prev
      ]);
    }

    if (rejected > 0) {
      setSuppliers((prev) => prev.map((sup) => (sup.id === po.supplierId ? { ...sup, defectRate: Number((sup.defectRate + 0.2).toFixed(1)) } : sup)));
    }

    setGrnModal(null);
    triggerToast(`GRN Posted: +${accepted} ${lineItem.sku} added to stock`);
  };

  const handleStockAdjustment = (e) => {
    e.preventDefault();
    if (!adjustModal) return;
    const { product, type, qty, reason } = adjustModal;
    const delta = type === 'PROD_ISSUE' ? -Math.abs(Number(qty)) : Number(qty);

    if (product.stockOnHand + delta < 0) {
      triggerToast('Insufficient stock on hand for this production issue.', 'error');
      return;
    }

    setProducts((prev) => prev.map((p) => (p.sku === product.sku ? { ...p, stockOnHand: p.stockOnHand + delta } : p)));
    setMovements((prev) => [
      {
        id: `MOV-${Math.floor(9042 + Math.random() * 900)}`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
        sku: product.sku,
        type,
        qtyChange: delta,
        reference: type === 'PROD_ISSUE' ? `WO-${Math.floor(7715 + Math.random() * 90)}` : 'CC-MANUAL',
        user: 'A. Malandu',
        notes: reason || (type === 'PROD_ISSUE' ? 'Shop floor material issue' : 'Cycle count reconciliation')
      },
      ...prev
    ]);
    setAdjustModal(null);
    triggerToast(`Stock updated for ${product.sku} (${delta > 0 ? `+${delta}` : delta})`);
  };

  const handleAddSupplier = (e) => {
    e.preventDefault();
    const id = `SUP-${105 + suppliers.length}`;
    setSuppliers([...suppliers, { id, ...newSupplier, leadTimeDays: Number(newSupplier.leadTimeDays), onTimeRate: 95.0, defectRate: 0.5, rating: 4.5, status: 'Active' }]);
    setShowSupplierModal(false);
    setNewSupplier({ name: '', category: 'Raw Metals & Extrusions', contact: '', email: '', leadTimeDays: 5 });
    triggerToast(`Supplier ${newSupplier.name} (${id}) onboarded.`);
  };

  const handleAddProduct = (e) => {
    e.preventDefault();
    if (!newProduct.sku || !newProduct.name) return;
    setProducts([...products, { ...newProduct, unitCost: Number(newProduct.unitCost), stockOnHand: Number(newProduct.stockOnHand), reorderPoint: Number(newProduct.reorderPoint), reorderQty: Number(newProduct.reorderQty) }]);
    setShowProductModal(false);
    triggerToast(`SKU ${newProduct.sku} registered in master catalog.`);
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.sku.toLowerCase().includes(searchQuery.toLowerCase()) || p.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col">
      {toast && (
        <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border text-sm font-medium ${toast.type === 'error' ? 'bg-rose-950/95 border-rose-500/50 text-rose-200' : 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200'}`}>
          {toast.type === 'error' ? <XCircle className="w-5 h-5 text-rose-400 shrink-0" /> : <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* HEADER */}
      <header className="bg-slate-900/90 backdrop-blur border-b border-slate-800 px-6 py-3.5 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-lg tracking-tight text-white">NexaManufacture ERP</h1>
                <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">v2.4 Production Sim</span>
              </div>
              <p className="text-xs text-slate-400">Inventory Control, Procurement &amp; Business Analysis Architecture</p>
            </div>
          </div>

          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button onClick={() => setAppMode('erp')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${appMode === 'erp' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25' : 'text-slate-400 hover:text-white'}`}>
              <LayoutDashboard className="w-4 h-4" />
              Live ERP Operations
              {lowStockProducts.length > 0 && <span className="ml-1 px-1.5 py-0.5 bg-amber-500 text-slate-950 rounded-full text-[10px] font-bold">{lowStockProducts.length}</span>}
            </button>
            <button onClick={() => setAppMode('ba')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${appMode === 'ba' ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/25' : 'text-slate-400 hover:text-white'}`}>
              <FileText className="w-4 h-4" />
              BA &amp; Architecture Suite
            </button>
          </div>
        </div>
      </header>

      {/* LIVE ERP MODE */}
      {appMode === 'erp' && (
        <div className="flex-1 max-w-7xl w-full mx-auto px-6 py-6 flex flex-col gap-6">
          <nav className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'dashboard', label: 'Executive & Power BI Dashboard', icon: BarChart3 },
                { id: 'inventory', label: 'Products & Stock Control', icon: Package },
                { id: 'procurement', label: 'Purchase Orders & GRN', icon: ShoppingCart },
                { id: 'suppliers', label: 'Suppliers & SLA Performance', icon: Truck },
                { id: 'movements', label: 'Inventory Movements Ledger', icon: ArrowLeftRight }
              ].map((tab) => {
                const Icon = tab.icon;
                const active = erpTab === tab.id;
                return (
                  <button key={tab.id} onClick={() => setErpTab(tab.id)} className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all ${active ? 'bg-slate-800 text-white border border-slate-700' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'}`}>
                    <Icon className={`w-4 h-4 ${active ? 'text-indigo-400' : ''}`} />
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <button onClick={() => setShowPoModal(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold">
              <Plus className="w-4 h-4" /> Create Purchase Order
            </button>
          </nav>

          {erpTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2"><span>Total Inventory Valuation</span><Package className="w-4 h-4 text-indigo-400" /></div>
                  <div className="text-2xl font-bold text-white">${totalInventoryValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400"><ArrowUpRight className="w-3.5 h-3.5" /><span>Across {products.length} active SKUs</span></div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2"><span>Active Reorder Alerts</span><AlertTriangle className="w-4 h-4 text-amber-400" /></div>
                  <div className="text-2xl font-bold text-amber-400">{lowStockProducts.length} SKUs</div>
                  <div className="mt-2 text-xs text-slate-400">At or below reorder point</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2"><span>Open Purchase Orders</span><ShoppingCart className="w-4 h-4 text-cyan-400" /></div>
                  <div className="text-2xl font-bold text-white">{openPoCount} <span className="text-sm font-normal text-slate-400">(${openPoValue.toLocaleString()})</span></div>
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-cyan-400"><Clock className="w-3.5 h-3.5" /><span>Awaiting delivery / GRN</span></div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2"><span>Vendor On-Time Delivery</span><ShieldCheck className="w-4 h-4 text-emerald-400" /></div>
                  <div className="text-2xl font-bold text-white">{avgOnTimeDelivery}%</div>
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400"><TrendingUp className="w-3.5 h-3.5" /><span>SLA Target: 92.0% or higher</span></div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold text-sm text-white">Automated Low-Stock Reorder Alerts</h2>
                    <span className="text-xs text-slate-400">Rule: On-Hand at or below Reorder Point</span>
                  </div>
                  {lowStockProducts.length === 0 ? (
                    <div className="py-10 text-center text-slate-400 text-xs">All SKUs are above reorder thresholds.</div>
                  ) : (
                    <div className="space-y-3">
                      {lowStockProducts.map((item) => {
                        const sup = suppliers.find((s) => s.id === item.supplierId);
                        return (
                          <div key={item.sku} className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950/80 border border-amber-500/30">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold text-amber-400">{item.sku}</span>
                                <span className="text-sm font-medium text-white">{item.name}</span>
                              </div>
                              <p className="text-xs text-slate-400 mt-1">
                                On Hand: <strong className="text-rose-400">{item.stockOnHand}</strong> / Threshold: <strong>{item.reorderPoint}</strong> • Vendor: <span className="text-slate-300">{sup?.name}</span>
                              </p>
                            </div>
                            <button onClick={() => handleQuickReorder(item)} className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5">
                              <ShoppingCart className="w-3.5 h-3.5" /> Generate PO ({item.reorderQty})
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <h2 className="font-semibold text-sm text-white mb-1">Power BI Embed: Monthly Spend vs. Budget</h2>
                    <p className="text-xs text-slate-400 mb-5">H2 2026 Direct Material Procurement (USD)</p>
                    <div className="space-y-3.5">
                      {MONTHLY_SPEND_DATA.map((row) => {
                        const pct = Math.min(100, Math.round((row.spend / 95000) * 100));
                        const overBudget = row.spend > row.budget;
                        return (
                          <div key={row.month} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-slate-300">{row.month} 2026</span>
                              <span className={overBudget ? 'text-amber-400 font-semibold' : 'text-slate-300'}>${row.spend.toLocaleString()} / ${(row.budget / 1000).toFixed(0)}k</span>
                            </div>
                            <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                              <div className={`h-full rounded-full ${overBudget ? 'bg-amber-500' : 'bg-indigo-500'}`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-800 flex justify-end text-xs">
                    <button onClick={() => setErpTab('suppliers')} className="text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1">Vendor Breakdown <ChevronRight className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {erpTab === 'inventory' && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-base font-bold text-white">Master Product Catalog &amp; Warehouse Stock Levels</h2>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input type="text" placeholder="Search SKU or name..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white" />
                  </div>
                  <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200">
                    <option value="All">All Categories</option>
                    <option value="Raw Material">Raw Material</option>
                    <option value="Fasteners">Fasteners</option>
                    <option value="Polymers">Polymers</option>
                    <option value="Sub-Assembly">Sub-Assembly</option>
                    <option value="Electronics">Electronics</option>
                  </select>
                  <button onClick={() => setShowProductModal(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700"><Plus className="w-3.5 h-3.5" /> Add SKU</button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                      <th className="py-3 px-3">SKU / Bin</th>
                      <th className="py-3 px-3">Product</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3 text-right">Unit Cost</th>
                      <th className="py-3 px-3 text-right">On Hand</th>
                      <th className="py-3 px-3 text-right">Reorder Pt</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-xs">
                    {filteredProducts.map((p) => {
                      const isLow = p.stockOnHand <= p.reorderPoint;
                      return (
                        <tr key={p.sku} className="hover:bg-slate-800/30">
                          <td className="py-3.5 px-3"><div className="font-mono font-bold text-indigo-300">{p.sku}</div><div className="text-[11px] text-slate-500">{p.location}</div></td>
                          <td className="py-3.5 px-3 font-medium text-white">{p.name}</td>
                          <td className="py-3.5 px-3 text-slate-300">{p.category}</td>
                          <td className="py-3.5 px-3 text-right font-mono text-slate-300">${p.unitCost.toFixed(2)}</td>
                          <td className="py-3.5 px-3 text-right font-bold text-white">{p.stockOnHand} <span className="font-normal text-slate-500">{p.uom}</span></td>
                          <td className="py-3.5 px-3 text-right text-slate-400">{p.reorderPoint}</td>
                          <td className="py-3.5 px-3">
                            {isLow ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 font-semibold text-[11px]"><AlertTriangle className="w-3 h-3" /> Low Stock</span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold text-[11px]">Optimal</span>
                            )}
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button onClick={() => setAdjustModal({ product: p, type: 'PROD_ISSUE', qty: 5, reason: '' })} className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium border border-slate-700">Issue to Line</button>
                              <button onClick={() => setAdjustModal({ product: p, type: 'CYCLE_ADJUST', qty: 0, reason: '' })} className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700" title="Cycle Count Adjustment"><SlidersHorizontal className="w-3.5 h-3.5" /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {erpTab === 'procurement' && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-white">Purchase Orders &amp; Goods Receiving Notes (GRN)</h2>
              {purchaseOrders.map((po) => {
                const sup = suppliers.find((s) => s.id === po.supplierId);
                const totalValue = po.items.reduce((sum, i) => sum + i.qtyOrdered * i.unitPrice, 0);
                return (
                  <div key={po.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-3.5">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono font-bold text-sm text-indigo-400">{po.id}</span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${po.status === 'Completed' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : po.status === 'Partially Received' ? 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30' : 'bg-amber-500/15 text-amber-400 border-amber-500/30'}`}>{po.status}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">Vendor: <strong className="text-slate-200">{sup?.name}</strong> • Ordered: {po.orderDate} • Expected: {po.expectedDate}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-slate-400">Total PO Value</div>
                        <div className="text-lg font-bold text-white">${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                      </div>
                    </div>
                    <div className="space-y-2.5">
                      {po.items.map((item, idx) => {
                        const prod = products.find((p) => p.sku === item.sku);
                        const remaining = item.qtyOrdered - item.qtyReceived;
                        return (
                          <div key={item.sku} className="flex flex-wrap items-center justify-between gap-4 p-3 rounded-xl bg-slate-950 border border-slate-800/80">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2"><span className="font-mono text-xs font-bold text-slate-200">{item.sku}</span><span className="text-xs text-slate-400">{prod?.name}</span></div>
                              <div className="text-xs text-slate-400">Received: <strong className="text-white">{item.qtyReceived}</strong> / {item.qtyOrdered} • Unit: ${item.unitPrice.toFixed(2)}</div>
                            </div>
                            {remaining > 0 ? (
                              <button onClick={() => setGrnModal({ po, lineIndex: idx, acceptedQty: remaining, rejectedQty: 0 })} className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5">
                                <ClipboardCheck className="w-4 h-4" /> Receive Goods ({remaining} Open)
                              </button>
                            ) : (
                              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Completed</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {erpTab === 'suppliers' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">Approved Vendor List (AVL) &amp; SLA Scorecard</h2>
                <button onClick={() => setShowSupplierModal(true)} className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"><Plus className="w-4 h-4" /> Onboard Supplier</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {suppliers.map((sup) => (
                  <div key={sup.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="font-mono text-xs text-slate-400">{sup.id} • {sup.status}</span>
                        <h3 className="text-base font-bold text-white mt-0.5">{sup.name}</h3>
                        <p className="text-xs text-slate-400">{sup.category} • {sup.contact} ({sup.email})</p>
                      </div>
                      <div className="text-lg font-bold text-amber-400">★ {sup.rating}</div>
                    </div>
                    <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-800 text-center">
                      <div className="bg-slate-950 p-2.5 rounded-xl"><div className="text-[11px] text-slate-400">On-Time</div><div className="text-sm font-bold text-emerald-400 mt-0.5">{sup.onTimeRate}%</div></div>
                      <div className="bg-slate-950 p-2.5 rounded-xl"><div className="text-[11px] text-slate-400">Defect Rate</div><div className="text-sm font-bold text-amber-400 mt-0.5">{sup.defectRate}%</div></div>
                      <div className="bg-slate-950 p-2.5 rounded-xl"><div className="text-[11px] text-slate-400">Lead Time</div><div className="text-sm font-bold text-white mt-0.5">{sup.leadTimeDays} Days</div></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {erpTab === 'movements' && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <h2 className="text-base font-bold text-white">Audit-Ready Inventory Movements Ledger</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                      <th className="py-3 px-3">Txn ID</th>
                      <th className="py-3 px-3">Timestamp</th>
                      <th className="py-3 px-3">SKU</th>
                      <th className="py-3 px-3">Type</th>
                      <th className="py-3 px-3 text-right">Qty Delta</th>
                      <th className="py-3 px-3">Reference</th>
                      <th className="py-3 px-3">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-xs">
                    {movements.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-800/30">
                        <td className="py-3 px-3 font-mono text-slate-400">{m.id}</td>
                        <td className="py-3 px-3 text-slate-300">{m.timestamp}</td>
                        <td className="py-3 px-3 font-mono font-bold text-indigo-300">{m.sku}</td>
                        <td className="py-3 px-3 text-cyan-300 font-semibold">{m.type}</td>
                        <td className={`py-3 px-3 text-right font-mono font-bold ${m.qtyChange > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{m.qtyChange > 0 ? `+${m.qtyChange}` : m.qtyChange}</td>
                        <td className="py-3 px-3 font-mono text-slate-300">{m.reference}</td>
                        <td className="py-3 px-3 text-slate-400">{m.notes} ({m.user})</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* BUSINESS ANALYSIS SUITE MODE */}
      {appMode === 'ba' && <BaSuite />}

      {/* MODALS */}
      {showPoModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleCreatePO} className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white">Issue New Purchase Order</h3>
              <button type="button" onClick={() => setShowPoModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Supplier</label>
              <select value={poDraft.supplierId} onChange={(e) => setPoDraft({ ...poDraft, supplierId: e.target.value })} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white">
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.leadTimeDays}d)</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">SKU</label>
              <select value={poDraft.sku} onChange={(e) => {
                const prod = products.find((p) => p.sku === e.target.value);
                setPoDraft({ ...poDraft, sku: e.target.value, supplierId: prod?.supplierId || poDraft.supplierId, qty: prod?.reorderQty || 50 });
              }} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white">
                {products.map((p) => <option key={p.sku} value={p.sku}>{p.sku} — {p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Quantity</label>
              <input type="number" min="1" required value={poDraft.qty} onChange={(e) => setPoDraft({ ...poDraft, qty: e.target.value })} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => setShowPoModal(false)} className="px-4 py-2 text-slate-300">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold">Issue PO</button>
            </div>
          </form>
        </div>
      )}

      {grnModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleProcessGRN} className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white">Post Goods Received Note (GRN)</h3>
              <button type="button" onClick={() => setGrnModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-emerald-400 mb-1">QA Passed (Add to Stock)</label>
                <input type="number" min="0" required value={grnModal.acceptedQty} onChange={(e) => setGrnModal({ ...grnModal, acceptedQty: e.target.value })} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
              </div>
              <div>
                <label className="block text-rose-400 mb-1">QA Rejected (Damaged)</label>
                <input type="number" min="0" required value={grnModal.rejectedQty} onChange={(e) => setGrnModal({ ...grnModal, rejectedQty: e.target.value })} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => setGrnModal(null)} className="px-4 py-2 text-slate-300">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold">Confirm GRN</button>
            </div>
          </form>
        </div>
      )}

      {adjustModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleStockAdjustment} className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white">{adjustModal.type === 'PROD_ISSUE' ? 'Issue to Production Line' : 'Cycle Count Adjustment'}</h3>
              <button type="button" onClick={() => setAdjustModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">{adjustModal.type === 'PROD_ISSUE' ? 'Quantity to Issue' : 'Delta (e.g. -2 or +5)'}</label>
              <input type="number" required value={adjustModal.qty} onChange={(e) => setAdjustModal({ ...adjustModal, qty: e.target.value })} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Work Order / Audit Notes</label>
              <input type="text" value={adjustModal.reason} onChange={(e) => setAdjustModal({ ...adjustModal, reason: e.target.value })} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => setAdjustModal(null)} className="px-4 py-2 text-slate-300">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold">Post Movement</button>
            </div>
          </form>
        </div>
      )}

      {showSupplierModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleAddSupplier} className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white">Onboard Supplier</h3>
              <button type="button" onClick={() => setShowSupplierModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <input type="text" required placeholder="Company Name" value={newSupplier.name} onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
            <input type="text" required placeholder="Contact Name" value={newSupplier.contact} onChange={(e) => setNewSupplier({ ...newSupplier, contact: e.target.value })} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
            <input type="email" required placeholder="Email" value={newSupplier.email} onChange={(e) => setNewSupplier({ ...newSupplier, email: e.target.value })} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
            <input type="number" min="1" required placeholder="Lead Time (Days)" value={newSupplier.leadTimeDays} onChange={(e) => setNewSupplier({ ...newSupplier, leadTimeDays: e.target.value })} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => setShowSupplierModal(false)} className="px-4 py-2 text-slate-300">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}

      {showProductModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleAddProduct} className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white">Add SKU</h3>
              <button type="button" onClick={() => setShowProductModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="text" required placeholder="SKU" value={newProduct.sku} onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })} className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
              <input type="text" required placeholder="Bin Location" value={newProduct.location} onChange={(e) => setNewProduct({ ...newProduct, location: e.target.value })} className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
              <input type="text" required placeholder="Product Name" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} className="col-span-2 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
              <input type="number" step="0.01" placeholder="Unit Cost" value={newProduct.unitCost} onChange={(e) => setNewProduct({ ...newProduct, unitCost: e.target.value })} className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
              <input type="number" placeholder="Initial Stock" value={newProduct.stockOnHand} onChange={(e) => setNewProduct({ ...newProduct, stockOnHand: e.target.value })} className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
              <input type="number" placeholder="Reorder Point" value={newProduct.reorderPoint} onChange={(e) => setNewProduct({ ...newProduct, reorderPoint: e.target.value })} className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
              <input type="number" placeholder="Reorder Qty" value={newProduct.reorderQty} onChange={(e) => setNewProduct({ ...newProduct, reorderQty: e.target.value })} className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => setShowProductModal(false)} className="px-4 py-2 text-slate-300">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold">Add</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}