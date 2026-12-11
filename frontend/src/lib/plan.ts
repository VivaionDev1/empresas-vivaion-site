/**
 * Shared client state for the "Plano da equipe" experience.
 * The plan lives in localStorage (same key as the former cart, so nothing is lost)
 * and every page listens to `vivaion:cart-updated` to stay in sync.
 * Prices here are informative previews; the backend remains the source of truth.
 */
export type Product = {
  id: string; slug: string; kind: "pos" | "formacao" | "curso-livre"; title: string; summary: string;
  area: string; audienceLabel: string; audienceRestrictions?: string | null; deliveryMode?: string;
  commercialStage: "available" | "prelaunch" | "closed"; canonicalUrl: string; tags?: string[]; themes?: string[];
  workload?: string | null;
};
export type Price = { productId: string; unitPriceCents: number; priceLabel: string; sourceUrl?: string; validUntil?: string | null };
export type Tier = { minimumSeats: number; discountBps: number };
export type PlanLine = { productId: string; quantity: number };
export type CatalogState = { products: Product[]; byId: Map<string, Product>; prices: Map<string, Price>; baseDiscountBps: number; tiers: Tier[]; pricingAvailable: boolean };

export const PLAN_KEY = "vivaion-empresas-cart-v1";
const LEGACY_KEY = "vivaion-empresas-selection-v1";
export const MAX_UNITS = 50;
export const MAX_LINES = 30;
export const WHATSAPP = "554588042562";

export const kindLabels: Record<string, string> = { pos: "Pós-graduação", formacao: "Formação", "curso-livre": "Curso livre" };
export const modeLabels: Record<string, string> = { recorded: "Gravada", live: "Ao vivo", online: "Online", hybrid: "Híbrida", "in-person": "Presencial" };
export const stageLabels: Record<string, string> = { available: "Disponível", prelaunch: "Pré-lançamento", closed: "Encerrada" };
export const themeLabels: Record<string, string> = {
  "caa-comunicacao": "CAA e Comunicação Multimodal", "linguagem-fala": "Linguagem, Fala e Apraxia",
  "disfagia-alimentacao": "Disfagia e Alimentação", "voz-motricidade": "Voz e Motricidade Orofacial",
  "neurodesenvolvimento-inclusao": "Neurodesenvolvimento e Inclusão", "psicologia-clinica": "Psicologia Clínica e Psicoterapias",
  "saude-mental-dependencias": "Saúde Mental, Dependências e Trabalho", "neurociencias-psicanalise": "Neurociências e Psicanálise",
  "tecnologia-saude-digital": "Tecnologia e Saúde Digital", "oratoria-profissional": "Oratória e Comunicação Profissional",
};
export const professions: Array<{ id: string; label: string; terms: string[] }> = [
  { id: "fono", label: "Fonoaudiologia", terms: ["fono"] },
  { id: "psico", label: "Psicologia", terms: ["psicolog"] },
  { id: "psicoped", label: "Psicopedagogia", terms: ["psicopedagog"] },
  { id: "psicanalise", label: "Psicanálise", terms: ["psicanal"] },
  { id: "saude-mental", label: "Saúde mental", terms: ["saude mental", "saude-mental", "psiquiatr", "dependenc"] },
  { id: "educacao", label: "Educação", terms: ["educa", "escola", "pedagog"] },
];

export const themeLabel = (id: string) => themeLabels[id] ?? id.replaceAll("-", " ").replace(/^./, (l) => l.toUpperCase());
export const normalize = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const money = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: cents % 100 ? 2 : 0 });
export const percent = (bps: number) => `${(bps / 100).toLocaleString("pt-BR")}%`;
export const courseUrl = (p: Pick<Product, "kind" | "slug">) => `/cursos/${p.kind}/${p.slug}/`;
export const whatsappUrl = (text: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

export function searchText(p: Product) {
  return normalize([p.title, p.area, p.summary, p.audienceLabel, p.audienceRestrictions ?? "", kindLabels[p.kind] ?? "", ...(p.tags ?? []), ...(p.themes ?? []).map(themeLabel)].join(" "));
}
export function matchesProfession(p: Product, professionId: string) {
  const profession = professions.find((item) => item.id === professionId);
  if (!profession) return true;
  const text = normalize([p.audienceLabel, p.audienceRestrictions ?? "", p.area, p.title, ...(p.tags ?? []), ...(p.themes ?? [])].join(" "));
  return profession.terms.some((term) => text.includes(term));
}

/* ---------- plan storage ---------- */
export function readPlan(): PlanLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(PLAN_KEY) ?? localStorage.getItem(LEGACY_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>(); const lines: PlanLine[] = []; let remaining = MAX_UNITS;
    for (const row of raw) {
      if (!row || typeof row.productId !== "string" || !Number.isInteger(row.quantity) || row.quantity < 1 || seen.has(row.productId) || remaining < 1) continue;
      const quantity = Math.min(MAX_UNITS, row.quantity, remaining);
      lines.push({ productId: row.productId, quantity }); seen.add(row.productId); remaining -= quantity;
      if (lines.length === MAX_LINES) break;
    }
    return lines;
  } catch { return []; }
}
export function writePlan(lines: PlanLine[]) {
  localStorage.setItem(PLAN_KEY, JSON.stringify(lines.filter((l) => l.quantity > 0)));
  localStorage.removeItem(LEGACY_KEY);
  window.dispatchEvent(new CustomEvent("vivaion:cart-updated"));
}
export const planUnits = (lines = readPlan()) => lines.reduce((sum, l) => sum + l.quantity, 0);
export const quantityOf = (id: string, lines = readPlan()) => lines.find((l) => l.productId === id)?.quantity ?? 0;

/** Sets an absolute quantity, respecting the global unit cap. Returns the quantity actually stored. */
export function setQuantity(id: string, quantity: number): number {
  const lines = readPlan();
  const others = lines.filter((l) => l.productId !== id);
  const room = MAX_UNITS - planUnits(others);
  const next = Math.max(0, Math.min(quantity, room, MAX_UNITS));
  if (next > 0 && !lines.some((l) => l.productId === id) && lines.length >= MAX_LINES) return 0;
  const updated = lines.some((l) => l.productId === id)
    ? lines.map((l) => (l.productId === id ? { ...l, quantity: next } : l))
    : [...lines, { productId: id, quantity: next }];
  writePlan(updated);
  return next;
}
export const onPlanChange = (fn: () => void) => {
  window.addEventListener("vivaion:cart-updated", fn);
  window.addEventListener("storage", (e) => { if (!e.key || e.key === PLAN_KEY) fn(); });
};

/* ---------- discounts ---------- */
export function discountFor(units: number, state: Pick<CatalogState, "baseDiscountBps" | "tiers">) {
  if (units <= 0) return 0;
  return Math.max(state.baseDiscountBps, ...state.tiers.filter((t) => units >= t.minimumSeats).map((t) => t.discountBps));
}
export function nextTier(units: number, tiers: Tier[]) {
  return [...tiers].sort((a, b) => a.minimumSeats - b.minimumSeats).find((t) => t.minimumSeats > units);
}
/** Ladder used by meters: base step (1 seat) followed by the configured tiers. */
export function ladder(state: Pick<CatalogState, "baseDiscountBps" | "tiers">): Tier[] {
  const tiers = [...state.tiers].sort((a, b) => a.minimumSeats - b.minimumSeats);
  return state.baseDiscountBps > 0 && !tiers.some((t) => t.minimumSeats === 1) ? [{ minimumSeats: 1, discountBps: state.baseDiscountBps }, ...tiers] : tiers;
}
export function planTotals(lines: PlanLine[], state: CatalogState) {
  const priced = lines.filter((l) => state.prices.has(l.productId));
  const units = planUnits(priced);
  const subtotal = priced.reduce((sum, l) => sum + state.prices.get(l.productId)!.unitPriceCents * l.quantity, 0);
  const discountBps = discountFor(units, state);
  const total = priced.reduce((sum, l) => sum + Math.round(state.prices.get(l.productId)!.unitPriceCents * (10000 - discountBps) / 10000) * l.quantity, 0);
  return { units, subtotal, discountBps, total, savings: subtotal - total };
}

/* ---------- catalog loading (one request per page) ---------- */
let cache: Promise<CatalogState> | undefined;
export function loadCatalog(): Promise<CatalogState> {
  cache ??= (async () => {
    const [catalogResponse, pricingResponse] = await Promise.all([
      fetch("/api/catalog", { headers: { Accept: "application/json" } }),
      fetch("/api/commercial/catalog", { headers: { Accept: "application/json" } }).catch(() => undefined),
    ]);
    if (!catalogResponse.ok) throw new Error("catalog_unavailable");
    const catalog = await catalogResponse.json();
    const products: Product[] = (Array.isArray(catalog?.products) ? catalog.products : []).filter(
      (p: unknown): p is Product => !!p && typeof p === "object" && typeof (p as Product).title === "string" && typeof (p as Product).id === "string");
    const prices = new Map<string, Price>(); let baseDiscountBps = 0; let tiers: Tier[] = []; let pricingAvailable = false;
    if (pricingResponse?.ok) {
      const pricing = await pricingResponse.json();
      for (const row of pricing.products ?? []) prices.set(row.productId, row);
      baseDiscountBps = Number(pricing.policy?.baseDiscountBps ?? 0); tiers = Array.isArray(pricing.policy?.tiers) ? pricing.policy.tiers : [];
      pricingAvailable = prices.size > 0;
    }
    return { products, byId: new Map(products.map((p) => [p.id, p])), prices, baseDiscountBps, tiers, pricingAvailable };
  })();
  return cache;
}

/* ---------- small DOM helper ---------- */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> & { class?: string; data?: Record<string, string>; attrs?: Record<string, string> } = {}, ...children: Array<Node | string | null | undefined | false>) {
  const node = document.createElement(tag);
  const { class: className, data, attrs, ...rest } = props as Record<string, unknown> & { class?: string; data?: Record<string, string>; attrs?: Record<string, string> };
  if (className) node.className = className;
  Object.assign(node, rest);
  for (const [k, v] of Object.entries(data ?? {})) node.dataset[k] = v;
  for (const [k, v] of Object.entries(attrs ?? {})) node.setAttribute(k, v);
  for (const child of children) if (child !== null && child !== undefined && child !== false) node.append(child);
  return node;
}

/** Accessible −/+ seat stepper bound to the plan. */
export function seatStepper(product: Product, state: CatalogState, opts: { compact?: boolean } = {}) {
  const wrap = el("div", { class: "seat-stepper" + (opts.compact ? " seat-stepper--compact" : ""), attrs: { role: "group", "aria-label": `Vagas para ${product.title}` } });
  const minus = el("button", { type: "button", class: "seat-stepper__btn", textContent: "−", attrs: { "aria-label": `Remover uma vaga de ${product.title}` } });
  const value = el("output", { class: "seat-stepper__value", attrs: { "aria-live": "polite" } });
  const plus = el("button", { type: "button", class: "seat-stepper__btn seat-stepper__btn--plus", textContent: "+", attrs: { "aria-label": `Adicionar uma vaga de ${product.title}` } });
  const add = el("button", { type: "button", class: "seat-stepper__add", attrs: { "aria-label": `Adicionar ${product.title} ao plano` } }, el("span", { textContent: "Adicionar ao plano" }), el("b", { textContent: "+", attrs: { "aria-hidden": "true" } }));
  const sync = () => {
    const q = quantityOf(product.id);
    wrap.classList.toggle("is-empty", q === 0);
    value.textContent = `${q} ${q === 1 ? "vaga" : "vagas"}`;
    plus.disabled = planUnits() >= MAX_UNITS;
  };
  const bump = (delta: number) => {
    const before = quantityOf(product.id);
    const after = setQuantity(product.id, before + delta);
    if (delta > 0 && after === before) toast("O plano comporta até 50 vagas por proposta. Fale com a equipe para turmas maiores.");
    wrap.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
  };
  minus.addEventListener("click", () => bump(-1)); plus.addEventListener("click", () => bump(1)); add.addEventListener("click", () => bump(1));
  wrap.append(add, minus, value, plus); sync(); onPlanChange(sync);
  if (!state.prices.has(product.id)) { add.disabled = true; add.firstElementChild!.textContent = "Preço sob consulta"; }
  return wrap;
}

export function toast(message: string) {
  let host = document.querySelector<HTMLElement>(".toast-host");
  if (!host) { host = el("div", { class: "toast-host", attrs: { role: "status", "aria-live": "polite" } }); document.body.append(host); }
  const node = el("div", { class: "toast", textContent: message });
  host.append(node); setTimeout(() => node.classList.add("is-leaving"), 3200); setTimeout(() => node.remove(), 3600);
}
