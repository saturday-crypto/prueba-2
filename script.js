document.documentElement.classList.add("js-enabled");

/* =========================================================
   Humo (canvas): partículas suaves que suben y se desvanecen
   ========================================================= */
function createSmoke(canvas, o = {}) {
  const ctx = canvas.getContext("2d");
  const cfg = Object.assign({ rate: 1, alpha: .35, size: 1, speed: 1, tint: [214, 208, 235], source: "bottom" }, o);
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 128;
  const sg = sprite.getContext("2d");
  const grad = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, `rgba(${cfg.tint},1)`);
  grad.addColorStop(.45, `rgba(${cfg.tint},.45)`);
  grad.addColorStop(1, `rgba(${cfg.tint},0)`);
  sg.fillStyle = grad; sg.fillRect(0, 0, 128, 128);

  let W = 0, H = 0, dpr = 1, parts = [], running = false, last = 0, time = 0, acc = 0, raf = 0;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = Math.max(1, W * dpr); canvas.height = Math.max(1, H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function spawn(x, y, big) {
    const s = (big ? 150 + Math.random() * 190 : 110 + Math.random() * 170) * cfg.size * Math.min(1, Math.max(.6, W / 900));
    parts.push({
      x, y, r: s * .55, grow: 18 + Math.random() * 26,
      vx: (Math.random() - .5) * 26 * cfg.speed, vy: -(18 + Math.random() * 38) * cfg.speed,
      rot: Math.random() * 6.28, vr: (Math.random() - .5) * .35,
      age: 0, life: 5 + Math.random() * 4, a: cfg.alpha * (.55 + Math.random() * .6), ph: Math.random() * 6.28
    });
  }
  function emit(dt) {
    acc += dt * 14 * cfg.rate;
    while (acc >= 1) {
      acc -= 1;
      if (cfg.source === "center") spawn(W * (.1 + Math.random() * .8), H * (.4 + Math.random() * .5), true);
      else spawn(W * Math.random(), H + 40, false);
    }
  }
  function frame(t) {
    if (!running) return;
    const dt = Math.min((t - last) / 1000 || 0, .05); last = t; time += dt;
    if (cfg.rate > 0) emit(dt);
    ctx.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.age += dt;
      if (p.age >= p.life) { parts.splice(i, 1); continue; }
      p.vx += Math.sin(time * .8 + p.ph + p.y * .008) * 14 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.grow * dt; p.rot += p.vr * dt;
      const k = p.age / p.life;
      const a = p.a * Math.sin(Math.PI * Math.min(1, k)) ** 1.2;
      ctx.globalAlpha = Math.max(0, a);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.drawImage(sprite, -p.r, -p.r, p.r * 2, p.r * 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }
  const api = {
    start() { if (running) return; running = true; resize(); last = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); },
    setRate(r) { cfg.rate = r; },
    prefill(n) { resize(); for (let i = 0; i < n; i++) { spawn(W * Math.random(), H * Math.random(), false); parts[parts.length - 1].age = Math.random() * 3; } }
  };
  window.addEventListener("resize", () => { if (running) resize(); });
  return api;
}

const reduceMotion = false; // las animaciones se muestran siempre

/* Humo ambiente (hero y campaña): solo corre cuando se ve */
[[".hero-smoke", { rate: .5, alpha: .2, source: "bottom", tint: [190, 160, 255] }],
 [".campaign-smoke", { rate: .45, alpha: .18, source: "bottom", tint: [170, 150, 240] }]].forEach(([sel, opt]) => {
  const c = document.querySelector(sel);
  if (!c || reduceMotion) return;
  const s = createSmoke(c, opt);
  s.prefill(10);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? s.start() : s.stop()), { threshold: 0 }).observe(c);
  } else s.start();
});

/* =========================================================
   Intro: negro → humo → "Puff House" → viaja arriba a la izquierda
   ========================================================= */
(() => {
  const intro = document.querySelector(".intro");
  const brand = document.getElementById("introBrand");
  const headerLogo = document.querySelector(".header .logo");
  if (!intro || !brand || !headerLogo) return;
  const finishNow = () => { intro.classList.add("is-done"); document.body.classList.remove("is-intro"); headerLogo.classList.remove("logo-hidden"); };
  if (reduceMotion) { finishNow(); return; }

  brand.innerHTML = '<img class="intro-logo" src="logo.webp" alt="Puff House">';

  const smoke = createSmoke(intro.querySelector(".intro-smoke"), { rate: 0, alpha: .12, source: "center", size: .75, tint: [190, 180, 225] });
  smoke.start();
  // El humo va apareciendo de a poco
  [[100, 2], [800, 5], [1600, 8], [2600, 10]].forEach(([t, r]) => setTimeout(() => smoke.setRate(r), t));

  let flown = false;
  function fly() {
    if (flown) return; flown = true;
    smoke.setRate(0);
    const start = brand.getBoundingClientRect();
    const end = headerLogo.getBoundingClientRect();
    headerLogo.classList.add("logo-hidden");
    // Saco el logo del flujo centrado y lo dejo en el mismo lugar exacto
    brand.style.position = "absolute";
    brand.style.left = start.left + "px";
    brand.style.top = start.top + "px";
    brand.style.margin = "0";
    const s = end.width / start.width;
    const dx = end.left - start.left, dy = end.top - start.top;
    const move = brand.animate(
      [{ transform: "translate(0,0) scale(1)" }, { transform: `translate(${dx}px,${dy}px) scale(${s})` }],
      { duration: 1500, easing: "cubic-bezier(.72,0,.2,1)", fill: "forwards" });
    intro.querySelector(".intro-bg").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1100, delay: 250, easing: "ease", fill: "forwards" });
    intro.querySelector(".intro-smoke").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, delay: 200, fill: "forwards" });
    intro.style.pointerEvents = "none";
    document.body.classList.remove("is-intro");
    move.onfinish = () => { headerLogo.classList.remove("logo-hidden"); intro.classList.add("is-done"); smoke.stop(); };
  }
  // Letras: 10 caracteres * 130ms + 1000ms de inicio + 1100ms de animación ≈ 3.4s; pausa y vuela
  const run = () => setTimeout(fly, 4600);
  const fontsReady = (document.fonts && document.fonts.ready) ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]) : Promise.resolve();
  const logoImg = brand.querySelector("img");
  const logoReady = logoImg.complete ? Promise.resolve() : new Promise(r => { logoImg.onload = logoImg.onerror = r; });
  Promise.all([fontsReady, logoReady]).then(run);
  setTimeout(fly, 9000); // seguridad
})();

/* =========================================================
   Datos de los vapers (editá nombres, precios y textos acá)
   ========================================================= */
const products = {
  "01": { name: "Blue Razz Ice", brand: "IGNITE V40", series: "V40", label: ["BLUE RAZZ ICE"], category: "IGNITE V40 · HELADO", filter: "v40", tone: "color", c1: "#5a2bb0", c2: "#9a6bff", puffs: 4000, price: 22000,
    notes: "Frambuesa azul · Hielo",
    description: "Frambuesa azul con un golpe de hielo en cada calada. Intenso, fresco y de los más pedidos." },
  "02": { name: "Watermelon Ice", brand: "IGNITE V40", series: "V40", label: ["WATERMELON ICE"], category: "IGNITE V40 · HELADO", filter: "v40", tone: "color", c1: "#b3205a", c2: "#ff4f8e", puffs: 4000, price: 22000,
    notes: "Sandía jugosa · Hielo",
    description: "Sandía bien jugosa con un final helado que refresca. Ideal para el calor." },
  "03": { name: "Peach Ice", brand: "IGNITE V40", series: "V40", label: ["PEACH ICE"], category: "IGNITE V40 · HELADO", filter: "v40", tone: "color", c1: "#e8a596", c2: "#f4d3c8", puffs: 4000, price: 22000,
    notes: "Durazno dulce · Hielo",
    description: "Durazno dulce y suave con un toque de frío. Un sabor liviano y fácil de repetir." },
  "04": { name: "Grape Ice", brand: "IGNITE V40", series: "V40", label: ["GRAPE ICE"], category: "IGNITE V40 · HELADO", filter: "v40", tone: "color", c1: "#8a35a8", c2: "#d58cff", puffs: 4000, price: 22000,
    notes: "Uva intensa · Hielo",
    description: "Uva profunda y jugosa envuelta en una capa de frío. Mucho sabor y un final limpio." },
  "05": { name: "Strawberry Apple Watermelon", brand: "IGNITE V35", series: "V35", label: ["STRAWBERRY", "APPLE", "WATERMELON"], category: "IGNITE V35 · FRUTAL", filter: "v35", tone: "black", c1: "#d42a2a", c2: "#ff5a5a", puffs: 3500, price: 19000,
    notes: "Frutilla · Manzana · Sandía",
    description: "Mezcla frutal de frutilla, manzana y sandía. Dulce, jugoso y bien colorido." },
  "06": { name: "Blue Raspberry Ice", brand: "IGNITE V35", series: "V35", label: ["BLUE RASPBERRY", "ICE"], category: "IGNITE V35 · HELADO", filter: "v35", tone: "black", c1: "#6a2bd0", c2: "#a77bff", puffs: 3500, price: 19000,
    notes: "Frambuesa azul · Hielo",
    description: "Frambuesa azul con hielo en formato V35. Fresco, dulce y con mucho carácter." }
};
const ids = Object.keys(products);

/* Caja 3D real: seis caras en CSS 3D, con el diseño de la caja original */
function boxMarkup(id, i = 0) {
  const p = products[id];
  const dims = p.series === "V40" ? "--w:calc(100*var(--u));--h:calc(168*var(--u));--d:calc(34*var(--u));" : "--w:calc(78*var(--u));--h:calc(190*var(--u));--d:calc(34*var(--u));";
  const side = `IGNITE YOUR LIFE · ${p.puffs} PUFFS`;
  return `<div class="vbox" style="${dims}--c1:${p.c1};--c2:${p.c2};--sd:${-(i * 1.3).toFixed(1)}s">
    <div class="vbox-swing"><div class="vbox-cube">
      <div class="face f-front tone-${p.tone}">
        <div class="bx-head"><i class="bx-brand">IGNITE</i><b class="bx-flav">${p.label.join("<br>")}</b><small>DISPOSABLE</small><strong class="bx-puffs">${p.puffs}</strong></div>
        <div class="bx-pattern"><span class="bx-dev"><span class="bx-mouth"></span><em>${p.series}</em></span></div>
        <div class="bx-warn"><b>WARNING:</b> This product contains synthetic nicotine. Synthetic nicotine is an addictive chemical.</div>
      </div>
      <div class="face f-back"><div class="bx-back">${p.label.join("<br>")}<br><small>PUFF HOUSE</small></div></div>
      <div class="face f-right"><span class="side-text">${side}</span></div>
      <div class="face f-left"><span class="side-text">${side}</span></div>
      <div class="face f-top"></div>
      <div class="face f-bottom"></div>
    </div></div>
    <span class="vbox-shadow"></span>
  </div>`;
}
document.querySelectorAll("[data-box]").forEach((el, i) => { el.innerHTML = boxMarkup(el.dataset.box, i); });

/* Dial decorativo detrás del carrusel */
(() => {
  const dial = document.getElementById("dial");
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "-320 -320 640 640");
  let html = "";
  [300, 262, 200, 120].forEach((r, i) => { html += `<circle r="${r}" fill="none" stroke="rgba(167,123,255,${i === 0 ? .5 : .28})" stroke-width="${i === 0 ? 1.4 : 1}"/>`; });
  for (let t = 0; t < 120; t++) {
    const a = t * Math.PI / 60, big = t % 10 === 0, r1 = 300, r2 = big ? 280 : 290;
    html += `<line x1="${Math.cos(a) * r1}" y1="${Math.sin(a) * r1}" x2="${Math.cos(a) * r2}" y2="${Math.sin(a) * r2}" stroke="rgba(167,123,255,${big ? .6 : .3})"/>`;
  }
  const rom = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  rom.forEach((n, i) => {
    const a = i * Math.PI / 6 - Math.PI / 2, r = 232;
    html += `<text x="${Math.cos(a) * r}" y="${Math.sin(a) * r}" fill="rgba(200,180,255,.55)" font-size="22" font-family="Syne,serif" text-anchor="middle" dominant-baseline="middle" transform="rotate(${i * 30} ${Math.cos(a) * r} ${Math.sin(a) * r})">${n}</text>`;
  });
  svg.innerHTML = html;
  dial.appendChild(svg);
})();

/* =========================================================
   Carrito
   ========================================================= */
let cart = [];
const money = n => "$ " + n.toLocaleString("es-AR");
const cartDrawer = document.querySelector(".cart-drawer");
const cartBackdrop = document.querySelector(".cart-backdrop");
const toast = document.querySelector(".toast");
let toastTimer;
function notify(msg) { toast.textContent = msg; toast.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 2300); }
function openCart() { cartDrawer.classList.add("open"); cartBackdrop.classList.add("open"); cartDrawer.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; }
function closeCart() { cartDrawer.classList.remove("open"); cartBackdrop.classList.remove("open"); cartDrawer.setAttribute("aria-hidden", "true"); if (!modal.classList.contains("open")) document.body.style.overflow = ""; }
document.querySelector(".cart-trigger").addEventListener("click", openCart);
document.querySelector(".close-cart").addEventListener("click", closeCart);
cartBackdrop.addEventListener("click", closeCart);
function addToCart(id) {
  const f = cart.find(x => x.id === id);
  if (f) f.qty++; else cart.push({ id, qty: 1 });
  renderCart(); notify(products[id].name + " agregado a tu bolsa");
}
// Comprar ahora: se asegura de que el vaper esté en la bolsa y abre el carrito para continuar
function buyNow(id) {
  if (!cart.find(x => x.id === id)) cart.push({ id, qty: 1 });
  renderCart();
}
function renderCart() {
  const count = cart.reduce((s, x) => s + x.qty, 0);
  document.querySelectorAll(".cart-count").forEach(el => el.textContent = count);
  const box = document.querySelector(".cart-items");
  if (!cart.length) box.innerHTML = '<p class="empty-cart">Tu bolsa está esperando un nuevo sabor.</p>';
  else box.innerHTML = cart.map(x => {
    const p = products[x.id];
    return `<div class="cart-row"><span class="cart-thumb" style="--c1:${p.c1};--c2:${p.c2}">PH</span><div><h4>${p.name}</h4><p>${money(p.price)}</p><div class="quantity"><button data-qty="${x.id}" data-change="-1" aria-label="Restar">−</button><span>${x.qty}</span><button data-qty="${x.id}" data-change="1" aria-label="Sumar">+</button></div></div><button class="remove" data-remove="${x.id}">QUITAR</button></div>`;
  }).join("");
  document.querySelector(".cart-total").textContent = money(cart.reduce((s, x) => s + products[x.id].price * x.qty, 0));
}
document.querySelector(".cart-items").addEventListener("click", e => {
  const q = e.target.closest("[data-qty]"), r = e.target.closest("[data-remove]");
  if (q) { const it = cart.find(x => x.id === q.dataset.qty); it.qty += Number(q.dataset.change); if (it.qty <= 0) cart = cart.filter(x => x !== it); renderCart(); }
  if (r) { cart = cart.filter(x => x.id !== r.dataset.remove); renderCart(); }
});
/* =========================================================
   Pago: transferencia o efectivo, y el pedido se envía por WhatsApp
   ========================================================= */
const WA_NUMBER = "5493813929798";
const PAY_ALIAS = "thiago.vap21";
let payMethod = "transferencia";
const payInfo = document.querySelector(".pay-info");
function renderPay() {
  document.querySelectorAll(".pay-option").forEach(b => {
    const on = b.dataset.pay === payMethod;
    b.classList.toggle("active", on); b.setAttribute("aria-checked", on);
  });
  payInfo.innerHTML = payMethod === "transferencia"
    ? 'Alias: <button type="button" class="pay-alias" title="Copiar alias">' + PAY_ALIAS + '</button> · tocá para copiar'
    : "Coordinamos por WhatsApp cómo y cuándo pagás en efectivo.";
}
document.querySelectorAll(".pay-option").forEach(b => b.addEventListener("click", () => { payMethod = b.dataset.pay; renderPay(); }));
payInfo.addEventListener("click", e => {
  if (!e.target.classList.contains("pay-alias")) return;
  try { navigator.clipboard.writeText(PAY_ALIAS).then(() => notify("Alias copiado"), () => notify("Alias: " + PAY_ALIAS)); }
  catch (err) { notify("Alias: " + PAY_ALIAS); }
});
renderPay();
document.querySelector(".checkout-button").addEventListener("click", () => {
  if (!cart.length) { notify("Tu bolsa está vacía"); return; }
  const lines = cart.map(x => "• " + x.qty + " x " + products[x.id].name + " (" + products[x.id].brand + ") — " + money(products[x.id].price * x.qty));
  const total = money(cart.reduce((s, x) => s + products[x.id].price * x.qty, 0));
  const pago = payMethod === "transferencia" ? "Transferencia (alias " + PAY_ALIAS + ")" : "Efectivo";
  const msg = "Hola Puff House! Quiero hacer este pedido:\n\n" + lines.join("\n") + "\n\nTotal: " + total + "\nForma de pago: " + pago;
  const url = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg);
  const w = window.open(url, "_blank");
  if (!w) window.location.href = url;
});

/* Formulario de contacto: el mensaje se envía por WhatsApp */
document.getElementById("contactForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = document.getElementById("cName").value.trim();
  const text = document.getElementById("cMsg").value.trim();
  if (!name || !text) return;
  const url = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent("Hola Puff House! Soy " + name + ".\n\n" + text);
  const w = window.open(url, "_blank");
  if (!w) window.location.href = url;
  e.target.reset();
});

/* =========================================================
   Carrusel de cajas 3D
   ========================================================= */
const track = document.getElementById("vtrack");
const stage = document.getElementById("stage");
const dotsWrap = document.getElementById("dots");
const titleBox = document.querySelector(".showcase-title");
track.innerHTML = ids.map((id, i) =>
  `<div class="vslide" role="button" tabindex="0" data-id="${id}" aria-label="Ver ${products[id].name}">${boxMarkup(id, i)}</div>`).join("");
const slides = [...track.querySelectorAll(".vslide")];
let currentFilter = "all";
let order = ids.slice();     // ids visibles (según filtro)
let pos = 0;                 // posición dentro de "order"

function renderDots() {
  dotsWrap.innerHTML = order.map((_, i) => `<button class="carousel-dot${i === pos ? " active" : ""}" data-go="${i}" aria-label="Vaper ${i + 1}"></button>`).join("");
}
function layout() {
  const n = order.length;
  slides.forEach(s => {
    const idx = order.indexOf(s.dataset.id);
    s.classList.remove("pos-0", "pos-1", "pos-2", "pos-m1", "pos-m2", "pos-hide");
    s.classList.toggle("filtered-out", idx < 0);
    if (idx < 0) return;
    let d = ((idx - pos) % n + n) % n;
    if (d > n / 2) d -= n;
    const cls = d === 0 ? "pos-0" : d === 1 ? "pos-1" : d === -1 ? "pos-m1" : d === 2 ? "pos-2" : d === -2 ? "pos-m2" : "pos-hide";
    s.classList.add(cls);
    s.setAttribute("aria-current", d === 0 ? "true" : "false");
  });
}
function renderTitle(animate, dir = 1) {
  const p = products[order[pos]];
  titleBox.querySelector(".showcase-category").textContent = p.category;
  titleBox.querySelector(".showcase-name").textContent = p.name;
  titleBox.style.setProperty("--dir", dir);
  if (animate) { titleBox.classList.remove("swap"); void titleBox.offsetWidth; titleBox.classList.add("swap"); }
}
function go(i, animate = true) {
  const n = order.length;
  let delta = (((i - pos) % n) + n) % n;
  if (delta > n / 2) delta -= n;
  const dir = delta < 0 ? -1 : 1;
  pos = (i + n) % n;
  layout(); renderTitle(animate, dir); renderDots();
  if (animate) arrive(dir);
}
// Animación de la caja que llega al centro: gira y "salta" un poco
function arrive(dir) {
  slides.forEach(s => s.classList.remove("arrive", "moving"));
  void track.offsetWidth;
  slides.forEach(s => {
    if (s.classList.contains("filtered-out") || s.classList.contains("pos-hide")) return;
    s.style.setProperty("--dir", dir);
    s.classList.add(s.classList.contains("pos-0") ? "arrive" : "moving");
  });
  setTimeout(() => slides.forEach(s => s.classList.remove("arrive", "moving")), 1100);
}
document.querySelector(".carousel-arrow.prev").addEventListener("click", () => go(pos - 1));
document.querySelector(".carousel-arrow.next").addEventListener("click", () => go(pos + 1));
dotsWrap.addEventListener("click", e => { const d = e.target.closest("[data-go]"); if (d) go(Number(d.dataset.go)); });

// Clic: si es la caja del centro abre la ficha; si es otra, la trae al centro
let swiped = false;
function activate(slide) {
  const idx = order.indexOf(slide.dataset.id);
  if (idx === pos) showProduct(slide.dataset.id); else if (idx >= 0) go(idx);
}
track.addEventListener("click", e => { if (swiped) return; const s = e.target.closest(".vslide"); if (s) activate(s); });
track.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("vslide")) { e.preventDefault(); activate(e.target); } });
document.addEventListener("keydown", e => {
  if (modal.classList.contains("open") || cartDrawer.classList.contains("open")) return;
  if (document.activeElement && document.activeElement.closest && document.activeElement.closest("#stage")) {
    if (e.key === "ArrowLeft") go(pos - 1);
    if (e.key === "ArrowRight") go(pos + 1);
  }
});
// Deslizar con el dedo o el mouse
let sx = null;
stage.addEventListener("pointerdown", e => { if (e.target.closest(".carousel-arrow")) return; sx = e.clientX; swiped = false; });
stage.addEventListener("pointerup", e => {
  if (sx === null) return;
  const dx = e.clientX - sx; sx = null;
  if (Math.abs(dx) > 40) { swiped = true; go(pos + (dx < 0 ? 1 : -1)); setTimeout(() => swiped = false, 60); }
});
stage.addEventListener("pointercancel", () => { sx = null; });

document.querySelectorAll(".filter").forEach(btn => btn.addEventListener("click", () => {
  document.querySelectorAll(".filter").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  currentFilter = btn.dataset.filter;
  order = ids.filter(id => currentFilter === "all" || products[id].filter === currentFilter);
  go(0);
}));
go(0, false);

/* =========================================================
   Ficha del vaper (modal): caja 3D que se puede girar
   ========================================================= */
const modal = document.querySelector(".modal-backdrop");
const mount = document.getElementById("modalMount");
const visual = modal.querySelector(".modal-visual");
let ry = -25, rx = -10, dragging = false, mraf = 0, lastX = 0, lastY = 0;
function applyRot() {
  const cube = mount.querySelector(".vbox-cube");
  if (cube) cube.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
}
function spin() {
  if (!modal.classList.contains("open")) return;
  if (!dragging) { ry += .45; applyRot(); }
  mraf = requestAnimationFrame(spin);
}
function showProduct(id) {
  const p = products[id];
  modal.dataset.id = id;
  modal.style.setProperty("--c1", p.c1);
  mount.innerHTML = boxMarkup(id);
  mount.classList.add("no-swing");
  ry = -25; rx = -10; applyRot();
  modal.querySelector(".modal-number").textContent = "PUFF HOUSE / Nº " + id;
  modal.querySelector(".modal-category").textContent = p.category;
  modal.querySelector("h2").textContent = p.name;
  modal.querySelector(".modal-description").textContent = p.description;
  modal.querySelector(".modal-notes").textContent = p.notes;
  modal.querySelector(".modal-specs").innerHTML = [p.puffs + " PUFFS", p.series, "DESCARTABLE", "+18"].map(s => `<li>${s}</li>`).join("");
  modal.querySelector(".modal-price").textContent = money(p.price);
  modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden";
  cancelAnimationFrame(mraf); mraf = requestAnimationFrame(spin);
}
function closeModal() {
  modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true");
  cancelAnimationFrame(mraf);
  if (!cartDrawer.classList.contains("open")) document.body.style.overflow = "";
}
visual.addEventListener("pointerdown", e => { dragging = true; lastX = e.clientX; lastY = e.clientY; visual.setPointerCapture && visual.setPointerCapture(e.pointerId); });
visual.addEventListener("pointermove", e => {
  if (!dragging) return;
  ry += (e.clientX - lastX) * .7;
  rx = Math.max(-40, Math.min(25, rx - (e.clientY - lastY) * .3));
  lastX = e.clientX; lastY = e.clientY; applyRot();
});
["pointerup", "pointercancel"].forEach(ev => visual.addEventListener(ev, () => { dragging = false; }));
modal.querySelector(".modal-close").addEventListener("click", closeModal);
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
modal.querySelector(".modal-add").addEventListener("click", () => { addToCart(modal.dataset.id); closeModal(); });
modal.querySelector(".modal-buy").addEventListener("click", () => { buyNow(modal.dataset.id); closeModal(); openCart(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeCart(); closeModal(); } });

/* =========================================================
   Newsletter, menú, apariciones al hacer scroll
   ========================================================= */
document.getElementById("newsletterForm").addEventListener("submit", e => {
  e.preventDefault();
  const email = document.getElementById("email");
  document.querySelector(".newsletter-message").textContent = "¡Gracias! " + email.value + " quedó en la lista de novedades.";
  e.target.reset();
});
const menuToggle = document.querySelector(".menu-toggle"), nav = document.querySelector(".nav");
menuToggle.addEventListener("click", () => { const o = nav.classList.toggle("open"); menuToggle.setAttribute("aria-expanded", o); });
nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => { nav.classList.remove("open"); menuToggle.setAttribute("aria-expanded", "false"); }));

(() => {
  const els = [...document.querySelectorAll(".rv")];
  if (!("IntersectionObserver" in window) || reduceMotion) { els.forEach(el => el.classList.add("in")); return; }
  els.forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.classList.contains("rv"));
    el.style.setProperty("--rd", Math.min(sibs.indexOf(el) * 110, 440) + "ms");
  });
  const io = new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); o.unobserve(e.target); } }), { threshold: .12, rootMargin: "0px 0px -40px 0px" });
  els.forEach(el => io.observe(el));
})();
/* =========================================================
   Al tocar un link interno (Explorar sabores, etc.) la página baja sola
   ========================================================= */
(() => {
  const root = document.documentElement;
  let raf = 0;
  function stop() { cancelAnimationFrame(raf); root.style.scrollBehavior = ""; }
  ["wheel", "touchstart", "keydown"].forEach(ev => window.addEventListener(ev, stop, { passive: true }));
  function scrollToY(y, ms) {
    cancelAnimationFrame(raf);
    const from = window.pageYOffset, dist = y - from;
    if (Math.abs(dist) < 2) return;
    root.style.scrollBehavior = "auto";
    const t0 = performance.now();
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    (function step(now) {
      const k = Math.min(1, (now - t0) / ms);
      window.scrollTo(0, from + dist * ease(k));
      if (k < 1) raf = requestAnimationFrame(step); else root.style.scrollBehavior = "";
    })(t0);
  }
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
    const id = a.getAttribute("href");
    if (id.length < 2) return;
    const target = document.querySelector(id);
    if (!target && id !== "#top") return;
    e.preventDefault();
    const header = document.querySelector(".header");
    const hh = header ? header.offsetHeight : 0;
    const y = id === "#top" ? 0 : Math.max(0, target.getBoundingClientRect().top + window.pageYOffset - hh);
    scrollToY(y, Math.min(1500, 700 + Math.abs(y - window.pageYOffset) * .25));
  }));
})();
renderCart();
