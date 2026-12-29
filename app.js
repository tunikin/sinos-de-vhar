"use strict";
const $=id=>document.getElementById(id);
const rarityNames=["Comum","Mágico","Raro","Épico","Lendário","Mítico"];
const colors=["#c5c1bd","#76ce83","#77aaf4","#bd8bf4","#e5a254","#ef6a86"];
const clsOrder=["carrasco","tecela","predador","guardiao","arauto","engenheiro"];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
let catalog=[],classes={},builds=[],byId=new Map(),currentBuild=new URLSearchParams(location.search).get("build")||"turret",page=1,filtered=[],dialogItem=null,dialogNote="";
const pageSize=24;
const tooltip=$("tooltip"),dialog=$("item-dialog");
const isTouch=()=>matchMedia("(hover:none)").matches;
const className=id=>classes[id]?.name||"Todas as classes";
const icon=(item)=>`<span class="icon" aria-hidden="true" style="--x:${item.atlas%20};--y:${Math.floor(item.atlas/20)}"></span>`;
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
function renderClasses(){
 $("class-grid").innerHTML=clsOrder.map(id=>{
  const c=classes[id],i=byId.get(id+"_mitico");
  return `<article class="class-card class-${id}"><div class="class-model"><div class="class-ring"></div><img src="assets/hero-${id}.webp" alt="Modelo original: ${esc(c.name)}" loading="lazy"><span class="class-resource">${esc(c.resource)}</span></div><div class="class-details">${icon(i)}<h3>${esc(c.name)}</h3><p>${esc(c.story)}</p><button class="game-menu-button" data-class-build="${id}">Selecionar build <span>→</span></button></div></article>`;
 }).join("");
 $("class-grid").querySelectorAll("[data-class-build]").forEach(b=>b.addEventListener("click",()=>{location.href="builds.html?build="+encodeURIComponent(b.dataset.classBuild==="engenheiro"?"turret":b.dataset.classBuild);}));
}
function renderBuild(){
 $("build-tabs").innerHTML=builds.map(b=>`<button role="tab" data-build="${esc(b.id)}" aria-selected="${b.id===currentBuild}" aria-controls="build-panel">${esc(b.id==="turret"?"★ Torreta • Especial":classes[b.cls].name)}</button>`).join("");
 $("build-tabs").querySelectorAll("[data-build]").forEach(b=>b.addEventListener("click",()=>{currentBuild=b.dataset.build;history.replaceState(null,"","?build="+encodeURIComponent(currentBuild));renderBuild();const selected=$("build-tabs").querySelector('[aria-selected="true"]');selected?.focus({preventScroll:true});}));
 const b=builds.find(x=>x.id===currentBuild)||builds[0];
 const gear=b.gear.map(g=>{const i=byId.get(g.id),r=rarity(i);return `<button class="gear-button" data-item="${esc(i.id)}" data-rarity="${r}" data-note="${esc(g.note)}" style="--rarity:${colors[r]}">${icon(i)}<span class="gear-text"><small>${esc(g.slot)} · ${rarityNames[r]}</small><b>${esc(i.name)}</b>${g.note?`<span>${esc(g.note)}</span>`:""}</span></button>`;}).join("");
 const block=(title,text)=>!text?"":`<div class="detail-block"><h4>${esc(title)}</h4><p>${esc(text)}</p></div>`;
 $("build-panel").innerHTML=`<div class="build-head"><div class="build-avatar"><img src="assets/hero-${b.cls}.webp" alt="" loading="lazy"></div><div class="build-heading"><div class="build-tag">${esc(className(b.cls))} · ENDGAME / NÍVEL 40</div><h3>${esc(b.title)}</h3><p>${esc(b.style)}</p></div>${b.id==="turret"?'<div class="build-metric"><strong>104</strong><small>torretas simultâneas em simulação otimizada</small></div>':""}</div><div class="build-layout"><div><h3>Equipamentos recomendados</h3><div class="gear-list">${gear}</div></div><div>${block("Atributos",b.attributes)}${block("Barra de habilidades",b.bar)}${block("Passivas",b.passives)}${block("Sinergia",b.synergy)}${block("Como jogar",b.rotation)}${block("Afixos prioritários",b.affixes)}${block("Alternativas e observações",b.tip?.join(" "))}</div></div>`;
 bindItems($("build-panel"));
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
Promise.all([fetch("assets/catalog.json").then(r=>{if(!r.ok)throw Error("Catálogo indisponível");return r.json();}),fetch("assets/builds.json").then(r=>{if(!r.ok)throw Error("Builds indisponíveis");return r.json();})]).then(([d,b])=>{
 catalog=d.items;classes=d.classes;builds=b;if(!builds.some(x=>x.id===currentBuild))currentBuild="turret";
 for(const i of catalog){byId.set(i.id,i);i.search=norm([i.name,i.cat,className(i.cls),i.desc,...i.fixed_effects,...i.examples.flatMap(e=>e.lines)].join(" "));}
 const option=(value,label)=>`<option value="${esc(value)}">${esc(label)}</option>`;
 if($("class-filter")) $("class-filter").insertAdjacentHTML("beforeend",clsOrder.map(k=>option(k,classes[k].name)).join(""));
 if($("rarity-filter")) $("rarity-filter").insertAdjacentHTML("beforeend",rarityNames.map((n,i)=>option(i,n)).join(""));
 if($("category-filter")) $("category-filter").insertAdjacentHTML("beforeend",[...new Set(catalog.map(i=>i.cat))].sort((a,b)=>a.localeCompare(b,"pt-BR")).map(n=>option(n,n)).join(""));
 if($("class-grid"))renderClasses();if($("build-panel"))renderBuild();if($("item-grid"))applyFilters();
}).catch(e=>{console.error(e);if($("class-grid")) $("class-grid").innerHTML='<p>Não foi possível carregar os dados.</p>';if($("build-panel")) $("build-panel").innerHTML='<p>Não foi possível carregar as builds.</p>';if($("item-grid")) $("item-grid").innerHTML='<p class="empty">Não foi possível carregar o catálogo. Abra o site por um servidor HTTP.</p>';});
