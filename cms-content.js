// ZKO Ústí nad Orlicí – doplňkový renderer obsahu spravovaného přes Pages CMS.
(function(){
  "use strict";
  const get = (s, root=document) => root.querySelector(s);
  function node(tag, className, value){
    const x=document.createElement(tag);
    if(className) x.className=className;
    if(value!==undefined && value!==null)x.textContent=String(value);
    return x;
  }
  function safeLink(raw){
    if(typeof raw!=="string") return "";
    const v=raw.trim();
    if(/^https:\/\/[^ ]+$/i.test(v))return v;
    if(/^\/(?!\/)[^ ]*$/.test(v))return v;
    if(/^#[a-z0-9_-]+$/i.test(v))return v;
    return "";
  }
  function safePhoto(raw){
    const url=safeLink(raw);
    return (url && url!=="#" && !url.startsWith("#"))?url:"";
  }
  function good(item){
    return item && typeof item==="object" && item.zverejnit!==false;
  }
  function dateFormat(raw){
    const v=String(raw||"");
    const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(v);
    if(!m)return v;
    const d=new Date(Number(m[1]), Number(m[2])-1, Number(m[3]));
    return Number.isNaN(d.getTime())?v:d.toLocaleDateString("cs-CZ",{day:"numeric",month:"long",year:"numeric"});
  }
  async function getJSON(path){
    try{
      const res=await fetch(path,{cache:"no-store"});
      if(!res.ok) return null;
      const data=await res.json();
      return data && typeof data==="object"?data:null;
    }catch(err){
      console.warn("ZKO: data pro sekci nejsou dostupná",path,err);
      return null;
    }
  }
  function renderNews(data){
    const root=get("#aktuality .news-grid");
    if(!root || !Array.isArray(data?.items))return;
    const entries=data.items.filter(x=>good(x)&&String(x.nazev||"").trim()).sort((a,b)=>String(b.datum||"").localeCompare(String(a.datum||""))).slice(0,12);
    if(!entries.length)return; // Beze zpráv ponechá výchozí informační karty.
    const frag=document.createDocumentFragment();
    for(const entry of entries){
      const art=node("article","news-card");
      art.append(node("span","news-type",entry.kategorie||"AKTUALITA ZKO"));
      const visual=node("div","news-art");
      const photo=safePhoto(entry.fotografie);
      if(photo){
        visual.style.backgroundImage="linear-gradient(180deg,rgba(8,30,17,.08),rgba(8,30,17,.45)),url("+JSON.stringify(photo)+")";
        visual.style.backgroundPosition="center";
        visual.style.backgroundSize="cover";
      }
      visual.append(node("span","",dateFormat(entry.datum)));
      art.append(visual,node("h3","",entry.nazev),node("p","",entry.text||""));
      const link=safeLink(entry.odkaz);
      if(link){
        const a=node("a","","Více informací ↗");
        a.href=link;
        if(link.startsWith("https://")){a.target="_blank";a.rel="noopener noreferrer";}
        art.append(a);
      }
      frag.append(art);
    }
    root.replaceChildren(frag);
  }
  function styleCalendar(){
    if(get("#zko-calendar-style"))return;
    const style=node("style");style.id="zko-calendar-style";
    style.textContent=".zko-calendar{padding:60px 0;background:#f7f8f4}.zko-calendar h2{color:#183d2d;font-size:clamp(30px,4vw,47px);margin:7px 0 25px;line-height:1.13}.zko-calendar-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.zko-event{background:white;border:1px solid #dfe7df;border-radius:16px;padding:24px;min-width:0}.zko-event-date{font-size:13px;font-weight:800;letter-spacing:.04em;color:#9b7443}.zko-event h3{color:#193d2d;font-size:21px;line-height:1.3;margin:10px 0}.zko-event p{color:#536b5c;line-height:1.65;margin:10px 0}.zko-event-meta{font-size:13px!important;font-weight:700}.zko-event-photo{height:170px;width:100%;object-fit:cover;border-radius:10px;margin-bottom:12px}.zko-event-link{display:inline-block;margin-top:8px;font-weight:750;color:#16573d;text-decoration:underline;text-underline-offset:3px}.zko-event-empty{color:#526a5b;margin:0}@media(max-width:900px){.zko-calendar-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.zko-calendar{padding:42px 0}.zko-calendar-grid{grid-template-columns:1fr}}";
    document.head.append(style);
  }
  function renderCalendar(data){
    if(!Array.isArray(data?.items))return;
    const anchor=get("#aktuality");
    if(!anchor)return;
    const events=data.items.filter(x=>good(x)&&String(x.nazev||"").trim()&&/^\d{4}-\d{2}-\d{2}/.test(String(x.datum||"")));
    events.sort((a,b)=>String(a.datum).localeCompare(String(b.datum)));
    const today = new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Prague"});
    const upcoming=events.filter(x=>String(x.datum).slice(0,10)>=today).slice(0,12);
    styleCalendar();
    let section=get("#kalendar");
    if(!section){
      section=node("section","section zko-calendar");
      section.id="kalendar";section.setAttribute("aria-labelledby","zko-calendar-title");
      const wrap=node("div","shell");
      wrap.append(node("div","eyebrow dark","PLÁNOVANÉ AKCE"));
      const h=node("h2","", "Kalendář akcí ZKO");
      h.id="zko-calendar-title";wrap.append(h);
      const grid=node("div","zko-calendar-grid");
      wrap.append(grid);section.append(wrap);
      anchor.insertAdjacentElement("afterend",section);
      const nav=get("#nav");
      if(nav&&!get('a[href="#kalendar"]',nav)){
        const link=node("a","nav-link","Kalendář");
        link.href="#kalendar";
        const act=get('a[href="#aktuality"]',nav);
        if(act)act.insertAdjacentElement("afterend",link);else nav.append(link);
        link.addEventListener("click",()=>{
          nav.classList.remove("is-open");
          const toggle=get("#menuToggle");
          if(toggle)toggle.setAttribute("aria-expanded","false");
        });
      }
    }
    const grid=get(".zko-calendar-grid",section);
    if(!grid)return;
    if(!upcoming.length){
      const empty=node("p","zko-event-empty","Aktuálně zde nejsou zveřejněny žádné nadcházející akce. Termíny budeme průběžně doplňovat.");
      grid.replaceChildren(empty);return;
    }
    const frag=document.createDocumentFragment();
    for(const entry of upcoming){
      const art=node("article","zko-event");
      const src=safePhoto(entry.fotografie);
      if(src){
        const img=node("img","zko-event-photo");
        img.src=src;img.alt=entry.nazev;img.loading="lazy";
        art.append(img);
      }
      art.append(node("span","zko-event-date",dateFormat(entry.datum)));
      art.append(node("h3","",entry.nazev));
      const meta=[entry.cas,entry.misto].filter(Boolean).join(" · ");
      if(meta)art.append(node("p","zko-event-meta",meta));
      if(entry.popis)art.append(node("p","",entry.popis));
      const link=safeLink(entry.odkaz);
      if(link){
        const a=node("a","zko-event-link","Více informací ↗");
        a.href=link;
        if(link.startsWith("https://")){a.target="_blank";a.rel="noopener noreferrer";}
        art.append(a);
      }
      frag.append(art);
    }
    grid.replaceChildren(frag);
  }
  function renderHistory(data){
    if(!data||typeof data!=="object")return;
    const sec=get("#historie");
    if(!sec)return;
    const intro=get(".zko-history-intro p",sec);
    if(intro && typeof data.uvod==="string" && data.uvod.trim())intro.textContent=data.uvod;
    if(!Array.isArray(data.items))return;
    const cards=get(".zko-history-grid",sec);
    if(!cards)return;
    const frag=document.createDocumentFragment();
    for(const entry of data.items.filter(x=>good(x)&&String(x.nazev||"").trim())){
      const card=node("article","zko-history-card");
      const photo=safePhoto(entry.fotografie);
      if(photo){
        const link=node("a","zko-history-photo");
        link.href=photo;link.target="_blank";link.rel="noopener";
        link.setAttribute("aria-label","Otevřít původní fotografii: "+entry.nazev);
        const img=node("img");
        img.src=photo;img.loading="lazy";img.decoding="async";img.alt="Kronika ZKO: "+entry.nazev;
        link.append(img);card.append(link);
      }
      if(entry.obdobi)card.append(node("span","zko-history-date",entry.obdobi));
      card.append(node("h3","",entry.nazev));
      if(entry.text)card.append(node("p","",entry.text));
      frag.append(card);
    }
    cards.replaceChildren(frag);
  }
  function renderGallery(data){
    if(!Array.isArray(data?.items))return;
    const grid=get("#galerie .gallery-feature-grid");
    if(!grid)return;
    const entries=data.items.filter(x=>good(x)&&String(x.nazev||"").trim()&&safePhoto(x.fotografie));
    if(!entries.length)return;
    const frag=document.createDocumentFragment();
    for(const entry of entries){
      const photo=safePhoto(entry.fotografie),title=String(entry.nazev);
      const btn=node("button","gallery-feature-card");
      btn.type="button";btn.dataset.photo=photo;btn.dataset.caption=title;
      btn.setAttribute("aria-label","Zvětšit fotografii: "+title);
      const img=node("img");
      img.src=photo;img.alt=entry.popis||title;img.loading="lazy";img.decoding="async";
      btn.append(img,node("span","gallery-feature-caption",title));
      btn.addEventListener("click",()=>{
        const dlg=get("#galleryDialog"),large=get("#dialogImage"),caption=get("#dialogCaption");
        if(!dlg||!large||!caption)return;
        large.src=photo;large.alt=entry.popis||title;caption.textContent=title;
        if(typeof dlg.showModal==="function"&&!dlg.open)dlg.showModal();
      });
      frag.append(btn);
    }
    grid.replaceChildren(frag);
  }
  async function init(){
    const paths=["/content/aktuality.json","/content/akce.json","/content/historie.json","/content/galerie.json"];
    const all=await Promise.all(paths.map(getJSON));
    const handlers=[renderNews,renderCalendar,renderHistory,renderGallery];
    for(let i=0;i<handlers.length;i++){
      if(all[i])try{handlers[i](all[i]);}catch(error){console.warn("ZKO: chybná data sekce",paths[i],error);}
    }
    document.documentElement.dataset.zkoExtendedCms="ready";
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();