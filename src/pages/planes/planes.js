import '../../styles/main.css';
import '../../styles/animations.css';

import * as CursorGlow from '../../components/CursorGlow/CursorGlow.js';
import * as Header from '../../components/Header/Header.js';
import * as Footer from '../../components/Footer/Footer.js';
import * as Modals from '../../components/Modals/Modals.js';
import * as WhatsAppButton from '../../components/WhatsAppButton/WhatsAppButton.js';

import { setLanguage, initLanguage, getCurrentLang } from '../../utils/i18nManager.js';
import { registerLazyModalHandlers } from '../../utils/lazyModals.js';
import { getAuthToken, getCurrentUser } from '../../utils/authManager.js';

const CART_KEY = 'synor_cart_items';

const FALLBACK_PLANS = [
  {
    id: 'transcripciones-pro',
    name: 'Plan Transcripciones Pro (Mensual)',
    category: 'Herramientas IA',
    priceCop: 49900,
    period: 'mes',
    features: [
      'Hasta 30 transcripciones mensuales (video o audio hasta 50 min)',
      'Prioridad en cola de procesamiento GPU',
      'Extracción de audio y corte sin límites',
    ],
  },
  {
    id: 'intake-suite-diagnostico',
    name: 'InTake Suite · Implementación Inicial',
    category: 'Broadcast & TV',
    priceCop: 450000,
    period: 'único',
    features: [
      'Diagnóstico y puente de ingesta sobre islas actuales',
      'Automatización de recepción interna y corresponsales',
      'Acompañamiento técnico de puesta en marcha',
    ],
  },
  {
    id: 'mediahub-starter',
    name: 'MediaHub · Licencia Multisede (Mensual)',
    category: 'Gestión Empresarial',
    priceCop: 290000,
    period: 'mes',
    features: [
      'Hasta 3 sedes o marcas conectadas',
      'Tableros consolidados operativos y financieros',
      'Soporte cercano y capacitación',
    ],
  },
  {
    id: 'nexus-early-pack',
    name: 'NEXUS SYNOR · Acceso Piloto Colombia',
    category: 'Oficina Virtual IA',
    priceCop: 199000,
    period: 'mes',
    features: [
      'Agentes coordinados de operación, admin y finanzas',
      'Configuración guiada para tu empresa digital',
      'Cupo prioritario en el programa piloto',
    ],
  },
];

let plansList = [...FALLBACK_PLANS];

function getApiBase() {
  return (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
}

function formatCop(amount) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount);
}

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart(items) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {}
}

function addToCart(planId) {
  const cart = loadCart();
  if (!cart.includes(planId)) {
    cart.push(planId);
    saveCart(cart);
  }
  renderCart();
}

function removeFromCart(planId) {
  const cart = loadCart().filter((id) => id !== planId);
  saveCart(cart);
  renderCart();
}

function renderPageShell() {
  return `
    <main class="relative z-10 pt-28 pb-20 lg:pt-32 lg:pb-24 tech-grid min-h-screen">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">

        <div class="max-w-3xl">
          <a href="./index.html" class="inline-flex items-center gap-2 font-mono text-xs text-emerald-400 hover:text-emerald-300 transition-colors mb-3">
            ← Volver al inicio
          </a>
          <span class="block font-mono text-xs font-medium tracking-widest text-emerald-400 uppercase">// Planes y Licencias · Wompi Colombia</span>
          <h1 class="font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-white mt-2 tracking-tight">
            Planes y Soluciones SynorCloud
          </h1>
          <p class="text-slate-300/90 mt-3 text-base sm:text-lg leading-relaxed">
            Agrega el plan o solución que necesitas a tu carrito y paga de forma segura con PSE, Nequi, Bancolombia o tarjeta vía <strong>Wompi</strong>.
          </p>
        </div>

        <!-- Resultado de transacción al volver de Wompi -->
        <div id="wompi-tx-result" class="hidden p-5 rounded-2xl border text-sm"></div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          <!-- Catálogo de Planes -->
          <div id="plans-grid" class="lg:col-span-8 grid sm:grid-cols-2 gap-6"></div>

          <!-- Carrito y Checkout Wompi -->
          <aside class="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div class="rounded-2xl bg-obsidian-800 border border-emerald-500/35 p-6 shadow-emerald-subtle space-y-5">
              <div class="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <h2 class="font-display font-bold text-lg text-white">Tu Carrito</h2>
                <span id="cart-count-badge" class="font-mono text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">0</span>
              </div>

              <div id="cart-items-list" class="space-y-3 text-sm"></div>

              <div class="pt-3 border-t border-white/[0.08] flex items-center justify-between">
                <span class="text-sm text-slate-300">Total (COP)</span>
                <span id="cart-total" class="font-display font-bold text-xl text-emerald-400">$ 0</span>
              </div>

              <p id="cart-status" class="hidden font-mono text-xs"></p>

              <button type="button" id="wompi-checkout-btn" class="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-sm transition-all shadow-emerald-subtle cursor-pointer">
                Pagar con Wompi
              </button>
              <p class="font-mono text-[10px] text-slate-400 text-center">
                Pagos procesados por Wompi (Bancolombia · PSE · Nequi · Tarjetas)
              </p>
            </div>

            <!-- Historial de órdenes del usuario -->
            <div id="orders-history-box" class="hidden rounded-2xl bg-obsidian-850 border border-white/10 p-6 space-y-3">
              <h3 class="font-display font-bold text-base text-white">Mis compras y órdenes</h3>
              <div id="orders-history-list" class="space-y-2.5 text-xs"></div>
            </div>
          </aside>

        </div>
      </div>
    </main>
  `;
}

function renderPlans() {
  const grid = document.getElementById('plans-grid');
  if (!grid) return;

  grid.innerHTML = plansList
    .map(
      (plan) => `
      <article class="rounded-2xl bg-obsidian-800 border border-white/10 hover:border-emerald-500/45 p-6 flex flex-col justify-between transition-all">
        <div class="space-y-3">
          <span class="inline-block font-mono text-[10px] px-2.5 py-1 rounded-lg bg-obsidian-950 text-emerald-300 border border-emerald-500/30">${plan.category}</span>
          <h3 class="font-display font-bold text-xl text-white">${plan.name}</h3>
          <div class="flex items-baseline gap-1.5">
            <span class="font-display font-bold text-2xl text-emerald-400">${formatCop(plan.priceCop)}</span>
            <span class="font-mono text-xs text-slate-400">/ ${plan.period}</span>
          </div>
          <ul class="space-y-2 pt-2 text-xs sm:text-sm text-slate-300">
            ${plan.features
              .map(
                (f) => `
                <li class="flex items-start gap-2">
                  <svg class="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M5 13l4 4L19 7"/>
                  </svg>
                  <span>${f}</span>
                </li>`
              )
              .join('')}
          </ul>
        </div>
        <button type="button" data-add-plan="${plan.id}" class="add-plan-btn mt-6 w-full py-2.5 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-obsidian-950 border border-emerald-500/35 font-semibold text-sm transition-all cursor-pointer">
          Agregar al carrito
        </button>
      </article>
    `
    )
    .join('');

  grid.querySelectorAll('.add-plan-btn').forEach((btn) => {
    btn.addEventListener('click', () => addToCart(btn.getAttribute('data-add-plan')));
  });
}

function renderCart() {
  const cartIds = loadCart();
  const listEl = document.getElementById('cart-items-list');
  const badgeEl = document.getElementById('cart-count-badge');
  const totalEl = document.getElementById('cart-total');

  const items = cartIds.map((id) => plansList.find((p) => p.id === id)).filter(Boolean);
  if (badgeEl) badgeEl.textContent = String(items.length);

  const total = items.reduce((sum, item) => sum + item.priceCop, 0);
  if (totalEl) totalEl.textContent = formatCop(total);

  if (!listEl) return;
  if (items.length === 0) {
    listEl.innerHTML = `<p class="text-xs text-slate-400 py-2">No has agregado planes aún.</p>`;
    return;
  }

  listEl.innerHTML = items
    .map(
      (item) => `
      <div class="p-3 rounded-xl bg-obsidian-900 border border-white/10 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <p class="text-xs font-semibold text-white truncate">${item.name}</p>
          <p class="font-mono text-[11px] text-emerald-400">${formatCop(item.priceCop)}</p>
        </div>
        <button type="button" data-remove-plan="${item.id}" class="remove-plan-btn text-xs text-slate-400 hover:text-rose-400 px-2 py-1 cursor-pointer">✕</button>
      </div>
    `
    )
    .join('');

  listEl.querySelectorAll('.remove-plan-btn').forEach((btn) => {
    btn.addEventListener('click', () => removeFromCart(btn.getAttribute('data-remove-plan')));
  });
}

async function loadOrdersHistory() {
  const box = document.getElementById('orders-history-box');
  const list = document.getElementById('orders-history-list');
  const token = getAuthToken();
  const apiBase = getApiBase();

  if (!token || !apiBase || !box || !list) {
    box?.classList.add('hidden');
    return;
  }

  try {
    const res = await fetch(`${apiBase}/api/payments/orders`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const data = await res.json();
    const orders = data.orders || [];
    if (orders.length === 0) {
      box.classList.add('hidden');
      return;
    }

    box.classList.remove('hidden');
    list.innerHTML = orders
      .map((o) => {
        const color =
          o.status === 'APPROVED'
            ? 'text-emerald-300 border-emerald-500/35 bg-emerald-500/15'
            : o.status === 'PENDING'
            ? 'text-amber-300 border-amber-500/35 bg-amber-500/15'
            : 'text-rose-300 border-rose-500/35 bg-rose-500/15';
        return `
          <div class="p-3 rounded-xl bg-obsidian-900 border border-white/10 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-[10px] text-slate-400">${o.reference}</span>
              <span class="font-mono text-[10px] px-2 py-0.5 rounded border ${color}">${o.status}</span>
            </div>
            <p class="font-semibold text-white">${formatCop(o.amountCop)}</p>
          </div>
        `;
      })
      .join('');
  } catch {}
}

async function handleWompiReturn() {
  const params = new URLSearchParams(window.location.search);
  const txId = params.get('id');
  const token = getAuthToken();
  const apiBase = getApiBase();
  const resultEl = document.getElementById('wompi-tx-result');

  if (!txId || !token || !apiBase || !resultEl) return;

  try {
    const res = await fetch(`${apiBase}/api/payments/verify-tx/${encodeURIComponent(txId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) return;

    const approved = data.status === 'APPROVED';
    if (approved) saveCart([]);
    renderCart();

    resultEl.className = approved
      ? 'p-5 rounded-2xl border bg-emerald-500/15 border-emerald-500/40 text-emerald-200 text-sm'
      : 'p-5 rounded-2xl border bg-amber-500/15 border-amber-500/40 text-amber-200 text-sm';
    resultEl.innerHTML = `
      <p class="font-display font-bold text-base text-white">Estado del pago Wompi: ${data.status}</p>
      <p class="font-mono text-xs mt-1">Referencia: ${data.reference} · Monto: ${formatCop(data.amountCop)}</p>
    `;
    resultEl.classList.remove('hidden');
    loadOrdersHistory();
  } catch {}
}

function initCheckout() {
  const checkoutBtn = document.getElementById('wompi-checkout-btn');
  const statusEl = document.getElementById('cart-status');

  checkoutBtn?.addEventListener('click', async () => {
    const itemIds = loadCart();
    if (itemIds.length === 0) {
      statusEl.textContent = 'Agrega al menos un plan al carrito.';
      statusEl.className = 'font-mono text-xs text-amber-300';
      statusEl.classList.remove('hidden');
      return;
    }

    const user = getCurrentUser();
    const token = getAuthToken();
    if (!user || !token) {
      window.openAuthModal?.('login');
      return;
    }

    const apiBase = getApiBase();
    if (!apiBase) {
      statusEl.textContent = 'El servidor de pagos no está conectado en este momento.';
      statusEl.className = 'font-mono text-xs text-amber-300';
      statusEl.classList.remove('hidden');
      return;
    }

    checkoutBtn.disabled = true;
    checkoutBtn.classList.add('opacity-60');
    statusEl.classList.add('hidden');

    try {
      const res = await fetch(`${apiBase}/api/payments/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ itemIds }),
      });
      const data = await res.json();

      if (!res.ok) {
        statusEl.textContent = data.message || data.error || 'Error iniciando pago';
        statusEl.className = 'font-mono text-xs text-amber-300';
        statusEl.classList.remove('hidden');
        return;
      }

      // Redirección oficial al Checkout seguro de Wompi Colombia
      const wompiUrl = new URL('https://checkout.wompi.co/p/');
      wompiUrl.searchParams.set('public-key', data.publicKey);
      wompiUrl.searchParams.set('currency', data.currency);
      wompiUrl.searchParams.set('amount-in-cents', String(data.amountInCents));
      wompiUrl.searchParams.set('reference', data.reference);
      wompiUrl.searchParams.set('signature:integrity', data.signature);
      wompiUrl.searchParams.set('redirect-url', data.redirectUrl);
      if (data.customerEmail) wompiUrl.searchParams.set('customer-data:email', data.customerEmail);
      if (data.customerName) wompiUrl.searchParams.set('customer-data:full-name', data.customerName);

      window.location.href = wompiUrl.toString();
    } catch (err) {
      statusEl.textContent = err.message;
      statusEl.className = 'font-mono text-xs text-rose-300';
      statusEl.classList.remove('hidden');
    } finally {
      checkoutBtn.disabled = false;
      checkoutBtn.classList.remove('opacity-60');
    }
  });
}

async function mountPlanesPage() {
  const appRoot = document.getElementById('app');
  if (!appRoot) return;

  appRoot.innerHTML = [
    CursorGlow.render(),
    Header.render(),
    renderPageShell(),
    Footer.render(),
    Modals.render(),
    WhatsAppButton.render(),
  ].join('\n');

  CursorGlow.init();
  Header.init();
  Modals.init();

  Object.assign(window, {
    setLanguage,
    openProductModal: Modals.openProductModal,
    closeProductModal: Modals.closeProductModal,
    openDiagnosticModal: Modals.openDiagnosticModal,
    closeDiagnosticModal: Modals.closeDiagnosticModal,
    openLegalModal: Modals.openLegalModal,
    closeLegalModal: Modals.closeLegalModal,
    openNewsModal: Modals.openNewsModal,
    closeNewsModal: Modals.closeNewsModal,
  });

  registerLazyModalHandlers();
  initLanguage();

  const apiBase = getApiBase();
  if (apiBase) {
    try {
      const res = await fetch(`${apiBase}/api/payments/plans`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.plans) && data.plans.length > 0) plansList = data.plans;
      }
    } catch {}
  }

  renderPlans();
  renderCart();
  initCheckout();
  loadOrdersHistory();
  handleWompiReturn();

  window.addEventListener('synor:authchange', () => {
    loadOrdersHistory();
  });
}

mountPlanesPage();
