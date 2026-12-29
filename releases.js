(() => {
  "use strict";

  const REPO = "tunikin/sinos-de-vhar";
  const RELEASES = "https://github.com/" + REPO + "/releases";
  const API = "https://api.github.com/repos/" + REPO + "/releases";
  const MARK = /<!--\s*vhar:validated\s*-->/i;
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
    // Incluir no histórico apenas versões do jogo (ZIP reconhecido ou marca explícita).
    if (!asset && !marked && !retired) return null;
    const approved = Boolean(asset && marked && !r.prerelease && !retired && body.replace(/<!--[\s\S]*?-->/g, "").trim());
    const reason = approved ? "" : retired ? "Retirada" : r.prerelease ? "Pré-lançamento" : !marked ? "Validação não confirmada" : !asset ? "Pacote indisponível" : "Notas incompletas";
    return { tag: r.tag_name, title: String(r.name || r.tag_name).slice(0, 200), time, body, asset, approved, reason,
      url: RELEASES + "/tag/" + encodeURIComponent(r.tag_name) };
  }
  const partition = (raw) => {
    const entries = raw.map(normalize).filter(Boolean).sort((a, b) => b.time - a.time || a.tag.localeCompare(b.tag));
    return { approved: entries.filter(r => r.approved), withdrawn: entries.filter(r => !r.approved) };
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
  function meta(r, status) {
    const wrap = el("div", "release-meta");
    wrap.append(el("span", r.approved ? "badge" : "badge red", status || r.reason));
    wrap.append(el("strong", "", r.tag), el("time", "", date.format(r.time)));
    wrap.lastChild.dateTime = new Date(r.time).toISOString();
    if (r.approved) wrap.append(el("span", "", formatSize(r.asset.size) + " · ZIP"));
    return wrap;
  }
  function actions(r, latest) {
    const wrap = el("div", "release-actions");
    if (r.approved) wrap.append(link("↓ " + (latest ? "Baixar para Windows" : "Baixar " + r.tag), r.asset.url, latest ? "btn primary" : "btn subtle"));
    wrap.append(link("Publicação no GitHub ↗", r.url, "btn subtle"));
    return wrap;
  }
  function displayDownload(state) {
    const latest = $("latest-release"), status = $("release-status"), fallback = $("release-fallback"), older = $("older-releases");
    if (!latest) return;
    latest.replaceChildren();
    older.replaceChildren();
    fallback.hidden = true;
    latest.hidden = true;
    if (!state.approved.length) {
      $("release-title").textContent = "Aguardando a primeira versão";
      status.textContent = "Nenhum pacote Windows oficialmente validado foi publicado até agora. Quando a versão estiver pronta, aparecerá aqui automaticamente.";
      older.append(el("p", "note", "Ainda não há versões anteriores validadas."));
      fallback.hidden = false;
      return;
    }
    const current = state.approved[0];
    $("release-title").textContent = current.title;
    status.textContent = "Versão oficial recomendada";
    latest.append(meta(current, "VALIDADA · MAIS RECENTE"), el("p", "release-file", current.asset.name), actions(current, true));
    if (current.asset.digest) latest.append(el("p", "release-hash", "SHA-256: " + current.asset.digest));
    latest.append(link("Ler as notas desta versão →", "historico.html#" + anchor(current.tag), "back-link"));
    latest.hidden = false;
    const previous = state.approved.slice(1);
    for (const r of previous) {
      const row = el("article", "release-row"), heading = el("div");
      heading.append(el("h3", "", r.title), meta(r, "VALIDADA"), link("Notas desta versão →", "historico.html#" + anchor(r.tag), "back-link"));
      const controls = actions(r, false);
      row.append(heading, controls);
      older.append(row);
    }
    if (!previous.length) older.append(el("p", "note", "Nenhuma versão anterior validada disponível."));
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
  function patch(r, latest) {
    const card = el("article", "patch-card");
    card.id = anchor(r.tag);
    const top = el("div", "patch-heading"), name = el("div");
    name.append(el("h3", "", r.title), meta(r, r.approved ? (latest ? "MAIS RECENTE · VALIDADA" : "VALIDADA") : r.reason.toUpperCase()));
    top.append(name, actions(r, false));
    card.append(top, notes(r.body));
    if (!r.approved) card.append(el("p", "fine", "Esta versão não é recomendada. Consulte Download para escolher uma versão validada."));
    return card;
  }
  function displayHistory(state) {
    const list = $("history-list"), status = $("history-status"), fallback = $("history-fallback");
    if (!list) return;
    list.replaceChildren();
    $("withdrawn-list").replaceChildren();
    fallback.hidden = true;
    $("withdrawn-section").hidden = !state.withdrawn.length;
    if (!state.approved.length) {
      status.textContent = "Ainda não há versões estáveis validadas publicadas. As notas oficiais aparecerão automaticamente a cada nova versão.";
      fallback.hidden = false;
    } else {
      status.textContent = state.approved.length + (state.approved.length === 1 ? " versão validada" : " versões validadas") + " · mais recente primeiro.";
      state.approved.forEach((r, i) => list.append(patch(r, i === 0)));
    }
    for (const r of state.withdrawn) $("withdrawn-list").append(patch(r, false));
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
      $("release-fallback").hidden = true; $("older-releases").replaceChildren();
      $("release-title").textContent = "Consultar versão mais recente";
      $("release-status").textContent = "Consultando publicações oficiais…";
    }
    if ($("history-list")) {
      $("history-list").replaceChildren(); $("history-fallback").hidden = true; $("withdrawn-section").hidden = true;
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
        $("older-releases").append(el("p", "note", "Histórico indisponível nesta consulta."));
        $("release-fallback").hidden = false;
      }
      if ($("history-list")) {
        $("history-status").textContent = "Não foi possível consultar as notas oficiais agora. Tente novamente ou consulte o GitHub.";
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