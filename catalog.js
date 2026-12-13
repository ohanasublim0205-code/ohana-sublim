(() => {
  'use strict';
  const base = 'https://lotefvfottgpofehemve.supabase.co';
  // Public catalog key. Row-level security permits public reads of active products only.
  const publicKey = 'sb_publishable_IIWfnTeqGmiiUvBfKaNCow_rOxr3Qlq';
  const imagePrefix = `${base}/storage/v1/object/public/ohana-product-images/`;
  const grid = document.getElementById('products');
  const status = document.getElementById('catalog-status');
  const retry = document.getElementById('catalog-retry');
  const empty = document.getElementById('catalog-empty');
  const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
  let products = [], filter = 'all', busy = false, loaded = false, signature = '';
  function imageFor(product) {
    if (typeof product.image_url === 'string' && product.image_url.startsWith(imagePrefix)) return product.image_url;
    if (/^playera_(0[1-9]|1[0-9]|2[0-7])\.jpg$/.test(product.image_key || '')) return `assets/playeras/${product.image_key}`;
    const allowed = ['playera.png','taza.png','stickers.png','etiquetas.png','invitaciones.png','papeleria.png'];
    return `assets/${allowed.includes(product.image_key) ? product.image_key : 'ohana-logo.png'}`;
  }
  function group(product) {
    if (product.category === 'Playeras y ropa') return 'ropa';
    if (product.category === 'Tazas y termos') return 'regalos';
    return 'papeleria';
  }
  function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }
  function render() {
    const fragment = document.createDocumentFragment();
    const visible = products.filter(p => filter === 'all' || group(p) === filter);
    for (const product of visible) {
      const card = element('article', 'card');
      const photo = element('div', 'product-image');
      const img = element('img'); img.src = imageFor(product); img.alt = product.name; img.loading = 'lazy';
      img.addEventListener('error', () => { img.src = 'assets/ohana-logo.png'; }, { once: true });
      photo.append(img);
      const body = element('div', 'card-body');
      body.append(element('small', '', product.editable ? 'PERSONALIZABLE' : product.category));
      body.append(element('h3', '', product.name));
      body.append(element('p', '', product.description || 'Consulta disponibilidad y detalles por WhatsApp.'));
      const bottom = element('div', 'card-bottom');
      bottom.append(element('span', 'price', `${money.format(Number(product.price))} MXN`));
      const link = element('a', 'ask', 'Consultar');
      link.href = `https://wa.me/5217776149962?text=${encodeURIComponent(`Hola OHANA SUBLIM, quiero cotizar: ${product.name}. Precio del catálogo: ${money.format(Number(product.price))} MXN.`)}`;
      link.target = '_blank'; link.rel = 'noopener'; bottom.append(link); body.append(bottom); card.append(photo, body); fragment.append(card);
    }
    grid.replaceChildren(fragment);
    empty.hidden = !loaded || visible.length > 0;
    empty.textContent = products.length ? 'Por ahora no hay productos en esta categoría.' : 'Por ahora no hay productos disponibles. Puedes consultarnos por WhatsApp.';
  }
  async function refresh() {
    if (busy || document.hidden) return;
    busy = true; retry.disabled = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const rows = [];
      for (let offset = 0; ; offset += 500) {
        const query = `select=id,name,price,category,description,image_url,image_key,editable,active&active=eq.true&order=sort_order.asc,id.asc&limit=500&offset=${offset}`;
        const response = await fetch(`${base}/rest/v1/products?${query}`, { headers: { apikey: publicKey }, signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('catalog-unavailable');
        const page = await response.json();
        if (!Array.isArray(page)) throw new Error('invalid-catalog');
        rows.push(...page);
        if (page.length < 500) break;
      }
      const valid = rows.filter(p => p.active === true && typeof p.name === 'string' && Number.isFinite(Number(p.price)) && Number(p.price) > 0);
      const nextSignature = JSON.stringify(valid);
      if (!loaded || nextSignature !== signature) {
        products = valid; signature = nextSignature; loaded = true; render();
      }
      status.textContent = ''; retry.hidden = true;
    } catch {
      status.textContent = loaded ? 'No pudimos actualizar el catálogo. Los precios y la disponibilidad pueden haber cambiado.' : 'No pudimos cargar el catálogo. Revisa tu conexión e inténtalo de nuevo.';
      retry.hidden = false;
    } finally {
      clearTimeout(timeout); busy = false; retry.disabled = false;
    }
  }
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    filter = button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    render();
  }));
  retry.addEventListener('click', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.addEventListener('online', refresh);
  setInterval(refresh, 30000);
  refresh();
})();
