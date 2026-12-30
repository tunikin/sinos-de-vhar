"use strict";
const $=id=>document.getElementById(id);
const rarityNames=["Comum","Mágico","Raro","Épico","Lendário","Mítico"];
const colors=["#c5c1bd","#76ce83","#77aaf4","#bd8bf4","#e5a254","#ef6a86"];
const clsOrder=["carrasco","tecela","predador","guardiao","arauto","engenheiro"];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
let catalog=[],catalogAffix={hp_pct:"Vida (%)",dmg_pct:"Dano (%)",lifesteal:"Roubo de vida (%)",regen_pct:"Regeneração (%)",cdr:"Redução de recarga (%)",crit:"Chance crítica (%)",critdmg:"Dano crítico (%)",speed_pct:"Velocidade (%)",armor:"Armadura"},classes={},builds=[],byId=new Map(),currentBuild=new URLSearchParams(location.search).get("build")||"",currentClass=new URLSearchParams(location.search).get("class")||"",currentTier="",page=1,filtered=[],dialogItem=null,dialogNote="";
const pageSize=24;
const tooltip=$("tooltip"),dialog=$("item-dialog");
const isTouch=()=>matchMedia("(hover:none)").matches;
const className=id=>classes[id]?.name||"Todas as classes";
const icon=(item)=>item.sheet==="quest"?`<span class="icon quest-icon" aria-hidden="true" style="--x:${item.atlas%7};--y:${Math.floor(item.atlas/7)}"></span>`:`<span class="icon" aria-hidden="true" style="--x:${item.atlas%20};--y:${Math.floor(item.atlas/20)}"></span>`;
const rarity=(i,r)=>r===""||r==null?Number(i.max):Number(r);
const example=(i,r)=>i.examples.find(a=>Number(a.rarity)===Number(r))||i.examples[i.examples.length-1];
function itemRows(i,r){const ex=example(i,r);return ex.lines.filter((l,j)=>j!==0&&!l.startsWith("Este equipamento é exclusivo")&&!l.startsWith("Nível insuficiente")).map(l=>{
 let kind=l.startsWith("◆")||l.startsWith("Poder:")||l.startsWith("Habilidade:")?"effect":l==="Atributos secundários"||l.includes("ITEM MÍTICO")?"legend":l.startsWith("+")?"secondary":l===i.desc?"description":"";
 return `<div class="${kind}">${esc(l)}</div>`;
}).join("");}
function detail(i,r,note="",withSelector=false){
 const ex=example(i,r);
 const info=i.slot?"Exemplo real do jogo; atributos variam conforme nível, raridade, afixos e aprimoramento. Efeitos fixos não dependem de uma rolagem.":"Dados do catálogo e ficha original do jogo.";
 const selector=withSelector&&i.examples.length>1?`<label class="variant">Raridade do exemplar <select id="dialog-rarity">${i.examples.map(a=>`<option value="${a.rarity}" ${Number(a.rarity)===r?"selected":""}>${rarityNames[a.rarity]}</option>`).join("")}</select></label>`:"";
 return `<div class="tip-head">${icon(i)}<div><h3 ${withSelector?'id="dialog-title"':""}>${esc(i.name)}</h3><p>${esc(rarityNames[r])} · ${esc(className(i.cls))}</p></div></div>${selector}${note?`<div class="note" style="margin:9px 0;font-size:12px"><strong>Prioridade da build:</strong> ${esc(note)}</div>`:""}<div class="tip-lines">${itemRows(i,r)}</div><p class="tip-note">${esc(info)}${!withSelector?" Clique ou toque para abrir a ficha completa.":""}</p>`;
}
function hideTip(){tooltip.hidden=true;}
function showTip(el,i,r,note){
 if(isTouch()||dialog.open)return;
 tooltip.style.setProperty("--rarity",colors[r]);tooltip.innerHTML=detail(i,r,note);tooltip.hidden=false;
 const rect=el.getBoundingClientRect(),w=tooltip.offsetWidth,h=tooltip.offsetHeight;
 let left=rect.right+10;
 if(left+w>innerWidth-8)left=rect.left-w-10;
 if(left<8)left=Math.max(8,Math.min(rect.left,innerWidth-w-8));
 let top=Math.max(8,Math.min(rect.top,innerHeight-h-8));
 tooltip.style.left=left+"px";tooltip.style.top=top+"px";
}
function openDialog(i,r,note=""){
 hideTip();dialogItem=i;dialogNote=note;
 dialog.style.setProperty("--rarity",colors[r]);
 $("dialog-body").innerHTML=detail(i,r,note,true);
 if(!dialog.open)dialog.showModal();
 const choice=$("dialog-rarity");if(choice)choice.addEventListener("change",()=>openDialog(dialogItem,Number(choice.value),dialogNote));
}
$("close-dialog").addEventListener("click",()=>dialog.close());
dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
window.addEventListener("scroll",hideTip,{passive:true});
window.addEventListener("resize",hideTip);
function bindItems(parent){
 parent.querySelectorAll("[data-item]").forEach(el=>{
  const i=byId.get(el.dataset.item);if(!i)return;
  const r=rarity(i,el.dataset.rarity),note=el.dataset.note||"";
  el.addEventListener("pointerenter",()=>showTip(el,i,r,note));
  el.addEventListener("pointerleave",hideTip);el.addEventListener("focus",()=>showTip(el,i,r,note));el.addEventListener("blur",hideTip);
  el.addEventListener("click",()=>openDialog(i,r,note));
 });
}
const fmt=n=>Number(n).toLocaleString("pt-BR",{maximumFractionDigits:2});
function classSkills(c,id){
 const row=clsOrder.indexOf(id);
 const skillHtml=c.skills.map((skill,k)=>{const e=skill.endgame||skill;return `<li><span class="skill-icon" aria-hidden="true" style="--x:${k};--y:${row}"></span><div><strong>${esc(skill.name)}</strong><small>Nv. ${skill.unlock} · ${esc(skill.element)}</small><span>${esc(skill.desc)}</span><small>Nv. 40 (base): ${fmt(e.cd)} s · ${fmt(e.cost)} ${esc(c.resource)}${["heal","buff"].includes(skill.type)?"":` · dano ×${fmt(e.dmg)}`}</small></div></li>`;}).join("");
 const pass=c.passives.map(p=>`<li>${esc(p[0])} <span>· ${esc(catalogAffix[p[1]]||p[1])} ${fmt(p[2])} por ponto</span></li>`).join("");
 return `<details class="class-skills"><summary>Habilidades e passivas</summary><p>Valores-base no nível 40, incluindo o balanceamento gradual. Ranks, itens e afixos podem modificar custos, dano e recarga; os números não são do personagem equipado.</p><ul>${skillHtml}</ul><h4>Passivas</h4><ul class="passive-list">${pass}</ul></details>`;
}
function renderClasses(){
 $("class-grid").innerHTML=clsOrder.map(id=>{
  const c=classes[id],i=byId.get(id+"_mitico");
  return `<article class="class-card class-${id}"><div class="class-model"><div class="class-ring"></div><img src="assets/hero-${id}.webp" alt="Modelo original: ${esc(c.name)}" loading="lazy"><span class="class-resource">${esc(c.resource)}</span></div><div class="class-details">${icon(i)}<h3>${esc(c.name)}</h3><p>${esc(c.story)}</p>${classSkills(c,id)}<button class="game-menu-button" data-class-build="${id}">Ver builds <span>→</span></button></div></article>`;
 }).join("");
 $("class-grid").querySelectorAll("[data-class-build]").forEach(b=>b.addEventListener("click",()=>{location.href="builds.html?class="+encodeURIComponent(b.dataset.classBuild);}));
}
const tiers=["S","A","B","C","D"];
const liveRank=b=>b.rank_version==="0.8.6";
const rankLabel=b=>liveRank(b)?"atual":"histórico";
const badge=b=>`<span class="tier tier-${esc(b.tier||"pending")}" aria-label="Tier ${rankLabel(b)} ${esc(b.tier||"pendente")}">${esc(b.tier||"—")}</span>`;
function rankSummary(b){
 const results=b.tower||[],passed=results.filter(x=>x.cleared);
 return passed.length?`${Math.max(...passed.map(x=>x.floor))}º andar concluído · ${passed.length}/${results.length} desafios`:results.length?`0/${results.length} desafios concluídos`:"Resultado em avaliação";
}
function rankCards(list,el){
 el.innerHTML=list.map(b=>`<button class="rank-card" data-build="${esc(b.id)}" aria-selected="${b.id===currentBuild}" aria-controls="build-panel">
 ${badge(b)}<div><strong>${esc(b.title)}</strong><small>${esc(rankSummary(b))} · #${b.rankOrder} ${rankLabel(b)}</small><span>${esc(b.style)}</span></div><span class="rank-arrow">⟶</span></button>`).join("");
 el.querySelectorAll("[data-build]").forEach(button=>button.addEventListener("click",()=>{currentBuild=button.dataset.build;history.replaceState(null,"","?class="+encodeURIComponent(currentClass)+"&build="+encodeURIComponent(currentBuild));renderBuild();el.querySelector('[aria-selected="true"]')?.focus({preventScroll:true});}));
}
function renderBuild(){
 const choice=$("build-class-picker"),head=$("build-class-head"),legend=$("tier-legend"),list=$("build-tabs"),panel=$("build-panel");
 if(!classes[currentClass]){
  currentClass="";currentBuild="";currentTier="";head.hidden=true;legend.hidden=true;list.hidden=true;panel.hidden=true;choice.hidden=false;
  choice.innerHTML=clsOrder.map(id=>{const bs=builds.filter(b=>b.cls===id).sort((a,b)=>tiers.indexOf(a.tier)-tiers.indexOf(b.tier));return `<a class="build-class-card class-${id}" href="?class=${id}"><div class="class-pick-art"><img src="assets/hero-${id}.webp" alt="" loading="lazy"></div><div><h3>${esc(className(id))}</h3><p>${bs.length} builds · melhor tier ${bs[0]?.tier||"em avaliação"} · ${bs.every(liveRank)?"v0.8.6":"referência"}</p><span>Ver builds →</span></div></a>`;}).join("");
  return;
 }
 choice.hidden=true;head.hidden=false;legend.hidden=false;list.hidden=false;
 const sorted=builds.filter(b=>b.cls===currentClass).sort((a,b)=>(tiers.indexOf(a.tier)<0?9:tiers.indexOf(a.tier))-(tiers.indexOf(b.tier)<0?9:tiers.indexOf(b.tier))||(a.rankOrder??999)-(b.rankOrder??999));
 head.innerHTML=`<a class="back-link" href="builds.html">← Todas as classes</a><div class="rank-class-header"><img src="assets/hero-${currentClass}.webp" alt=""><div><p class="eyebrow">TIER LIST · TORRE DO INFINITO</p><h3>${esc(className(currentClass))}</h3><p>${sorted.length} builds especializadas · Tormento V</p></div></div>`;
 legend.innerHTML=`<div class="tier-controls"><button data-tier="" aria-pressed="${currentTier===""}">Todos</button>${tiers.map(t=>`<button data-tier="${t}" aria-pressed="${currentTier===t}"><span class="tier mini tier-${t}">${t}</span> ${sorted.filter(b=>b.tier===t).length}</button>`).join("")}</div><details class="rank-method"><summary>Como o ranking da Torre foi calculado?</summary><p>${esc(window.towerMethod||"Testes isolados na Torre, com equipamento de endgame. O ranking não é uma garantia de progressão contínua.")}</p></details>`;
 legend.querySelectorAll("[data-tier]").forEach(button=>button.addEventListener("click",()=>{currentTier=button.dataset.tier;const shown=sorted.filter(b=>!currentTier||b.tier===currentTier);if(!shown.some(b=>b.id===currentBuild))currentBuild=shown[0]?.id||"";renderBuild();}));
 const visible=sorted.filter(b=>!currentTier||b.tier===currentTier);
 if(!visible.length){list.innerHTML='<p class="empty">Nenhuma build desta classe neste tier.</p>';panel.hidden=true;return;}
 panel.hidden=false;
 if(!visible.some(b=>b.id===currentBuild))currentBuild=visible[0].id;
 rankCards(visible,list);
 const b=visible.find(x=>x.id===currentBuild);
 const gear=b.gear.map(g=>{const i=byId.get(g.id),r=rarity(i,g.rarity);return `<button class="gear-button" data-item="${esc(i.id)}" data-rarity="${r}" data-note="${esc(g.note)}" style="--rarity:${colors[r]}">${icon(i)}<span class="gear-text"><small>${esc(g.slot)} · ${rarityNames[r]}</small><b>${esc(i.name)}</b>${g.note?`<span>${esc(g.note)}</span>`:""}</span></button>`;}).join("");
 const block=(title,text)=>!text?"":`<div class="detail-block"><h4>${esc(title)}</h4><p>${esc(text)}</p></div>`;
 const resultRows=(b.tower||[]).map(r=>`<tr><th scope="row">${r.floor}º</th><td class="${r.cleared?"pass":"fail"}">${r.cleared?"Concluído":r.dead?"Derrota":"Limite de tempo"}</td><td>${Number(r.seconds).toLocaleString("pt-BR")} s</td><td>${r.kills}</td><td>${r.potions}</td><td>${Number(r.hp_percent).toLocaleString("pt-BR")}%</td></tr>`).join("");
 const video=b.video?`<video class="build-gameplay" controls playsinline preload="none" ${b.poster?`poster="${esc(b.poster)}"`:""} aria-label="Gameplay de ${esc(b.title)}"><source src="${esc(b.video)}" type="video/mp4"></video><p class="fine">${b.video_version==="0.8.6"?"Gameplay v0.8.6 · 60 FPS nativos.":"Gameplay de referência de versão anterior, capturada na Torre."} ${esc(b.videoCaption||"")}</p>`:`<div class="pending-video"><span>▶</span><p>Gravação específica em preparação.</p></div>`;
 panel.innerHTML=`<div class="build-head"><div class="build-avatar"><img src="assets/hero-${b.cls}.webp" alt="" loading="lazy"></div><div class="build-heading"><div class="build-tag">${esc(className(b.cls))} · ENDGAME / NÍVEL 40</div><h3>${esc(b.title)}</h3><p>${esc(b.style)}</p></div>${badge(b)}</div>
 <div class="tower-evidence"><div><h3>Gameplay da build</h3>${video}</div><div><h3>Desempenho ${liveRank(b)?"na Torre · v0.8.6":"histórico na Torre"}</h3><p class="tower-summary">${esc(rankSummary(b))}</p><div class="tower-table-wrap"><table class="tower-table"><thead><tr><th>Andar</th><th>Resultado</th><th>Tempo</th><th>Abates</th><th>Poções</th><th>Vida mín.</th></tr></thead><tbody>${resultRows||'<tr><td colspan="6">Avaliação pendente</td></tr>'}</tbody></table></div><p class="fine">Vida mínima durante o combate, não vida restante. ${liveRank(b)?"Testes isolados na v0.8.6, com controle automatizado. Não representam uma subida contínua.":"Testes isolados anteriores à v0.8.6; não revalidados após o balanceamento."}</p></div></div>
 <div class="build-layout"><div><h3>Equipamentos recomendados</h3><div class="gear-list">${gear}</div></div><div>${block("Atributos",b.attributes)}${block("Barra de habilidades",b.bar)}${block("Passivas",b.passives)}${block("Sinergia",b.synergy)}${block("Como jogar",b.rotation)}${block("Afixos prioritários",b.affixes)}${block("Alternativas e observações",b.tip?.join(" "))}</div></div>`;
 bindItems(panel);
}
function applyFilters(resetPage=true){
 if(resetPage)page=1;hideTip();
 const search=norm($("search").value),c=$("class-filter").value,r=$("rarity-filter").value,k=$("category-filter").value;
 filtered=catalog.filter(i=>(!search||i.search.includes(search))&&(!c||i.cls===c)&&(!k||i.cat===k)&&(r===""||(+r>=i.min&&+r<=i.max)));
 const sort=$("sort").value;
 filtered.sort((a,b)=>sort==="name"?a.name.localeCompare(b.name,"pt-BR"):rarity(b,r)-rarity(a,r)||a.name.localeCompare(b.name,"pt-BR"));
 renderCatalog();
}
function renderCatalog(){
 const r=$("rarity-filter").value,total=filtered.length,pages=Math.max(1,Math.ceil(total/pageSize));page=Math.min(pages,Math.max(1,page));
 const start=(page-1)*pageSize,end=Math.min(total,start+pageSize);
 $("count").textContent=total?`Mostrando ${start+1}–${end} de ${total} itens`:"Nenhum item encontrado";
 $("page-info").textContent=`Página ${page} de ${pages}`;$("prev").disabled=page===1;$("next").disabled=page===pages;
 $("item-grid").innerHTML=total?filtered.slice(start,end).map(i=>{
  const rr=rarity(i,r);
  return `<button type="button" class="item-card" style="--rarity:${colors[rr]}" data-item="${esc(i.id)}" data-rarity="${rr}" aria-label="${esc(i.name)}, ${rarityNames[rr]}. Ver detalhes">${icon(i)}<span class="rarity-name">${rarityNames[rr]}</span><strong>${esc(i.name)}</strong><small>${esc(i.cls?className(i.cls):i.cat)}</small></button>`;
 }).join(""):'<p class="empty">Nenhum item corresponde aos filtros. Tente alterar a busca.</p>';
 bindItems($("item-grid"));
}
for(const id of ["class-filter","rarity-filter","category-filter","sort"])$(id)?.addEventListener("change",()=>applyFilters());
$("search")?.addEventListener("input",()=>applyFilters());
$("reset")?.addEventListener("click",()=>{for(const id of ["search","class-filter","rarity-filter","category-filter"])$(id).value="";$("sort").value="rarity";applyFilters();});
$("prev")?.addEventListener("click",()=>{page--;renderCatalog();$("item-grid").scrollIntoView({block:"start",behavior:"smooth"});});
$("next")?.addEventListener("click",()=>{page++;renderCatalog();$("item-grid").scrollIntoView({block:"start",behavior:"smooth"});});
Promise.all([fetch("assets/catalog.json?v=6").then(r=>{if(!r.ok)throw Error("Catálogo indisponível");return r.json();}),fetch("assets/builds.json?v=7").then(r=>{if(!r.ok)throw Error("Builds indisponíveis");return r.json();})]).then(([d,b])=>{
 catalog=d.items;classes=d.classes;builds=b;
 const versionNote=$("build-version-note"); if(versionNote){const vc=builds.filter(x=>x.video_version==="0.8.6").length,rc=builds.filter(liveRank).length;versionNote.innerHTML=`<strong>Versão 0.8.6:</strong> ${vc}/${builds.length} gameplays novas em 60 FPS nativos. ${rc===builds.length?"Ranking revalidado em 108 desafios com controle automatizado, sem invulnerabilidade.":"O ranking ainda é referência histórica, não revalidado para todas as builds."}`; }
 if(currentBuild){const selected=builds.find(x=>x.id===currentBuild);if(selected)currentClass=selected.cls;else currentBuild="";} if(!clsOrder.includes(currentClass))currentClass=""; window.towerMethod=builds[0]?.ranking_method||"";
 for(const i of catalog){byId.set(i.id,i);i.search=norm([i.name,i.cat,className(i.cls),i.desc,...i.fixed_effects,...i.examples.flatMap(e=>e.lines)].join(" "));}
 const option=(value,label)=>`<option value="${esc(value)}">${esc(label)}</option>`;
 if($("class-filter")) $("class-filter").insertAdjacentHTML("beforeend",clsOrder.map(k=>option(k,classes[k].name)).join(""));
 if($("rarity-filter")) $("rarity-filter").insertAdjacentHTML("beforeend",rarityNames.map((n,i)=>option(i,n)).join(""));
 if($("category-filter")) $("category-filter").insertAdjacentHTML("beforeend",[...new Set(catalog.map(i=>i.cat))].sort((a,b)=>a.localeCompare(b,"pt-BR")).map(n=>option(n,n)).join(""));
 if($("class-grid"))renderClasses();if($("build-panel"))renderBuild();if($("item-grid"))applyFilters();
}).catch(e=>{console.error(e);if($("class-grid")) $("class-grid").innerHTML='<p>Não foi possível carregar os dados.</p>';if($("build-panel")) $("build-panel").innerHTML='<p>Não foi possível carregar as builds.</p>';if($("item-grid")) $("item-grid").innerHTML='<p class="empty">Não foi possível carregar o catálogo. Abra o site por um servidor HTTP.</p>';});

