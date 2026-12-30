const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const L = n => n ? "L " + n.toLocaleString("es-HN") : "Precio a consultar";
const wa = texto => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
const limpiar = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Imagen de reserva mientras no exista la fotografía
const RESERVA = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><g fill="none" stroke="#b8955a" stroke-width="4"><rect x="165" y="100" width="70" height="55"/><rect x="185" y="155" width="30" height="25"/><rect x="110" y="180" width="180" height="220" rx="24"/></g><text x="200" y="450" text-anchor="middle" font-family="serif" font-size="24" fill="#6d655c">Foto próximamente</text></svg>');
const foto = p => `<img class="foto" loading="lazy" src="${p.imagen}" alt="${p.marca} ${p.nombre}" onerror="this.onerror=null;this.src='${RESERVA}'">`;

// ---------- Datos de la tienda ----------
document.title = CONFIG.nombre + " | Perfumes";
$("#favicon").href = CONFIG.favicon;
$$("[data-c]").forEach(e => e.textContent = CONFIG[e.dataset.c]);
$("#tel").href = "tel:" + CONFIG.telefono.replace(/[^+\d]/g, "");
$$(".marca").forEach(m => {
  m.innerHTML = `<img alt=""><span>${CONFIG.nombre}</span>`;
  const img = m.querySelector("img");
  img.onerror = () => img.outerHTML = `<em>${CONFIG.nombre[0]}</em>`;
  img.src = CONFIG.logo;
});
const externo = (a, url) => Object.assign(a, { href: url, target: "_blank", rel: "noopener" });
$$("[data-wa]").forEach(a => externo(a, wa(a.dataset.wa)));
$$("[data-red]").forEach(a => externo(a, CONFIG[a.dataset.red]));
$$("[data-red]").forEach(a => { if (/tu_(pagina|usuario)/.test(CONFIG[a.dataset.red])) a.hidden = true; });
$("#anio").textContent = new Date().getFullYear();

// ---------- Productos ----------
const consulta = p => wa(`Hola, estoy interesado en el perfume ${p.marca} ${p.nombre} de ${p.tamano} ml. Quisiera saber si está disponible.`);
const botonAgregar = p => `<button class="btn oro" data-agregar="${p.id}" ${p.disponible ? "" : "disabled"}>${p.disponible ? "Agregar al carrito" : "Agotado"}</button>`;
const info = p => `<p class="casa">${p.marca}</p><p class="chips"><span>${p.tamano} ml</span><span>${p.categoria}</span></p>
  <p class="precio">${L(p.precio)}</p><p>${p.descripcion}</p>${p.ocasion ? `<p class="gris">Ideal para: ${p.ocasion}</p>` : ""}<p class="gris">${p.disponible ? "Disponible" : "Agotado por ahora"}</p>`;
const consultarBtn = p => `<a class="btn" href="${consulta(p)}" target="_blank" rel="noopener">Consultar por WhatsApp</a>`;
const tarjeta = p => `<article class="tarjeta">${foto(p)}<h3>${p.nombre}</h3>${info(p)}
  <div class="acciones">${botonAgregar(p)}<button class="btn" data-ver="${p.id}">Ver detalles</button>${consultarBtn(p)}</div></article>`;

const observador = "IntersectionObserver" in window && new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.remove("oculto"); observador.unobserve(e.target); }
}));
function pintar(contenedor, lista) {
  $(contenedor).innerHTML = lista.map(tarjeta).join("") || "<p>No encontramos perfumes. Prueba con otra búsqueda o marca.</p>";
  if (observador) $$(contenedor + " .tarjeta").forEach(t => { t.classList.add("oculto"); observador.observe(t); });
}
function filtrar() {
  const q = limpiar($("#buscar").value), c = $("#categoria").value, m = $("#filtro-marca").value, o = $("#orden").value;
  const lista = PRODUCTOS.filter(p => limpiar(p.nombre + " " + p.marca).includes(q) && (!c || p.categoria === c) && (!m || p.marca === m));
  if (o) lista.sort((a, b) => o === "asc" ? a.precio - b.precio : b.precio - a.precio);
  pintar("#lista-catalogo", lista);
}
[...new Set(PRODUCTOS.map(p => p.marca))].sort().forEach(m => $("#filtro-marca").add(new Option(m, m)));
["buscar", "categoria", "filtro-marca", "orden"].forEach(id => $("#" + id).addEventListener("input", filtrar));
pintar("#lista-destacados", PRODUCTOS.filter(p => p.destacado));
filtrar();

// ---------- Carrito ----------
let carrito = {};
try { carrito = JSON.parse(localStorage.getItem("carrito")) || {}; } catch (e) {}
const buscarP = id => PRODUCTOS.find(p => p.id === Number(id));

function actualizar() {
  for (const id in carrito) if (!buscarP(id)?.disponible) delete carrito[id];
  const items = Object.entries(carrito).map(([id, n]) => ({ p: buscarP(id), n }));
  const total = items.reduce((s, i) => s + i.p.precio * i.n, 0);
  $("#contador").textContent = items.reduce((s, i) => s + i.n, 0);
  const textoTotal = items.some(i => !i.p.precio) ? "por confirmar" : "L " + total.toLocaleString("es-HN");
  $("#total").textContent = textoTotal;
  $("#items").innerHTML = items.map(({ p, n }) => `<li><strong>${p.marca} ${p.nombre}</strong> (${p.tamano} ml)<br>
    <button data-menos="${p.id}" aria-label="Quitar uno">−</button>${n}<button data-mas="${p.id}" aria-label="Agregar uno">+</button>
    ${L(p.precio * n)} <button data-borrar="${p.id}">Eliminar</button></li>`).join("") || "<li>Tu carrito está vacío. Agrega un perfume del catálogo.</li>";
  const enviar = $("#enviar");
  enviar.hidden = !items.length;
  enviar.href = wa("Hola, quiero hacer este pedido:\n\n" + items.map(({ p, n }) => `• ${n} x ${p.marca} ${p.nombre} ${p.tamano} ml: ${L(p.precio * n)}`).join("\n") + `\n\nTotal: ${textoTotal}`);
  try { localStorage.setItem("carrito", JSON.stringify(carrito)); } catch (e) {}
}
let reloj;
function avisar(texto) {
  $("#aviso").textContent = texto;
  $("#aviso").classList.add("ver");
  clearTimeout(reloj);
  reloj = setTimeout(() => $("#aviso").classList.remove("ver"), 1800);
}

// ---------- Clics ----------
document.addEventListener("click", e => {
  const b = e.target.closest("button, nav a");
  if (e.target.matches("dialog")) e.target.close();          // clic fuera de la ventana
  if (!b) return;
  const d = b.dataset;
  if (d.agregar) {
    carrito[d.agregar] = (carrito[d.agregar] || 0) + 1;
    actualizar(); avisar("Agregado al carrito");
    const c = $("#contador"); c.classList.remove("salto"); void c.offsetWidth; c.classList.add("salto");
  }
  if (d.mas) { carrito[d.mas]++; actualizar(); }
  if (d.menos) { if (--carrito[d.menos] < 1) delete carrito[d.menos]; actualizar(); }
  if (d.borrar) { delete carrito[d.borrar]; actualizar(); }
  if (d.ver) {
    const p = buscarP(d.ver);
    $("#detalle").innerHTML = `<button class="cerrar">Cerrar</button><div class="cuerpo">${foto(p)}<div><h2>${p.nombre}</h2>${info(p)}${botonAgregar(p)}${consultarBtn(p)}</div></div>`;
    $("#detalle").showModal();
  }
  if (d.cat) { $("#categoria").value = d.cat; filtrar(); $("#catalogo").scrollIntoView(); }
  if (b.classList.contains("carrito-btn")) $("#carrito").showModal();
  if (b.classList.contains("cerrar")) b.closest("dialog").close();
  if (b.classList.contains("menu-btn")) b.setAttribute("aria-expanded", $("#menu").classList.toggle("abierto"));
  if (b.closest("nav")) { $("#menu").classList.remove("abierto"); $(".menu-btn").setAttribute("aria-expanded", false); }
});
actualizar();

// Chispas doradas de la portada
for (let i = 0; i < 22; i++) {
  const s = document.createElement("i"), t = 2 + Math.random() * 3;
  s.className = "chispa";
  s.style.cssText = `left:${Math.random() * 100}%;width:${t}px;height:${t}px;opacity:0;animation-duration:${7 + Math.random() * 8}s;animation-delay:${Math.random() * 8}s`;
  $(".hero").append(s);
}
