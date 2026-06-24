import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  Box,
  ChevronDown,
  ChevronsUp,
  Home,
  Moon,
  PackageCheck,
  Pencil,
  Plus,
  ShoppingBag,
  Sun,
  Trash2,
  Truck,
  UserRound,
  Users,
  X,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  currentUser,
  defaultOrders,
  defaultProducts,
  paymentFilters,
  shippingFees,
  shippingStatuses,
  teamMembers,
} from "./data";

const fmt = (value) => Math.round(Number(value) || 0).toLocaleString("ar-EG");
const todayKey = () => new Date().toLocaleDateString("ar-EG");
const getProduct = (products, id) => products.find((product) => product.id === id);

function getPaymentStatus(order) {
  if ((order.paid || 0) <= 0) return "new";
  if ((order.remaining || 0) <= 0) return "done";
  if ((order.paid || 0) / Math.max(order.total || 1, 1) >= 0.5) return "partial";
  return "deposit";
}

const payLabel = {
  new: "جديد",
  deposit: "ديبوزيت",
  partial: "جزئي",
  done: "مكتمل",
};

const governorateOptions = Object.keys(shippingFees).map((gov) => ({ value: gov, label: gov }));
const paymentFilterOptions = paymentFilters.map((item) => ({ value: item.id, label: item.label }));
const shippingFilterOptions = [{ value: "", label: "كل الشحن" }, ...shippingStatuses.map((item) => ({ value: item.id, label: item.label }))];
const shippingStatusOptions = shippingStatuses.map((item) => ({ value: item.id, label: item.label }));

function SelectMenu({ value, options, onChange, compact = false, placeholder = "اختر" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const activeOption = options.find((option) => option.value === value);

  useEffect(() => {
    function handlePointer(event) {
      if (!ref.current?.contains(event.target)) setOpen(false);
    }

    function handleKey(event) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  return (
    <div className={`select-menu ${compact ? "compact" : ""} ${open ? "open" : ""}`} ref={ref}>
      <button aria-expanded={open} className="select-trigger" onClick={() => setOpen((current) => !current)} type="button">
        <span>{activeOption?.label || placeholder}</span>
        <ChevronDown size={16} strokeWidth={2.2} />
      </button>
      {open ? (
        <div className="select-list" role="listbox">
          {options.map((option) => (
            <button
              className={option.value === value ? "selected" : ""}
              key={`${option.value}`}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
              type="button"
            >
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function loadState(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    const value = saved ? JSON.parse(saved) : fallback;
    if (key === "gsm_orders") {
      return value.map((order) => ({
        ...order,
        responsible: order.responsible === "Ahmed" ? "Yusuf" : order.responsible,
      }));
    }
    return value;
  } catch {
    return fallback;
  }
}

function App() {
  const [activeView, setActiveView] = useState("dashboard");
  const [products, setProducts] = useState(() => loadState("gsm_products", defaultProducts));
  const [orders, setOrders] = useState(() => loadState("gsm_orders", defaultOrders));
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [customerEditor, setCustomerEditor] = useState(null);
  const [productEditor, setProductEditor] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem("gsm_theme") || "light");
  const [toast, setToast] = useState("");

  useEffect(() => {
    localStorage.setItem("gsm_products", JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem("gsm_orders", JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem("gsm_theme", theme);
  }, [theme]);

  const metrics = useMemo(() => buildMetrics(orders, products), [orders, products]);

  function notify(message) {
    setToast(message);
    window.clearTimeout(window.__gsmToast);
    window.__gsmToast = window.setTimeout(() => setToast(""), 2600);
  }

  function addOrder(payload) {
    const product = getProduct(products, payload.productId);
    if (!product) return notify("اختار منتج صحيح");
    if (product.qty < payload.qty) return notify("الكمية في المخزون أقل من المطلوب");

    const order = {
      id: `o-${Date.now()}`,
      customer: payload.customer,
      phone: payload.phone,
      productId: product.id,
      productName: product.name,
      qty: payload.qty,
      governorate: payload.governorate,
      shippingFee: payload.shippingFee,
      total: payload.total,
      cost: product.cost * payload.qty,
      paid: payload.paid,
      remaining: Math.max(0, payload.total - payload.paid),
      responsible: currentUser.name,
      shipping: "pending",
      notes: payload.notes,
      date: todayKey(),
      createdAt: Date.now(),
    };

    setProducts((list) =>
      list.map((item) => (item.id === product.id ? { ...item, qty: item.qty - payload.qty } : item)),
    );
    setOrders((list) => [order, ...list]);
    setOrderModalOpen(false);
    notify("تم إضافة الأوردر وتحديث المخزون");
  }

  function collectOrder(orderId, amount) {
    setOrders((list) =>
      list.map((order) => {
        if (order.id !== orderId) return order;
        const paid = Math.min(order.total, (order.paid || 0) + Number(amount || 0));
        return { ...order, paid, remaining: Math.max(0, order.total - paid) };
      }),
    );
    notify("تم تسجيل التحصيل");
  }

  function updateShipping(orderId, shipping) {
    setOrders((list) => list.map((order) => (order.id === orderId ? { ...order, shipping } : order)));
    notify("تم تحديث حالة الشحن");
  }

  function addProduct(product) {
    setProducts((list) => [{ ...product, id: `p-${Date.now()}` }, ...list]);
    notify("تمت إضافة المنتج");
  }

  function addStock(productId, qty) {
    setProducts((list) =>
      list.map((product) =>
        product.id === productId ? { ...product, qty: product.qty + Number(qty || 0) } : product,
      ),
    );
    notify("تم تحديث الكمية");
  }

  function updateCustomer(payload) {
    setOrders((list) =>
      list.map((order) =>
        order.customer === payload.previousCustomer && order.phone === payload.previousPhone
          ? { ...order, customer: payload.customer, phone: payload.phone, governorate: payload.governorate }
          : order,
      ),
    );
    setCustomerEditor(null);
    notify("تم تعديل بيانات العميل");
  }

  function deleteCustomer(target) {
    const customerOrders = orders.filter((order) => order.customer === target.customer && order.phone === target.phone);
    setProducts((list) =>
      list.map((product) => {
        const restoredQty = customerOrders
          .filter((order) => order.productId === product.id)
          .reduce((sum, order) => sum + Number(order.qty || 0), 0);
        return restoredQty ? { ...product, qty: product.qty + restoredQty } : product;
      }),
    );
    setOrders((list) => list.filter((order) => !(order.customer === target.customer && order.phone === target.phone)));
    setConfirmAction(null);
    notify("تم حذف العميل وإلغاء أوردراته");
  }

  function updateProduct(payload) {
    setProducts((list) =>
      list.map((product) =>
        product.id === payload.id
          ? { ...product, name: payload.name, category: payload.category, cost: payload.cost, price: payload.price, qty: payload.qty }
          : product,
      ),
    );
    setProductEditor(null);
    notify("تم تعديل المنتج");
  }

  function deleteProduct(productId) {
    setProducts((list) => list.filter((product) => product.id !== productId));
    setConfirmAction(null);
    notify("تم حذف المنتج من المخزون");
  }

  return (
    <main className={`app-shell theme-${theme}`}>
      <section className="dashboard" aria-label="Gaming store operations dashboard">
        <TopBar
          onNewOrder={() => setOrderModalOpen(true)}
          onThemeToggle={() => setTheme((value) => (value === "light" ? "dark" : "light"))}
          onHome={() => setActiveView("dashboard")}
          theme={theme}
        />
        <QuickRail activeView={activeView} metrics={metrics} onNewOrder={() => setOrderModalOpen(true)} onView={setActiveView} />
        <MobileDock activeView={activeView} metrics={metrics} onNewOrder={() => setOrderModalOpen(true)} onView={setActiveView} />

        <section className="dashboard-content">
          {activeView === "dashboard" && (
            <>
              <Hero metrics={metrics} products={products} />
              <FilterRow metrics={metrics} onNewOrder={() => setOrderModalOpen(true)} />
              <CardsGrid metrics={metrics} onView={setActiveView} orders={orders} />
              <MobileStats metrics={metrics} />
            </>
          )}
          {activeView === "analytics" && <AnalyticsWorkspace metrics={metrics} orders={orders} products={products} />}
          {activeView === "orders" && (
            <OrdersWorkspace
              onCollect={collectOrder}
              onNewOrder={() => setOrderModalOpen(true)}
              onShipping={updateShipping}
              orders={orders}
            />
          )}
          {activeView === "customers" && (
            <CustomersWorkspace
              onDeleteCustomer={(customer) =>
                setConfirmAction({
                  title: "حذف العميل",
                  message: `سيتم حذف ${customer.customer} وكل الأوردرات المرتبطة به مع إرجاع الكميات للمخزون.`,
                  onConfirm: () => deleteCustomer(customer),
                })
              }
              onEditCustomer={setCustomerEditor}
              orders={orders}
            />
          )}
          {activeView === "inventory" && (
            <InventoryWorkspace
              onAddProduct={addProduct}
              onAddStock={addStock}
              onDeleteProduct={(product) =>
                setConfirmAction({
                  title: "حذف المنتج",
                  message: `سيتم حذف ${product.name} من شاشة المخزون الحالية.`,
                  onConfirm: () => deleteProduct(product.id),
                })
              }
              onEditProduct={setProductEditor}
              orders={orders}
              products={products}
            />
          )}
          {activeView === "team" && <TeamWorkspace orders={orders} />}
        </section>
      </section>

      {orderModalOpen && (
        <NewOrderModal
          onClose={() => setOrderModalOpen(false)}
          onSubmit={addOrder}
          products={products}
        />
      )}
      {customerEditor && (
        <CustomerEditorModal
          customer={customerEditor}
          onClose={() => setCustomerEditor(null)}
          onSubmit={updateCustomer}
        />
      )}
      {productEditor && (
        <ProductEditorModal
          onClose={() => setProductEditor(null)}
          onSubmit={updateProduct}
          product={productEditor}
        />
      )}
      {confirmAction && (
        <ConfirmModal
          message={confirmAction.message}
          onClose={() => setConfirmAction(null)}
          onConfirm={confirmAction.onConfirm}
          title={confirmAction.title}
        />
      )}
      {toast && <div className="toast show">{toast}</div>}
    </main>
  );
}

function buildMetrics(orders, products) {
  const totalSales = orders.reduce((sum, order) => sum + order.total, 0);
  const collected = orders.reduce((sum, order) => sum + order.paid, 0);
  const remaining = orders.reduce((sum, order) => sum + order.remaining, 0);
  const profit = orders.reduce((sum, order) => sum + (order.total - order.cost), 0);
  const lowStock = products.filter((product) => product.qty > 0 && product.qty <= 3);
  const outStock = products.filter((product) => product.qty <= 0);
  const shipped = orders.filter((order) => order.shipping === "shipped" || order.shipping === "delivered").length;
  const confirmed = orders.filter((order) => getPaymentStatus(order) !== "new").length;
  const customersCount = new Set(orders.map((order) => `${order.customer}-${order.phone}`)).size;

  return {
    totalOrders: orders.length,
    totalSales,
    collected,
    remaining,
    profit,
    collectionRate: totalSales ? Math.round((collected / totalSales) * 100) : 0,
    lowStock,
    outStock,
    shipped,
    confirmed,
    pending: orders.filter((order) => getPaymentStatus(order) === "new").length,
    activeProducts: products.filter((product) => product.qty > 0).length,
    customersCount,
  };
}

function TopBar({ onHome, onNewOrder, onThemeToggle, theme }) {
  return (
    <header className="topbar">
      <button className="brand-home" onClick={onHome} type="button" aria-label="Go to home page">
        <img className="brand-logo" src="/octabot-logo-final.png?v=1" alt="O5tabot Masr logo" />
      </button>

      <div className="topbar-profile">
        <div className="admin-chip" aria-label={`User ${currentUser.name}`}>
          <UserRound size={16} strokeWidth={2.2} />
          <span>{currentUser.name}</span>
        </div>
      </div>

      <div className="top-actions">
        <button className="theme-toggle" onClick={onThemeToggle} type="button" aria-label="Toggle theme">
          {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
        </button>
        <button className="primary-action glow-action" onClick={onNewOrder} type="button">
          <Plus size={17} strokeWidth={2.6} />
          <span>New order</span>
        </button>
      </div>
    </header>
  );
}

function buildNavItems(activeView, metrics) {
  return [
    { id: "dashboard", label: "Home", icon: Home, active: activeView === "dashboard" },
    { id: "analytics", label: "Insight", icon: BarChart3 },
    { id: "orders", label: "Orders", icon: ShoppingBag, badge: metrics.pending || null },
    { id: "customers", label: "Clients", icon: UserRound, badge: metrics.customersCount || null },
    { id: "inventory", label: "Stock", icon: Box, badge: metrics.lowStock.length + metrics.outStock.length || null },
    { id: "new", label: "Order", icon: Truck, featured: true },
    { id: "team", label: "Team", icon: Users },
  ];
}

function QuickRail({ activeView, metrics, onView, onNewOrder }) {
  const [clickedItem, setClickedItem] = useState("");
  const items = buildNavItems(activeView, metrics);

  return (
    <aside className="quick-rail" aria-label="Quick actions">
      <div className="rail-items">
      {items.map(({ id, label, icon: Icon, active, badge, featured }) => (
        <button
          aria-label={label}
          className={`${active || activeView === id ? "active" : ""} ${badge ? "has-dot" : ""} ${featured ? "featured" : ""} ${clickedItem === id ? "click-pop" : ""}`}
          key={id}
          onClick={() => {
            setClickedItem(id);
            window.setTimeout(() => setClickedItem((current) => (current === id ? "" : current)), 320);
            id === "new" ? onNewOrder() : onView(id);
          }}
          type="button"
        >
          <span className="rail-icon">
            <Icon size={18} strokeWidth={2.6} />
          </span>
          <span className="rail-label">{label}</span>
          {badge ? <span className="rail-badge">{badge}</span> : null}
        </button>
      ))}
      </div>
    </aside>
  );
}

function MobileDock({ activeView, metrics, onView, onNewOrder }) {
  const items = buildNavItems(activeView, metrics).filter((item) => ["dashboard", "orders", "customers", "inventory", "analytics", "team"].includes(item.id));

  return (
    <nav className="mobile-dock" aria-label="Mobile navigation">
      {items.map(({ id, label, icon: Icon, badge }) => (
        <button className={activeView === id ? "active" : ""} key={id} onClick={() => onView(id)} type="button">
          <span className="mobile-dock-icon">
            <Icon size={18} strokeWidth={2.4} />
            {badge ? <span className="mobile-dock-badge">{badge}</span> : null}
          </span>
          <span>{label}</span>
        </button>
      ))}
      <button className="mobile-dock-order" onClick={onNewOrder} type="button" aria-label="Create new order">
        <Plus size={18} strokeWidth={2.6} />
        <span>New order</span>
      </button>
    </nav>
  );
}

function Hero({ metrics, products }) {
  return (
    <section className="hero-grid">
      <section className="hero-copy">
        <div className="eyebrow">
          <span>
            <i className="live-dot" aria-hidden="true" />
            Live Ops
          </span>
        </div>
        <h1>STORE<br />CONTROL</h1>
        <p>نظرة واحدة على أوردرات اليوم، التحصيل، المنتجات القريبة من النفاد، وأداء كل مسؤول في الفريق.</p>
        <div className="quick-stack" aria-label="Fast insights">
          <span>
            <Zap size={16} fill="currentColor" />
            <b>{metrics.collectionRate}%</b>
            <em>تحصيل</em>
          </span>
          <span>
            <PackageCheck size={16} />
            <b>{metrics.lowStock.length + metrics.outStock.length}</b>
            <em>مخزون</em>
          </span>
          <span>
            <ShoppingBag size={16} />
            <b>{metrics.totalOrders}</b>
            <em>أوردرات</em>
          </span>
        </div>
      </section>
      <OrdersMomentum metrics={metrics} />
      <InfoPanels metrics={metrics} products={products} />
    </section>
  );
}

function OrdersMomentum({ metrics }) {
  return (
    <section className="momentum collection-progress" aria-label="Collection progress">
      <div className="collection-card">
        <div className="collection-card-head">
          <div>
            <span>Collection Progress</span>
            <strong>{metrics.collectionRate}%</strong>
          </div>
          <p>المحصل من إجمالي المبيعات</p>
        </div>

        <div className="collection-bar" aria-hidden="true">
          <span style={{ width: `${metrics.collectionRate}%` }} />
        </div>

        <div className="collection-stats">
          <article>
            <span>Total sales</span>
            <b>{fmt(metrics.totalSales)} EGP</b>
          </article>
          <article>
            <span>Collected</span>
            <b>{fmt(metrics.collected)} EGP</b>
          </article>
          <article>
            <span>Remaining</span>
            <b>{fmt(metrics.remaining)} EGP</b>
          </article>
        </div>
      </div>
    </section>
  );
}

function InfoPanels({ metrics, products }) {
  const stockAlerts = [...metrics.outStock, ...metrics.lowStock].slice(0, 3);
  return (
    <aside className="info-panels" aria-label="Daily summary panels">
      <article className="info-panel expanded">
        <header><ChevronsUp size={15} /><strong>ملخص اليوم</strong></header>
        <p><span>الأوردرات:</span><b>{metrics.totalOrders}</b></p>
        <p><span>المبيعات:</span><b>EGP {fmt(metrics.totalSales)}</b></p>
        <p><span>المحصل:</span><b>EGP {fmt(metrics.collected)}</b></p>
      </article>
      <article className="info-panel expanded mini-list">
        <header><ChevronDown size={15} /><strong>تنبيهات المخزون</strong></header>
        {stockAlerts.length ? stockAlerts.map((item) => <p key={item.id}><span>{item.name}</span><b>{item.qty}</b></p>) : <p><span>المخزون تمام</span><b>{products.length}</b></p>}
      </article>
      <article className="info-panel expanded">
        <header><ChevronDown size={15} /><strong>توريد الفريق</strong></header>
        <p><span>المتبقي:</span><b>EGP {fmt(metrics.remaining)}</b></p>
        <p><span>الربح:</span><b>EGP {fmt(metrics.profit)}</b></p>
      </article>
    </aside>
  );
}

function FilterRow({ metrics, onNewOrder }) {
  return (
    <section className="cards-section-head" aria-label="Dashboard summary section">
      <div>
        <span>Operations summary</span>
        <h2>متابعة اليوم</h2>
        <p>
          {metrics.pending} أوردر محتاج متابعة، و {metrics.lowStock.length + metrics.outStock.length} تنبيه مخزون.
        </p>
      </div>
      <button className="create-order-action" onClick={onNewOrder} type="button" aria-label="Create new order">
        <Plus size={18} />
        <span>أوردر جديد</span>
      </button>
    </section>
  );
}

function CardsGrid({ metrics, onView, orders }) {
  const teamCounts = teamMembers.map((name) => ({
    name,
    count: orders.filter((order) => order.responsible === name).length,
  }));
  const cards = [
    {
      id: "orders",
      title: "الأوردرات",
      subtitle: "اليوم · بيانات مباشرة",
      value: metrics.totalOrders,
      caption: "Order",
      progress: Math.min(100, metrics.totalOrders),
      tone: "gold",
      bullets: [`${metrics.confirmed} مؤكد`, `${metrics.pending} قيد المتابعة`, `${metrics.shipped} تم الشحن`],
    },
    {
      id: "orders",
      title: "التحصيل",
      subtitle: "مدفوعات ومسؤوليات الفريق",
      value: `${metrics.collectionRate}%`,
      caption: "Collected",
      progress: metrics.collectionRate,
      tone: "emerald",
      bullets: [`${fmt(metrics.collected)} محصل`, `${fmt(metrics.remaining)} متبقي`, `${fmt(metrics.profit)} ربح`],
    },
    {
      id: "inventory",
      title: "المخزون",
      subtitle: "مبردات، سماعات، شواحن، كابلات",
      value: metrics.lowStock.length + metrics.outStock.length,
      caption: "Alerts",
      progress: Math.min(100, (metrics.lowStock.length + metrics.outStock.length) * 18),
      tone: "gold",
      bullets: [`${metrics.outStock.length} نفد`, `${metrics.lowStock.length} قارب على الانتهاء`, `${metrics.activeProducts} منتج نشط`],
    },
    {
      id: "team",
      title: "الفريق",
      subtitle: "أداء مسؤولي الأوردرات اليوم",
      value: `${Math.min(100, metrics.totalOrders * 12)}%`,
      caption: "Target",
      progress: Math.min(100, metrics.totalOrders * 12),
      tone: "slate",
      bullets: teamCounts.map((item) => `${item.name}: ${item.count} أوردر`),
    },
  ];

  return (
    <section className="cards-grid" aria-label="Key metrics">
      {cards.map((card) => <MetricCard card={card} key={card.title} onView={onView} />)}
    </section>
  );
}

function MetricCard({ card, onView }) {
  return (
    <article className="metric-card">
      <button className="open-card" onClick={() => onView(card.id)} type="button" aria-label={`Open ${card.title}`}>↗</button>
      <h2>{card.title}</h2>
      <p className="card-subtitle">{card.subtitle}</p>
      <div className="card-content">
        <ProgressRing caption={card.caption} progress={card.progress} tone={card.tone} value={card.value} />
        <ul>{card.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
      </div>
    </article>
  );
}

function ProgressRing({ value, caption, progress, tone = "slate" }) {
  const degrees = Math.round((Number(progress) / 100) * 360);
  return (
    <div className={`progress-ring ${tone}`} style={{ "--progress": `${degrees}deg` }} aria-label={`${caption}: ${value}`}>
      <div className="progress-ring-content">
        <strong>{value}</strong>
        <span>{caption}</span>
      </div>
    </div>
  );
}

function MobileStats({ metrics }) {
  const statStrip = [
    { label: "Pending follow-up", value: metrics.pending },
    { label: "Auto shipping", value: 27 },
    { label: "Low stock SKUs", value: metrics.lowStock.length + metrics.outStock.length },
    { label: "Team members", value: teamMembers.length },
  ];
  return (
    <section className="mobile-stats" aria-label="Compact stats">
      {statStrip.map((item) => <article key={item.label}><strong>{item.value}</strong><span>{item.label}</span></article>)}
    </section>
  );
}

function NewOrderModal({ onClose, onSubmit, products }) {
  const maxVisibleProducts = 5;
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({
    customer: "",
    phone: "",
    productId: products.find((product) => product.qty > 0)?.id || "",
    qty: 1,
    governorate: "القاهرة",
    paid: 0,
    notes: "",
    manualTotal: "",
  });
  const selectedProduct = getProduct(products, form.productId);
  const shippingFee = shippingFees[form.governorate] || 0;
  const autoTotal = selectedProduct ? selectedProduct.price * Number(form.qty || 1) + shippingFee : shippingFee;
  const total = form.manualTotal === "" ? autoTotal : Number(form.manualTotal || 0);
  const cost = selectedProduct ? selectedProduct.cost * Number(form.qty || 1) : 0;
  const remaining = Math.max(0, total - Number(form.paid || 0));
  const profit = total - cost;
  const visibleProducts = products.filter((product) => product.name.toLowerCase().includes(query.toLowerCase()));
  const displayedProducts = visibleProducts.slice(0, maxVisibleProducts);
  const hiddenProductsCount = Math.max(0, visibleProducts.length - maxVisibleProducts);

  function update(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  function submit(event) {
    event.preventDefault();
    if (!form.customer.trim()) return;
    onSubmit({
      customer: form.customer.trim(),
      phone: form.phone.trim(),
      productId: form.productId,
      qty: Math.max(1, Number(form.qty || 1)),
      governorate: form.governorate,
      shippingFee,
      total,
      paid: Math.min(Number(form.paid || 0), total),
      notes: form.notes.trim(),
    });
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal-panel order-modal" onSubmit={submit}>
        <header className="modal-head">
          <div>
            <p>Order desk</p>
            <h2>أوردر جديد</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </header>

        <div className="modal-scroll">
          <div className="form-grid two">
            <label>اسم العميل<input value={form.customer} onChange={(e) => update("customer", e.target.value)} placeholder="اكتب اسم العميل" required /></label>
            <label>رقم التليفون<input value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="01xxxxxxxxx" /></label>
          </div>

          <label className="product-search">
            بحث في المنتجات
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="سماعة، كابل، شاحن..." />
          </label>
          <div className="product-picker">
            {displayedProducts.map((product) => (
              <button
                className={`${form.productId === product.id ? "selected" : ""} ${product.qty <= 0 ? "disabled" : ""}`}
                disabled={product.qty <= 0}
                key={product.id}
                onClick={() => update("productId", product.id)}
                type="button"
              >
                <strong>{product.name}</strong>
                <span>{product.qty > 0 ? `بيع ${fmt(product.price)} · متاح ${product.qty}` : `بيع ${fmt(product.price)} · غير متاح`}</span>
              </button>
            ))}
            {hiddenProductsCount > 0 ? (
              <div className="product-overflow-card" aria-label={`${hiddenProductsCount} more products available`}>
                <strong>+{hiddenProductsCount}</strong>
                <span>منتجات أخرى</span>
              </div>
            ) : null}
          </div>

          <div className="form-grid three">
            <label>الكمية<input min="1" max={selectedProduct?.qty || 1} type="number" value={form.qty} onChange={(e) => update("qty", e.target.value)} /></label>
            <label>المحافظة<SelectMenu onChange={(nextValue) => update("governorate", nextValue)} options={governorateOptions} value={form.governorate} /></label>
            <label>الشحن<input readOnly value={`${shippingFee} EGP`} /></label>
          </div>

          <div className="profit-preview-clean">
            <span><b>{fmt(autoTotal)}</b> إجمالي تلقائي</span>
            <span><b>{fmt(cost)}</b> تكلفة</span>
            <span><b>{fmt(profit)}</b> ربح متوقع</span>
          </div>

          <div className="form-grid three">
            <label>الإجمالي<input type="number" value={total} onChange={(e) => update("manualTotal", e.target.value)} /></label>
            <label>المدفوع<input type="number" value={form.paid} onChange={(e) => update("paid", e.target.value)} /></label>
            <label>المتبقي<input readOnly value={fmt(remaining)} /></label>
          </div>

          <div className="form-grid two">
            <label>المسؤول<input readOnly value={currentUser.name} /></label>
            <label>شركة الشحن<input readOnly value="بوسطة" /></label>
          </div>

          <label>ملاحظات<input value={form.notes} onChange={(e) => update("notes", e.target.value)} placeholder="أي ملاحظات..." /></label>
        </div>

        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={onClose}>إلغاء</button>
          <button type="submit" className="solid-btn">تأكيد الأوردر</button>
        </div>
      </form>
    </div>
  );
}

function OrdersWorkspace({ orders, onNewOrder, onCollect, onShipping }) {
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [shippingFilter, setShippingFilter] = useState("");

  const filtered = orders
    .filter((order) => !paymentFilter || getPaymentStatus(order) === paymentFilter)
    .filter((order) => !shippingFilter || order.shipping === shippingFilter)
    .filter((order) => {
      const text = `${order.customer} ${order.phone} ${order.productName}`.toLowerCase();
      return text.includes(search.toLowerCase());
    });

  return (
    <section className="workspace">
      <WorkspaceHead eyebrow="Orders" title="إدارة الأوردرات" action="أوردر جديد" onAction={onNewOrder} />
      <div className="workspace-card">
        <div className="toolbar">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="بحث باسم العميل أو المنتج..." />
          <SelectMenu onChange={setPaymentFilter} options={paymentFilterOptions} value={paymentFilter} />
          <SelectMenu onChange={setShippingFilter} options={shippingFilterOptions} value={shippingFilter} />
        </div>
        <div className="responsive-table">
          <table>
            <thead><tr><th>العميل</th><th>المنتج</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقي</th><th>الدفع</th><th>الشحن</th><th>إجراء</th></tr></thead>
            <tbody>
              {filtered.map((order) => (
                <tr key={order.id}>
                  <td><strong>{order.customer}</strong><span>{order.phone}</span></td>
                  <td>{order.productName}<span>× {order.qty} · {order.governorate}</span></td>
                  <td>{fmt(order.total)}</td>
                  <td>{fmt(order.paid)}</td>
                  <td>{fmt(order.remaining)}</td>
                  <td><Badge type={getPaymentStatus(order)}>{payLabel[getPaymentStatus(order)]}</Badge></td>
                  <td><SelectMenu compact onChange={(nextValue) => onShipping(order.id, nextValue)} options={shippingStatusOptions} value={order.shipping} /></td>
                  <td>{order.remaining > 0 ? <button className="mini-btn" onClick={() => onCollect(order.id, order.remaining)} type="button">تحصيل</button> : <span className="muted">مكتمل</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="orders-mobile-list">
          {filtered.map((order) => (
            <article className="orders-mobile-card" key={order.id}>
              <div className="orders-mobile-head">
                <div>
                  <strong>{order.customer}</strong>
                  <span>{order.phone}</span>
                </div>
                <Badge type={getPaymentStatus(order)}>{payLabel[getPaymentStatus(order)]}</Badge>
              </div>
              <div className="orders-mobile-grid">
                <div><span>المنتج</span><b>{order.productName}</b></div>
                <div><span>الكمية / المحافظة</span><b>{order.qty} × {order.governorate}</b></div>
                <div><span>الإجمالي</span><b>{fmt(order.total)}</b></div>
                <div><span>المدفوع</span><b>{fmt(order.paid)}</b></div>
                <div><span>المتبقي</span><b>{fmt(order.remaining)}</b></div>
              </div>
              <div className="orders-mobile-actions">
                <SelectMenu compact onChange={(nextValue) => onShipping(order.id, nextValue)} options={shippingStatusOptions} value={order.shipping} />
                {order.remaining > 0 ? <button className="mini-btn" onClick={() => onCollect(order.id, order.remaining)} type="button">تحصيل</button> : <span className="muted">مكتمل</span>}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function CustomersWorkspace({ orders, onEditCustomer, onDeleteCustomer }) {
  const [search, setSearch] = useState("");

  const customers = [...orders]
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .reduce((list, order) => {
      const key = `${order.customer}-${order.phone}`;
      const current = list.find((item) => item.key === key);
      if (current) {
        current.ordersCount += 1;
        current.total += order.total;
        current.paid += order.paid;
        current.remaining += order.remaining;
        return list;
      }

      list.push({
        key,
        customer: order.customer,
        phone: order.phone,
        governorate: order.governorate,
        ordersCount: 1,
        total: order.total,
        paid: order.paid,
        remaining: order.remaining,
        latestProduct: order.productName,
        latestShipping: order.shipping,
        latestCreatedAt: order.createdAt,
      });
      return list;
    }, []);

  const filtered = customers.filter((customer) => {
    const text = `${customer.customer} ${customer.phone} ${customer.governorate} ${customer.latestProduct}`.toLowerCase();
    return text.includes(search.toLowerCase());
  });

  const repeatCustomers = customers.filter((customer) => customer.ordersCount > 1).length;
  const customersWithBalance = customers.filter((customer) => customer.remaining > 0).length;

  return (
    <section className="workspace">
      <WorkspaceHead eyebrow="Customers" title="بيانات العملاء" />
      <div className="workspace-card">
        <div className="toolbar customer-toolbar">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="بحث باسم العميل أو الرقم أو المحافظة..." />
        </div>

        <div className="customer-section-head">
          <span>Customer overview</span>
          <strong>تحليل سريع</strong>
        </div>

        <div className="customer-summary">
          <article><span>إجمالي العملاء</span><strong>{customers.length}</strong></article>
          <article><span>عملاء متكررين</span><strong>{repeatCustomers}</strong></article>
          <article><span>عليهم متبقي</span><strong>{customersWithBalance}</strong></article>
          <article><span>إجمالي المحصل</span><strong>{fmt(customers.reduce((sum, customer) => sum + customer.paid, 0))}</strong></article>
        </div>

        <div className="customer-section-head details">
          <span>Customer records</span>
          <strong>بيانات العملاء</strong>
        </div>

        <div className="customer-grid">
          {filtered.map((customer) => (
            <article className="customer-card" key={customer.key}>
              <div className="customer-card-head">
                <div>
                  <h3>{customer.customer}</h3>
                  <p>{customer.phone} · {customer.governorate}</p>
                </div>
                <Badge type={customer.remaining > 0 ? "partial" : "done"}>
                  {customer.remaining > 0 ? "متبقي" : "مكتمل"}
                </Badge>
              </div>

              <div className="customer-stats vertical">
                <div><span>عدد الأوردرات</span><b>{customer.ordersCount}</b></div>
                <div><span>إجمالي الحساب</span><b>{fmt(customer.total)}</b></div>
                <div><span>المحصل</span><b>{fmt(customer.paid)}</b></div>
                <div><span>المتبقي</span><b>{fmt(customer.remaining)}</b></div>
              </div>

              <div className="customer-latest">
                <span>آخر طلب</span>
                <strong>{customer.latestProduct}</strong>
                <p>{new Date(customer.latestCreatedAt || Date.now()).toLocaleDateString("ar-EG")} · {shipLabel[customer.latestShipping] || customer.latestShipping}</p>
              </div>
              <div className="card-actions">
                <button className="mini-btn icon-btn" onClick={() => onEditCustomer(customer)} type="button"><Pencil size={14} />تعديل</button>
                <button className="mini-btn icon-btn danger-btn" onClick={() => onDeleteCustomer(customer)} type="button"><Trash2 size={14} />حذف</button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function InventoryWorkspace({ products, orders, onAddProduct, onAddStock, onEditProduct, onDeleteProduct }) {
  const [form, setForm] = useState({ name: "", category: "اكسسوارات", cost: "", price: "", qty: "" });
  const [error, setError] = useState("");
  const profit = Number(form.price || 0) - Number(form.cost || 0);
  const margin = Number(form.price || 0) > 0 ? Math.round((profit / Number(form.price)) * 100) : 0;
  const outStockCount = products.filter((product) => product.qty === 0).length;
  const lowStockCount = products.filter((product) => product.qty > 0 && product.qty <= 3).length;
  const activeStockCount = products.filter((product) => product.qty > 3).length;
  const soldUnits = orders.reduce((sum, order) => sum + Number(order.qty || 0), 0);

  function submit(event) {
    event.preventDefault();
    if (!form.name.trim()) {
      setError("اكتب اسم المنتج الأول");
      return;
    }
    if (Number(form.price) <= 0) {
      setError("سعر البيع لازم يكون أكبر من صفر");
      return;
    }
    onAddProduct({ ...form, name: form.name.trim(), cost: Number(form.cost || 0), price: Number(form.price), qty: Number(form.qty || 0) });
    setError("");
    setForm({ name: "", category: "اكسسوارات", cost: "", price: "", qty: "" });
  }

  return (
    <section className="workspace">
      <WorkspaceHead eyebrow="Inventory" title="إدارة المخزون" />
      <div className="workspace-card">
        <form className="inline-form inventory-form" onSubmit={submit}>
          <input value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setError(""); }} placeholder="اسم المنتج" />
          <input value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} placeholder="سعر الشراء" min="0" type="number" />
          <input value={form.price} onChange={(e) => { setForm({ ...form, price: e.target.value }); setError(""); }} placeholder="سعر البيع" min="0" type="number" />
          <input value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} placeholder="الكمية" min="0" type="number" />
          <button className="solid-btn" type="submit">إضافة</button>
        </form>
        {error && <p className="form-error">{error}</p>}
        <div className="profit-preview-clean"><span><b>{fmt(profit)}</b> ربح الوحدة</span><span><b>{margin}%</b> هامش الربح</span></div>

        <div className="inventory-section-head">
          <span>Inventory overview</span>
          <strong>تحليل سريع</strong>
        </div>

        <div className="inventory-summary">
          <article><span>إجمالي المنتجات</span><strong>{products.length}</strong></article>
          <article><span>متاح</span><strong>{activeStockCount}</strong></article>
          <article><span>منخفض</span><strong>{lowStockCount}</strong></article>
          <article><span>نفد</span><strong>{outStockCount}</strong></article>
          <article><span>إجمالي المباع</span><strong>{soldUnits}</strong></article>
        </div>

        <div className="inventory-section-head details">
          <span>Stock records</span>
          <strong>بيانات المخزون</strong>
        </div>

        <div className="inventory-grid">
          {products.map((product) => {
            const sold = orders.filter((order) => order.productId === product.id).reduce((sum, order) => sum + order.qty, 0);
            return (
              <article className="inventory-item" key={product.id}>
                <div className="inventory-item-head">
                  <div>
                    <h3>{product.name}</h3>
                    <p>{product.category}</p>
                  </div>
                  <Badge type={product.qty === 0 ? "new" : product.qty <= 3 ? "deposit" : "done"}>{product.qty === 0 ? "نفد" : product.qty <= 3 ? "منخفض" : "متاح"}</Badge>
                </div>

                <div className="inventory-stats">
                  <div><span>سعر البيع</span><b>{fmt(product.price)}</b></div>
                  <div><span>سعر الشراء</span><b>{fmt(product.cost)}</b></div>
                  <div><span>المتاح</span><b>{product.qty}</b></div>
                  <div><span>المباع</span><b>{sold}</b></div>
                </div>

                <div className="inventory-progress">
                  <div className="stock-line"><span style={{ width: `${Math.min(100, Math.max(5, product.qty * 8))}%` }} /></div>
                  <button className="mini-btn" onClick={() => onAddStock(product.id, 1)} type="button">+1</button>
                </div>

                <div className="card-actions">
                  <button className="mini-btn icon-btn" onClick={() => onEditProduct(product)} type="button"><Pencil size={14} />تعديل</button>
                  <button className="mini-btn icon-btn danger-btn" onClick={() => onDeleteProduct(product)} type="button"><Trash2 size={14} />حذف</button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CustomerEditorModal({ customer, onClose, onSubmit }) {
  const [form, setForm] = useState({
    customer: customer.customer,
    phone: customer.phone,
    governorate: customer.governorate,
  });

  function submit(event) {
    event.preventDefault();
    if (!form.customer.trim()) return;
    onSubmit({
      previousCustomer: customer.customer,
      previousPhone: customer.phone,
      customer: form.customer.trim(),
      phone: form.phone.trim(),
      governorate: form.governorate,
    });
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal-panel compact-modal" onSubmit={submit}>
        <header className="modal-head">
          <div><p>Customers</p><h2>تعديل العميل</h2></div>
          <button type="button" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </header>
        <div className="form-grid two">
          <label>اسم العميل<input value={form.customer} onChange={(e) => setForm((current) => ({ ...current, customer: e.target.value }))} required /></label>
          <label>رقم التليفون<input value={form.phone} onChange={(e) => setForm((current) => ({ ...current, phone: e.target.value }))} /></label>
        </div>
        <label>المحافظة<SelectMenu onChange={(nextValue) => setForm((current) => ({ ...current, governorate: nextValue }))} options={governorateOptions} value={form.governorate} /></label>
        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={onClose}>إلغاء</button>
          <button type="submit" className="solid-btn">حفظ التعديل</button>
        </div>
      </form>
    </div>
  );
}

function ProductEditorModal({ product, onClose, onSubmit }) {
  const [form, setForm] = useState({
    id: product.id,
    name: product.name,
    category: product.category,
    cost: product.cost,
    price: product.price,
    qty: product.qty,
  });

  function submit(event) {
    event.preventDefault();
    if (!form.name.trim() || Number(form.price) <= 0) return;
    onSubmit({
      ...form,
      name: form.name.trim(),
      cost: Number(form.cost || 0),
      price: Number(form.price || 0),
      qty: Number(form.qty || 0),
    });
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal-panel compact-modal" onSubmit={submit}>
        <header className="modal-head">
          <div><p>Inventory</p><h2>تعديل المنتج</h2></div>
          <button type="button" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </header>
        <div className="form-grid two">
          <label>اسم المنتج<input value={form.name} onChange={(e) => setForm((current) => ({ ...current, name: e.target.value }))} required /></label>
          <label>التصنيف<input value={form.category} onChange={(e) => setForm((current) => ({ ...current, category: e.target.value }))} /></label>
        </div>
        <div className="form-grid three">
          <label>سعر الشراء<input min="0" type="number" value={form.cost} onChange={(e) => setForm((current) => ({ ...current, cost: e.target.value }))} /></label>
          <label>سعر البيع<input min="0" type="number" value={form.price} onChange={(e) => setForm((current) => ({ ...current, price: e.target.value }))} required /></label>
          <label>الكمية<input min="0" type="number" value={form.qty} onChange={(e) => setForm((current) => ({ ...current, qty: e.target.value }))} /></label>
        </div>
        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={onClose}>إلغاء</button>
          <button type="submit" className="solid-btn">حفظ التعديل</button>
        </div>
      </form>
    </div>
  );
}

function ConfirmModal({ title, message, onClose, onConfirm }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="modal-panel compact-modal confirm-modal">
        <header className="modal-head">
          <div><p>Confirm</p><h2>{title}</h2></div>
          <button type="button" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </header>
        <p className="confirm-copy">{message}</p>
        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={onClose}>إلغاء</button>
          <button type="button" className="solid-btn danger-solid" onClick={onConfirm}>تأكيد الحذف</button>
        </div>
      </div>
    </div>
  );
}

function AnalyticsWorkspace({ orders, products, metrics }) {
  const revenueSeries = [
    { name: "المبيعات", value: metrics.totalSales, fill: "#d6a63a" },
    { name: "المحصل", value: metrics.collected, fill: "#45b782" },
    { name: "المتبقي", value: metrics.remaining, fill: "#9ba3b1" },
    { name: "الربح", value: metrics.profit, fill: "#8f641d" },
  ];

  const shippingBreakdown = [
    { name: "انتظار", value: orders.filter((order) => order.shipping === "pending").length, fill: "#d6a63a" },
    { name: "جاهز", value: orders.filter((order) => order.shipping === "ready").length, fill: "#f1c76f" },
    { name: "اتشحن", value: orders.filter((order) => order.shipping === "shipped").length, fill: "#59bc8d" },
    { name: "اتسلم", value: orders.filter((order) => order.shipping === "delivered").length, fill: "#8e98a7" },
  ];

  const paymentBreakdown = [
    { name: "جديد", value: orders.filter((order) => getPaymentStatus(order) === "new").length },
    { name: "ديبوزيت", value: orders.filter((order) => getPaymentStatus(order) === "deposit").length },
    { name: "جزئي", value: orders.filter((order) => getPaymentStatus(order) === "partial").length },
    { name: "مكتمل", value: orders.filter((order) => getPaymentStatus(order) === "done").length },
  ];

  const topProducts = products
    .map((product) => {
      const relatedOrders = orders.filter((order) => order.productId === product.id);
      return {
        name: product.name,
        units: relatedOrders.reduce((sum, order) => sum + Number(order.qty || 0), 0),
        revenue: relatedOrders.reduce((sum, order) => sum + Number(order.total || 0), 0),
      };
    })
    .sort((a, b) => b.units - a.units)
    .slice(0, 4);

  const governorateRevenue = Object.entries(
    orders.reduce((map, order) => {
      map[order.governorate] = (map[order.governorate] || 0) + order.total;
      return map;
    }, {}),
  )
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const teamRanking = teamMembers
    .map((member) => {
      const memberOrders = orders.filter((order) => order.responsible === member);
      return {
        name: member,
        orders: memberOrders.length,
        collected: memberOrders.reduce((sum, order) => sum + order.paid, 0),
      };
    })
    .sort((a, b) => b.orders - a.orders);

  return (
    <section className="workspace analytics-workspace">
      <WorkspaceHead eyebrow="Analytics" title="تحليل البيانات" />

      <div className="analytics-summary">
        <article>
          <span>إجمالي الأوردرات</span>
          <strong>{metrics.totalOrders}</strong>
          <p>{metrics.customersCount} عميل · {products.length} منتج</p>
        </article>
        <article>
          <span>نسبة التحصيل</span>
          <strong>{metrics.collectionRate}%</strong>
          <p>{fmt(metrics.collected)} من {fmt(metrics.totalSales)}</p>
        </article>
        <article>
          <span>حالة الشحن</span>
          <strong>{metrics.shipped}</strong>
          <p>اتشحن أو اتسلم · {orders.length - metrics.shipped} لسه مفتوح</p>
        </article>
        <article>
          <span>تنبيهات المخزون</span>
          <strong>{metrics.lowStock.length + metrics.outStock.length}</strong>
          <p>{metrics.outStock.length} نفد · {metrics.lowStock.length} منخفض</p>
        </article>
      </div>

      <div className="analytics-grid analytics-grid-recharts">
        <article className="workspace-card chart-card glass wide">
          <div className="chart-head">
            <div><span>Revenue snapshot</span><h3>ملخص المبيعات والتحصيل</h3></div>
          </div>
          <div className="chart-shell tall">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueSeries} barCategoryGap={26}>
                <CartesianGrid stroke="rgba(148, 148, 148, 0.14)" vertical={false} />
                <XAxis axisLine={false} dataKey="name" tickLine={false} />
                <YAxis axisLine={false} tickFormatter={(value) => `${Math.round(value / 1000)}k`} tickLine={false} />
                <Tooltip
                  contentStyle={{ border: "none", borderRadius: 16, boxShadow: "0 18px 34px rgba(10,10,10,.14)" }}
                  cursor={{ fill: "rgba(214, 166, 58, 0.08)" }}
                  formatter={(value) => [`${fmt(value)} EGP`, "القيمة"]}
                  labelStyle={{ color: "#111" }}
                />
                <Bar dataKey="value" radius={[16, 16, 8, 8]}>
                  {revenueSeries.map((entry) => (
                    <Cell fill={entry.fill} key={entry.name} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="workspace-card chart-card glass">
          <div className="chart-head">
            <div><span>Shipping status</span><h3>توزيع الشحن</h3></div>
          </div>
          <div className="pie-chart-layout">
            <div className="chart-shell donut-shell">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={shippingBreakdown} dataKey="value" innerRadius={48} outerRadius={80} paddingAngle={3}>
                    {shippingBreakdown.map((entry) => (
                      <Cell fill={entry.fill} key={entry.name} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ border: "none", borderRadius: 16, boxShadow: "0 18px 34px rgba(10,10,10,.14)" }}
                    formatter={(value) => [`${value}`, "أوردر"]}
                    labelStyle={{ color: "#111" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="donut-center-copy">
              <strong>{metrics.shipped}</strong>
              <span>شحن مكتمل</span>
            </div>
            <div className="legend-list">
              {shippingBreakdown.map((item) => (
                <div key={item.name}>
                  <span>{item.name}</span>
                  <b>{item.value}</b>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="workspace-card chart-card glass">
          <div className="chart-head">
            <div><span>Payment health</span><h3>حالة الدفع</h3></div>
          </div>
          <div className="chart-shell medium">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paymentBreakdown} layout="vertical" margin={{ top: 6, right: 10, left: 6, bottom: 6 }}>
                <CartesianGrid horizontal={false} stroke="rgba(148, 148, 148, 0.12)" />
                <XAxis axisLine={false} tickLine={false} type="number" />
                <YAxis axisLine={false} dataKey="name" tickLine={false} type="category" width={72} />
                <Tooltip
                  contentStyle={{ border: "none", borderRadius: 16, boxShadow: "0 18px 34px rgba(10,10,10,.14)" }}
                  formatter={(value) => [`${value}`, "أوردر"]}
                  labelStyle={{ color: "#111" }}
                />
                <Bar dataKey="value" fill="#d6a63a" radius={[0, 12, 12, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="workspace-card chart-card glass">
          <div className="chart-head">
            <div><span>Top products</span><h3>المنتجات الأعلى حركة</h3></div>
          </div>
          <div className="rank-list">
            {topProducts.map((item, index) => (
              <div key={item.name}>
                <em>0{index + 1}</em>
                <div><strong>{item.name}</strong><span>{item.units} قطعة · {fmt(item.revenue)} EGP</span></div>
              </div>
            ))}
          </div>
        </article>

        <article className="workspace-card chart-card glass">
          <div className="chart-head">
            <div><span>Area demand</span><h3>أقوى المحافظات</h3></div>
          </div>
          <div className="chart-shell medium">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={governorateRevenue} layout="vertical" margin={{ top: 6, right: 10, left: 6, bottom: 6 }}>
                <CartesianGrid horizontal={false} stroke="rgba(148, 148, 148, 0.12)" />
                <XAxis axisLine={false} tickFormatter={(value) => `${Math.round(value / 1000)}k`} tickLine={false} type="number" />
                <YAxis axisLine={false} dataKey="name" tickLine={false} type="category" width={82} />
                <Tooltip
                  contentStyle={{ border: "none", borderRadius: 16, boxShadow: "0 18px 34px rgba(10,10,10,.14)" }}
                  formatter={(value) => [`${fmt(value)} EGP`, "مبيعات"]}
                  labelStyle={{ color: "#111" }}
                />
                <Bar dataKey="value" fill="#8f641d" radius={[0, 12, 12, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="workspace-card chart-card glass">
          <div className="chart-head">
            <div><span>Team output</span><h3>ترتيب الفريق</h3></div>
          </div>
          <div className="rank-list">
            {teamRanking.map((item, index) => (
              <div key={item.name}>
                <em>0{index + 1}</em>
                <div><strong>{item.name}</strong><span>{item.orders} أوردر · {fmt(item.collected)} EGP محصل</span></div>
              </div>
            ))}
          </div>
        </article>
      </div>

    </section>
  );
}

function TeamWorkspace({ orders }) {
  const rows = teamMembers.map((member) => {
    const list = orders.filter((order) => order.responsible === member);
    return {
      member,
      count: list.length,
      collected: list.reduce((sum, order) => sum + order.paid, 0),
      remaining: list.reduce((sum, order) => sum + order.remaining, 0),
    };
  });

  return (
    <section className="workspace">
      <WorkspaceHead eyebrow="Team" title="تقرير الفريق" />
      <div className="team-grid">
        {rows.map((row) => (
          <article className="team-card" key={row.member}>
            <div className="team-avatar">{row.member[0]}</div>
            <h3>{row.member}</h3>
            <p>{row.count} أوردر</p>
            <div><span>محصل</span><b>{fmt(row.collected)} EGP</b></div>
            <div><span>لازم يتورد</span><b>{fmt(row.remaining)} EGP</b></div>
          </article>
        ))}
      </div>
    </section>
  );
}

function WorkspaceHead({ eyebrow, title, action, onAction }) {
  return (
    <header className="workspace-head">
      <div><p>{eyebrow}</p><h1>{title}</h1></div>
      {action && <button className="solid-btn" onClick={onAction} type="button">{action}</button>}
    </header>
  );
}

function Badge({ children, type }) {
  return <span className={`status-badge ${type}`}>{children}</span>;
}

const shipLabel = {
  pending: "انتظار",
  ready: "جاهز",
  shipped: "اتشحن",
  delivered: "اتسلم",
};

export default App;


