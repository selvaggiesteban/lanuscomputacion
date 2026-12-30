import { useState, useEffect, useCallback } from "react";
import { getCart, removeFromCart, updateQuantity, getCartTotal, clearCart } from "../../lib/cart";
import type { CartItem } from "../../lib/cart";

const WA_NUMBER = "5491153323937";
const TRANSFER = {
  titular: "Esteban Selvaggi",
  cvu: "0000077200132500365889",
  alias: "SELVAGGIESTEAAG.PF",
  cuit: "20-43310259-3",
};

const ACID_KEY = "lanuscom-acid";

function getAcid(): string {
  try {
    let a = localStorage.getItem(ACID_KEY);
    if (!a) {
      a = crypto.randomUUID();
      localStorage.setItem(ACID_KEY, a);
    }
    return a;
  } catch {
    return "";
  }
}

export default function CartContent() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState("");
  const [customer, setCustomer] = useState({ name: "", email: "", phone: "", address: "" });
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState<{ totalDiscount: number; couponId: string; code: string } | null>(null);
  const [couponError, setCouponError] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [payStep, setPayStep] = useState<"form" | "methods" | "done">("form");
  const [orderResult, setOrderResult] = useState<{ orderId: string; method: string; waUrl: string } | null>(null);
  const [shippingCost, setShippingCost] = useState(17000);

  const refresh = useCallback(() => setItems([...getCart()]), []);

  useEffect(() => {
    refresh();
    window.addEventListener("cart-update", refresh);
    return () => window.removeEventListener("cart-update", refresh);
  }, [refresh]);

  useEffect(() => {
    fetch("/api/config").then(r => r.json()).then(d => {
      if (typeof d?.shipping_cost === "number") setShippingCost(d.shipping_cost);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (d?.user?.email) {
          setCustomer(c => ({
            ...c,
            email: c.email || d.user.email,
            name: c.name || d.user.name || "",
          }));
        }
      })
      .catch(() => {});
  }, []);

  const sendAbandoned = useCallback(
    (orderId?: string) => {
      try {
        const cart = getCart();
        if (!orderId && cart.length === 0) return;
        const payload = {
          session_id: getAcid(),
          items: cart.map((i) => ({
            product_id: i.product_id,
            title: i.title,
            quantity: i.quantity,
            price: i.promo_price ?? i.price,
          })),
          customer: {
            name: customer.name,
            email: customer.email,
            phone: customer.phone,
            address: customer.address,
          },
          page: window.location.pathname,
          order_id: orderId ?? null,
        };
        const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
        if (typeof navigator.sendBeacon === "function" && navigator.sendBeacon("/api/track/abandoned", blob)) {
          return;
        }
        void fetch("/api/track/abandoned", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          keepalive: true,
        });
      } catch {
        // El tracking de carritos nunca debe romper el checkout.
      }
    },
    [customer]
  );

  useEffect(() => {
    const hasData =
      items.length > 0 ||
      Boolean(customer.name || customer.email || customer.phone || customer.address);
    if (!hasData) return;
    const t = setTimeout(() => sendAbandoned(), 4000);
    return () => clearTimeout(t);
  }, [items, customer, sendAbandoned]);

  const handleRemove = (id: string) => {
    removeFromCart(id);
    refresh();
  };

  const handleQty = (id: string, qty: number) => {
    updateQuantity(id, qty);
    refresh();
  };

  const subtotal = items.reduce((s, i) => (i.promo_price ?? i.price) * i.quantity + s, 0);
  const discount = couponDiscount?.totalDiscount ?? 0;
  const total = subtotal - discount + shippingCost;

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setApplyingCoupon(true);
    setCouponError("");
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponCode.trim(),
          cartTotal: subtotal,
          items: items.map(i => ({
            productId: i.product_id,
            categoryId: i.category_id ?? "",
            price: i.promo_price ?? i.price,
          })),
        }),
      });
      const data = await res.json();
      if (!data.valid) {
        setCouponError(data.error);
        setCouponDiscount(null);
      } else {
        setCouponDiscount({
          totalDiscount: data.totalDiscount,
          couponId: data.couponId,
          code: data.code,
        });
      }
    } catch {
      setCouponError("Error al validar cupón");
    }
    setApplyingCoupon(false);
  };

  const handleContinue = () => {
    if (!customer.name || !customer.email) {
      setError("Completá nombre y email");
      return;
    }
    setError("");
    setPayStep("methods");
  };

  const handleOrder = async (method: "transferencia" | "efectivo") => {
    // Analytics (PostHog): inicio de checkout con los ítems del carrito.
    const ph = (window as unknown as { posthog?: { capture: (e: string, p?: Record<string, unknown>) => void } }).posthog;
    ph?.capture("checkout_started", {
      method,
      items: items.length,
      total: items.reduce((acc, i) => acc + (i.promo_price ?? i.price) * i.quantity, 0),
    });
    setCheckingOut(true);
    setError("");
    try {
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map(i => ({
            product_id: i.product_id,
            quantity: i.quantity,
            promo_price: i.promo_price ?? i.price,
          })),
          customer,
          payment_method: method,
          coupon_id: couponDiscount?.couponId ?? null,
          abandoned_session_id: getAcid(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al procesar");

      sendAbandoned(data.order_id);
      const resumen = items.map(i => `${i.title} x${i.quantity}`).join(", ");
      const msg = method === "transferencia"
        ? `Hola! Registré el pedido #${data.order_id.slice(0, 8)} por TRANSFERENCIA. Productos: ${resumen}. Total: $${total.toLocaleString("es-AR", { minimumFractionDigits: 2 })}. Ya te envío el comprobante.`
        : `Hola! Quiero coordinar el pedido #${data.order_id.slice(0, 8)} (pago en EFECTIVO). Productos: ${resumen}. Total: $${total.toLocaleString("es-AR", { minimumFractionDigits: 2 })}.`;
      setOrderResult({
        orderId: data.order_id,
        method,
        waUrl: `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`,
      });
      clearCart();
      setPayStep("done");
    } catch (e: any) {
      setError(e.message);
    }
    setCheckingOut(false);
  };

  if (items.length === 0 && payStep !== "done") {
    return (
      <div className="bg-white rounded shadow-card p-8 text-center text-ml-text-muted">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" className="mx-auto mb-4 opacity-30">
          <circle cx="9" cy="21" r="1" />
          <circle cx="20" cy="21" r="1" />
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
        </svg>
        <p className="text-lg font-medium text-ml-text mb-2">Tu carrito está vacío</p>
        <p className="text-sm mb-6">Agregá productos para empezar a comprar</p>
        <a href="/" className="ml-btn-primary inline-block">Ver productos</a>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <div className="bg-white rounded shadow-card">
          {items.map((item, i) => (
            <div className={`flex gap-4 p-4 ${i < items.length - 1 ? "border-b" : ""}`}>
              <a href={`/producto/${item.slug}`} className="w-20 h-20 flex-shrink-0 bg-ml-bg rounded overflow-hidden">
                {item.thumbnail ? (
                  <img src={item.thumbnail} alt={item.title} className="w-full h-full object-contain" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-ml-text-muted text-xs">Sin img</div>
                )}
              </a>
              <div className="flex-1 min-w-0">
                <a href={`/producto/${item.slug}`} className="text-sm text-ml-text hover:text-ml-blue line-clamp-2 mb-1">{item.title}</a>
                <div className="flex items-center gap-2">
                  {item.promo_price && item.promo_price < item.price && (
                    <span className="text-xs text-ml-text-muted line-through">${item.price.toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span>
                  )}
                  <p className={`text-base font-semibold ${item.promo_price && item.promo_price < item.price ? 'text-red-600' : 'text-ml-text'}`}>
                    ${(item.promo_price ?? item.price).toLocaleString("es-AR", { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <div className="flex items-center border rounded text-sm">
                    <button onClick={() => handleQty(item.product_id, item.quantity - 1)} className="px-2 py-1 hover:bg-ml-bg" disabled={item.quantity <= 1}>-</button>
                    <span className="px-3 py-1 border-x font-medium">{item.quantity}</span>
                    <button onClick={() => handleQty(item.product_id, item.quantity + 1)} className="px-2 py-1 hover:bg-ml-bg">+</button>
                  </div>
                  <button onClick={() => handleRemove(item.product_id)} className="text-xs text-ml-text-muted hover:text-red-500 transition-colors">
                    Eliminar
                  </button>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-semibold text-ml-text">${((item.promo_price ?? item.price) * item.quantity).toLocaleString("es-AR", { minimumFractionDigits: 2 })}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="bg-white rounded shadow-card p-4 sticky top-20">
          <h3 className="text-sm font-medium text-ml-text mb-3">Resumen</h3>
          <div className="space-y-2 text-sm mb-4">
            <div className="flex justify-between">
              <span className="text-ml-text-muted">Productos ({items.reduce((s, i) => s + i.quantity, 0)})</span>
              <span className="font-medium">${subtotal.toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Descuento ({couponDiscount?.code})</span>
                <span className="font-medium">-${discount.toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-ml-text-muted">Envío</span>
              <span className="font-medium">${shippingCost.toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between border-t pt-2">
              <span className="font-semibold text-ml-text">Total</span>
              <span className="font-bold text-lg text-ml-text">${total.toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-xs text-ml-text-muted mb-1">Cupón de descuento</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Código"
                value={couponCode}
                onChange={e => setCouponCode((e.target as HTMLInputElement).value.toUpperCase())}
                className="ml-input flex-1 text-sm font-mono uppercase"
              />
              <button onClick={handleApplyCoupon} disabled={applyingCoupon} className="ml-btn-secondary text-sm px-3">
                {applyingCoupon ? "..." : "Aplicar"}
              </button>
            </div>
            {couponError && <p className="text-xs text-red-500 mt-1">{couponError}</p>}
            {couponDiscount && (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-green-600 font-medium">✓ Cupón {couponDiscount.code} aplicado</span>
                <button onClick={() => { setCouponDiscount(null); setCouponCode(""); }} className="text-xs text-ml-text-muted hover:text-red-500">Quitar</button>
              </div>
            )}
          </div>

          <div className="space-y-2 mb-4">
            <input type="text" placeholder="Nombre completo *" value={customer.name} onChange={e => setCustomer(p => ({ ...p, name: (e.target as HTMLInputElement).value }))} className="ml-input w-full text-sm" />
            <input type="email" placeholder="Email *" value={customer.email} onChange={e => setCustomer(p => ({ ...p, email: (e.target as HTMLInputElement).value }))} className="ml-input w-full text-sm" />
            <input type="tel" placeholder="Teléfono" value={customer.phone} onChange={e => setCustomer(p => ({ ...p, phone: (e.target as HTMLInputElement).value }))} className="ml-input w-full text-sm" />
            <input type="text" placeholder="Dirección" value={customer.address} onChange={e => setCustomer(p => ({ ...p, address: (e.target as HTMLInputElement).value }))} className="ml-input w-full text-sm" />
            <p className="text-xs text-ml-text-muted">
              Envío: coordinamos el envío con vos por WhatsApp. Llega en 3 días hábiles una vez despachado.
              <a href="/politicas-de-envios-y-devoluciones" className="ml-link ml-1">Ver políticas</a>
            </p>
          </div>

          {error && <p className="text-xs text-red-500 mb-2">{error}</p>}

          {payStep === "form" && (
            <button onClick={handleContinue} className="ml-btn-primary w-full text-sm py-3">
              Pagar
            </button>
          )}

          {payStep === "methods" && (
            <div className="space-y-2">
              <p className="text-xs text-ml-text-muted">Elegí cómo querés pagar:</p>
              <button onClick={() => handleOrder("transferencia")} disabled={checkingOut} className="w-full text-left border rounded p-3 hover:border-ml-blue transition-colors">
                <p className="text-sm font-medium text-ml-text">{checkingOut ? "Procesando..." : "Transferencia bancaria"}</p>
                <p className="text-xs text-ml-text-muted">Transferís y nos mandás el comprobante por WhatsApp</p>
              </button>
              <button onClick={() => handleOrder("efectivo")} disabled={checkingOut} className="w-full text-left border rounded p-3 hover:border-ml-blue transition-colors">
                <p className="text-sm font-medium text-ml-text">{checkingOut ? "Procesando..." : "Efectivo"}</p>
                <p className="text-xs text-ml-text-muted">Pagás en efectivo al recibir el producto</p>
              </button>
              <button onClick={() => setPayStep("form")} className="text-xs text-ml-blue hover:underline">← Volver</button>
            </div>
          )}

          {payStep === "done" && orderResult && (
            <div className="border rounded p-4 space-y-3">
              <p className="text-sm font-medium text-green-600">✓ Pedido registrado</p>
              <p className="text-xs text-ml-text-muted">Pedido #{orderResult.orderId.slice(0, 8)}</p>
              {orderResult.method === "transferencia" ? (
                <div className="bg-ml-bg rounded p-3 text-xs text-ml-text-secondary space-y-1">
                  <p><strong>Titular:</strong> {TRANSFER.titular}</p>
                  <p><strong>CVU:</strong> {TRANSFER.cvu}</p>
                  <p><strong>Alias:</strong> {TRANSFER.alias}</p>
                  <p><strong>CUIT:</strong> {TRANSFER.cuit}</p>
                </div>
              ) : (
                <p className="text-xs text-ml-text-secondary">Nos comunicamos para coordinar la entrega y el pago en efectivo.</p>
              )}
              <a href={orderResult.waUrl} target="_blank" rel="noopener" className="block text-center bg-[#25D366] hover:bg-[#20ba5a] text-white text-sm font-bold py-2.5 rounded-lg transition-colors">
                {orderResult.method === "transferencia" ? "Enviar comprobante por WhatsApp" : "Coordinar por WhatsApp"}
              </a>
            </div>
          )}

          {payStep !== "done" && (
            <div className="bg-ml-bg rounded p-3 text-xs text-ml-text-secondary space-y-1 mt-3">
              <p className="font-medium text-ml-text">O transferencia bancaria</p>
              <p><strong>Titular:</strong> Esteban Selvaggi</p>
              <p><strong>CVU:</strong> 0000077200132500365889</p>
              <p><strong>Alias:</strong> SELVAGGIESTEAAG.PF</p>
              <p><strong>CUIT:</strong> 20-43310259-3</p>
              <p className="text-ml-text-muted">Enviá el comprobante por WhatsApp</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
