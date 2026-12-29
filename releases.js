(() => {
  "use strict";

  const REPO = "tunikin/sinos-de-vhar";
  const API = "https://api.github.com/repos/" + REPO + "/releases";
  const MARK = /<!--\s*vhar:validated\s*-->/i;
  const CURRENT = /<!--\s*vhar:current\s*-->/i;
  const WITHDRAWN = /<!--\s*vhar:withdrawn\s*-->/i;
  const ZIP = /^sinos[-_. ]?de[-_. ]?vhar[-_. ]windows(?:[-_. ]v?[\w.-]+)?\.zip$/i;
  const $ = (id) => document.getElementById(id);
  const date = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });

  function el(tag, cls, value) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (value !== undefined) n.textContent = String(value);
    return n;
  }
  function link(label, href, cls) {
    const a = el("a", cls, label);
    a.href = href;
    return a;
  }
  function validAsset(asset, tag) {
    if (!asset || !ZIP.test(String(asset.name || "")) || asset.state !== "uploaded" ||
      !Number.isFinite(asset.size) || asset.size <= 0) return null;
    try {
      const url = new URL(asset.browser_download_url);
      const expected = "/" + REPO + "/releases/download/" + encodeURIComponent(tag) + "/" + encodeURIComponent(asset.name);
      if (url.origin !== "https://github.com" || decodeURIComponent(url.pathname) !== decodeURIComponent(expected) || url.search || url.hash) return null;
      return { name: asset.name, size: asset.size, url: url.href, digest: /^sha256:[0-9a-f]{64}$/i.test(asset.digest || "") ? asset.digest.slice(7) : "" };
    } catch (_) { return null; }
  }
  function normalize(r) {
    if (!r || r.draft || typeof r.tag_name !== "string" || !r.tag_name.trim() || !Array.isArray(r.assets)) return null;
    const time = Date.parse(r.published_at || "");
    if (!Number.isFinite(time)) return null;
    const body = typeof r.body === "string" ? r.body : "";
    const asset = r.assets.map(a => validAsset(a, r.tag_name)).filter(Boolean).sort((a, b) => {
      const exact = (x) => /^sinos[-_. ]?de[-_. ]?vhar[-_. ]windows\.zip$/i.test(x.name);
      return Number(exact(b)) - Number(exact(a));
    })[0] || null;
    const marked = MARK.test(body);
    const retired = WITHDRAWN.test(body);
    const designated = CURRENT.test(body);
    const approved = Boolean(asset && marked && !r.prerelease && !retired && body.replace(/<!--[\s\S]*?-->/g, "").trim());
    const reason = approved ? "" : retired ? "Retirada" : r.prerelease ? "Pré-lançamento" : !marked ? "Validação não confirmada" : !asset ? "Pacote indisponível" : "Notas incompletas";
    return { tag: r.tag_name, title: String(r.name || r.tag_name).slice(0, 200), time, body, asset, approved, reason,
      marked, retired, designated, prerelease: Boolean(r.prerelease) };
  }
  const partition = (raw) => {
    const entries = raw.map(normalize).filter(Boolean).sort((a, b) => b.time - a.time || a.tag.localeCompare(b.tag));
    // Fail closed: jamais promover um pacote histórico só porque a versão atual
    // foi retirada, incompleta ou está sem arquivo. Rollback é ação administrativa.
    const designated = entries.filter(r => r.designated);
    const candidate = designated.length === 1 ? designated[0] :
      designated.length > 1 ? null :
      entries.find(r => !r.prerelease || r.marked || r.retired) || null;
    const current = candidate && candidate.approved ? candidate : null;
    return { entries, candidate, current, ambiguous: designated.length > 1 };
  };
  async function fetchAll() {
    const out = [];
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 12000);
    try {
      for (let page = 1; page <= 10; page++) {
        const response = await fetch(API + "?per_page=100&page=" + page, { headers: { "Accept": "application/vnd.github+json" }, cache: "no-store", signal: abort.signal });
        if (!response.ok) throw new Error("Consulta indisponível: " + response.status);
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error("Resposta inesperada");
        out.push(...data);
        if (data.length < 100) break;
        // Não declarar um histórico completo se o limite defensivo for atingido.
        if (page === 10) throw new Error("Limite de paginação");
      }
      return partition(out);
    } finally { clearTimeout(timer); }
  }

  function formatSize(bytes) {
    if (bytes >= 1024 ** 3) return (bytes / 1024 ** 3).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " GB";
    if (bytes >= 1024 ** 2) return (bytes / 1024 ** 2).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " MB";
    return (bytes / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " KB";
  }
  function meta(r, status, showFile = false, warning = false) {
    const wrap = el("div", "release-meta");
    wrap.append(el("span", warning ? "badge red" : "badge", status));
    wrap.append(el("strong", "", r.tag), el("time", "", date.format(r.time)));
    wrap.lastChild.dateTime = new Date(r.time).toISOString();
    if (showFile && r.asset) wrap.append(el("span", "", formatSize(r.asset.size) + " · ZIP"));
    return wrap;
  }
  function displayDownload(state) {
    const latest = $("latest-release"), status = $("release-status"), fallback = $("release-fallback");
    if (!latest) return;
    latest.replaceChildren();
    fallback.hidden = true;
    latest.hidden = true;
    const current = state.current;
    if (!current) {
      $("release-title").textContent = state.entries.length ? "Download temporariamente indisponível" : "Aguardando a primeira versão";
      status.textContent = state.entries.length ?
        "Nenhum pacote atual está confirmado como público e validado. Aguarde uma publicação oficial; os arquivos antigos não são liberados automaticamente." :
        "Nenhum pacote Windows oficialmente validado foi publicado até agora. Quando a versão estiver pronta, aparecerá aqui automaticamente.";
      fallback.hidden = false;
      return;
    }
    $("release-title").textContent = current.title;
    status.textContent = "Versão oficial atual";
    const controls = el("div", "release-actions");
    controls.append(link("↓ Baixar para Windows", current.asset.url, "btn primary"));
    latest.append(meta(current, "VALIDADA · VERSÃO ATUAL", true), el("p", "release-file", current.asset.name), controls);
    if (current.asset.digest) latest.append(el("p", "release-hash", "SHA-256: " + current.asset.digest));
    latest.append(link("Ler as notas desta versão →", "historico.html#" + anchor(current.tag), "back-link"));
    latest.hidden = false;
  }

  // Renderização pequena e segura: notas não recebem HTML executável.
  function inline(n, s) {
    const re = /(\*\*[^*\n]+\*\*|`[^`\n]+`)/g;
    let pos = 0;
    for (const match of s.matchAll(re)) {
      n.append(document.createTextNode(s.slice(pos, match.index)));
      const t = match[0];
      n.append(t.startsWith("**") ? el("strong", "", t.slice(2, -2)) : el("code", "", t.slice(1, -1)));
      pos = match.index + t.length;
    }
    n.append(document.createTextNode(s.slice(pos)));
  }
  function notes(body) {
    const root = el("div", "patch-notes");
    const clean = body.replace(/<!--[\s\S]*?-->/g, "").trim();
    if (!clean) { root.append(el("p", "", "Nenhuma nota publicada.")); return root; }
    let list = null, listKind = "";
    for (const raw of clean.split(/\r?\n/)) {
      const s = raw.trim();
      if (!s) { list = null; listKind = ""; continue; }
      const h = s.match(/^#{1,6}\s+(.+)$/);
      const bullet = s.match(/^([-*+]|\d+\.)\s+(.+)$/);
      if (h) {
        list = null; listKind = "";
        const n = el(/^#{1,2}\s+/.test(s) ? "h4" : "h5");
        inline(n, h[1]);
        root.append(n);
      } else if (bullet) {
        const kind = /^\d+\./.test(bullet[1]) ? "ol" : "ul";
        if (listKind !== kind || !list) { list = el(kind); listKind = kind; root.append(list); }
        const n = el("li");
        inline(n, bullet[2]);
        list.append(n);
      } else {
        list = null; listKind = "";
        const n = el("p");
        inline(n, s);
        root.append(n);
      }
    }
    return root;
  }
  function anchor(tag) { return "release-" + encodeURIComponent(tag).replace(/%/g, "_"); }
  function patch(r, state) {
    const card = el("article", "patch-card");
    card.id = anchor(r.tag);
    const top = el("div", "patch-heading"), name = el("div");
    const isCurrent = state.current === r;
    let label = isCurrent ? "VERSÃO ATUAL · VALIDADA" : r.retired ? "RETIRADA" :
      r.prerelease ? "PRÉ-LANÇAMENTO" : state.candidate === r ? "INDISPONÍVEL" : "VERSÃO ANTERIOR";
    name.append(el("h3", "", r.title), meta(r, label, false, r.retired || r.prerelease || state.candidate === r && !isCurrent));
    top.append(name);
    if (isCurrent) top.append(link("↓ Download da versão atual", "download.html", "btn subtle"));
    card.append(top, notes(r.body));
    if (!isCurrent) card.append(el("p", "fine", "Registro histórico. O pacote não está disponível para download público nesta página."));
    return card;
  }
  // Ordem das crônicas independe da data de publicação de uma nota arquivada.
  // SemVer: versões estáveis vencem pré-lançamentos da mesma base; metadados
  // de build não alteram precedência. Tags fora do padrão ficam ao fim, por data.
  function semver(tag) {
    const m = String(tag).match(/^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/i);
    if (!m) return null;
    const pre = m[4] ? m[4].split(".") : [];
    if (pre.some(p => /^0\d+$/.test(p))) return null;
    return { core: m.slice(1, 4), pre };
  }
  function compareNumberText(a, b) {
    return a.length - b.length || (a > b ? 1 : a < b ? -1 : 0);
  }
  function compareSemver(a, b) {
    for (let i = 0; i < 3; i++) {
      const c = compareNumberText(a.core[i], b.core[i]);
      if (c) return c;
    }
    if (!a.pre.length || !b.pre.length) return Number(!a.pre.length) - Number(!b.pre.length);
    for (let i = 0; i < Math.min(a.pre.length, b.pre.length); i++) {
      const x = a.pre[i], y = b.pre[i];
      if (x === y) continue;
      const nx = /^\d+$/.test(x), ny = /^\d+$/.test(y);
      if (nx && ny) return compareNumberText(x, y);
      if (nx !== ny) return nx ? -1 : 1;
      return x > y ? 1 : -1;
    }
    return a.pre.length - b.pre.length;
  }
  function historyOrder(state) {
    return state.entries.slice().sort((a, b) => {
      if (a === state.current || b === state.current) return Number(b === state.current) - Number(a === state.current);
      const va = semver(a.tag), vb = semver(b.tag);
      if (va && vb) {
        const c = compareSemver(vb, va);
        if (c) return c;
      } else if (va || vb) return va ? -1 : 1;
      return b.time - a.time || a.tag.localeCompare(b.tag);
    });
  }
  function displayHistory(state) {
    const list = $("history-list"), status = $("history-status"), fallback = $("history-fallback");
    if (!list) return;
    list.replaceChildren();
    fallback.hidden = true;
    if (!state.entries.length) {
      status.textContent = "Ainda não há versões publicadas. As notas oficiais aparecerão automaticamente a cada nova versão.";
      fallback.hidden = false;
    } else {
      status.textContent = state.entries.length + (state.entries.length === 1 ? " versão publicada" : " versões publicadas") + " · versão atual em destaque; demais em ordem de versão. Somente a versão atual tem download público.";
      for (const r of historyOrder(state)) list.append(patch(r, state));
    }
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView({ block: "start" });
    }
  }
  let busy = false;
  async function refresh() {
    if (busy) return;
    busy = true;
    document.querySelectorAll("[data-retry]").forEach(b => b.disabled = true);
    if ($("latest-release")) {
      $("latest-release").hidden = true; $("latest-release").replaceChildren();
      $("release-fallback").hidden = true;
      $("release-title").textContent = "Consultar versão mais recente";
      $("release-status").textContent = "Consultando publicações oficiais…";
    }
    if ($("history-list")) {
      $("history-list").replaceChildren(); $("history-fallback").hidden = true;
      $("history-status").textContent = "Consultando histórico oficial…";
    }
    try {
      const data = await fetchAll();
      displayDownload(data);
      displayHistory(data);
    } catch (_) {
      if ($("latest-release")) {
        $("release-title").textContent = "Consulta temporariamente indisponível";
        $("release-status").textContent = "Não foi possível confirmar a versão atual. Para evitar um download desatualizado, nenhum arquivo é oferecido nesta consulta.";
        $("release-fallback").hidden = false;
      }
      if ($("history-list")) {
        $("history-status").textContent = "Não foi possível consultar as notas oficiais agora. Tente novamente.";
        $("history-fallback").hidden = false;
      }
    } finally {
      busy = false;
      document.querySelectorAll("[data-retry]").forEach(b => b.disabled = false);
    }
  }
  document.querySelectorAll("[data-retry]").forEach(b => b.addEventListener("click", refresh));
  refresh();
})();