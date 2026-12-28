(function () {
  "use strict";
  const root=document.getElementById("morning");
  if(!root) return;
  const $=id=>document.getElementById(id);
  const title={morning:"06:00 晨報",morning_update:"08:11 資料更新與晨報"};
  const files={morning:"data/2637-morning.json",morning_update:"data/2637-morning-update.json"};
  const statusText={verified:"已查核",partial:"部分查核",status_only:"僅查核狀態"};
  const el=(tag,value,cls)=>{
    const node=document.createElement(tag);
    if(value!==undefined&&value!==null) node.textContent=String(value);
    if(cls) node.className=cls;
    return node;
  };
  const arr=v=>Array.isArray(v)?v:[];
  const str=(v,fallback="—")=>typeof v==="string"&&v.trim()?v:typeof v==="number"&&Number.isFinite(v)?String(v):fallback;
  const dateOk=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s);
  const fmtTime=s=>{if(!s)return "未確認";const v=new Date(s);return Number.isNaN(v.getTime())?"未確認":new Intl.DateTimeFormat("zh-TW",{timeZone:"Asia/Taipei",dateStyle:"medium",timeStyle:"short",hourCycle:"h23"}).format(v);};
  let entries=[],errors=[];
  const safeUrl=s=>{try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null;}catch{return null;}};
  async function get(kind){
    const r=await fetch(files[kind],{cache:"no-cache"});
    if(!r.ok)throw Error("HTTP "+r.status);
    const d=await r.json();
    if(d.schema_version!==1||d.stock_code!=="2637"||d.kind!==kind||!Array.isArray(d.entries))throw Error("JSON schema");
    if(d.entries.some(e=>!e||typeof e.id!=="string"||!dateOk(e.report_date)||!Number.isFinite(Date.parse(e.generated_at))||!Object.hasOwn(statusText,e.status)))throw Error("invalid report");
    return {payload:d,items:d.entries.map(e=>({...e,kind,key:kind+":"+e.id}))};
  }
  function sorted(items){return items.slice().sort((a,b)=>b.report_date.localeCompare(a.report_date)||Date.parse(b.generated_at)-Date.parse(a.generated_at)||a.kind.localeCompare(b.kind));}
  function renderStatus(){
    const box=$("morning-latest");box.replaceChildren();
    for(const kind of Object.keys(files)){
      const latest=entries.find(e=>e.kind===kind);
      const card=el("div",null,"morning-status-item");
      card.append(el("span",title[kind],"sub"),el("strong",latest?latest.report_date:"等待首次同步"));
      card.append(el("p",latest?statusText[latest.status]+" · "+(latest.as_of?"行情截止 "+latest.as_of:"行情未確認"):(errors.includes(kind)?"載入失敗，請稍後重試":"尚無已刊登版本"),"sub"));
      box.append(card);
    }
    $("morning-status").textContent=errors.length
      ? "部分資料檔無法載入："+errors.map(k=>title[k]).join("、")+"。已載入的報告仍可瀏覽。"
      : entries.length?"已載入 "+entries.length+" 個歷史版本，依報告日期由新到舊排列。":"尚無已刊登晨報，等待排程完成查核。";
  }
  function renderReport(entry){
    const box=$("morning-report");box.replaceChildren();
    if(!entry){box.append(el("p","沒有符合此類型的報告，等待下一次同步。","sub"));return;}
    box.append(el("span",statusText[entry.status],"tag"),el("h3",str(entry.headline,"慧洋-KY 晨報")));
    const meta=el("div",null,"morning-meta");
    meta.append(el("span",title[entry.kind]),el("span","報告日 "+entry.report_date),el("span","行情截止 "+str(entry.as_of,"未確認")),el("span","版本 "+fmtTime(entry.generated_at)));
    box.append(meta);
    if(entry.summary)box.append(el("p",entry.summary,"morning-analysis"));
    if(entry.quality_note)box.append(el("p",entry.quality_note,"morning-quality"));
    for(const section of arr(entry.sections)){
      if(!section||typeof section!=="object")continue;
      box.append(el("h4",str(section.title,"研究模組")));
      if(section.analysis)box.append(el("p",section.analysis,"morning-analysis"));
      const rows=arr(section.rows).filter(r=>r&&typeof r==="object");
      if(rows.length){
        const wrap=el("div",null,"scroll"), table=el("table"),thead=el("thead"),tr=el("tr");
        table.setAttribute("aria-label",str(section.title,"研究資料"));
        for(const h of ["指標／項目","數值／狀態","資料日期","來源／查核狀態","說明"]){const th=el("th",h);th.scope="col";tr.append(th);}
        thead.append(tr);table.append(thead);const body=el("tbody");
        for(const r of rows){
          const tr=el("tr");tr.append(el("td",str(r.label)),el("td",str(r.value,"未確認")),el("td",str(r.as_of,"未確認")),el("td",[str(r.source,"未確認"),str(r.status,"")].filter(Boolean).join(" · ")),el("td",str(r.note)));
          body.append(tr);
        }
        table.append(body);wrap.append(table);box.append(wrap);
      }
    }
    const watch=arr(entry.watch_items).filter(x=>typeof x==="string"&&x.trim());
    if(watch.length){box.append(el("h4","後續觀察"));const list=el("ul",null,"morning-watch");watch.forEach(x=>list.append(el("li",x)));box.append(list);}
    const sources=arr(entry.sources).filter(x=>x&&typeof x==="object"&&safeUrl(x.url));
    if(sources.length){box.append(el("h4","公開資料來源"));const list=el("ul",null,"morning-sources");for(const s of sources){const li=el("li"),a=el("a",str(s.label,"公開來源"));a.href=safeUrl(s.url);a.target="_blank";a.rel="noopener noreferrer";li.append(a,document.createTextNode(s.date?" · "+s.date:""));list.append(li);}box.append(list);}
    if(entry.archive_note)box.append(el("p",entry.archive_note,"small"));
  }
  function changeFilter(){
    const kind=$("morning-kind").value, sel=$("morning-history"), previous=sel.value;
    const subset=entries.filter(e=>kind==="all"||kind===e.kind);
    sel.replaceChildren();
    for(const e of subset){const opt=el("option",e.report_date+" · "+title[e.kind]+" · "+statusText[e.status]+" · "+fmtTime(e.generated_at));opt.value=e.key;sel.append(opt);}
    if(!subset.length){const opt=el("option","尚無報告");opt.value="";sel.append(opt);}
    sel.disabled=!subset.length;
    if(subset.some(e=>e.key===previous))sel.value=previous;
    else if(subset.length)sel.value=subset[0].key;
    renderReport(subset.find(e=>e.key===sel.value));
  }
  $("morning-kind").addEventListener("change",changeFilter);
  $("morning-history").addEventListener("change",()=>renderReport(entries.find(e=>e.key===$("morning-history").value)));
  Promise.allSettled(Object.keys(files).map(get)).then(results=>{
    entries=sorted(results.flatMap((r,i)=>{if(r.status==="fulfilled")return r.value.items;errors.push(Object.keys(files)[i]);return [];}));
    renderStatus();changeFilter();
    results.forEach((r,i)=>{if(r.status==="fulfilled")window.ResearchUnread?.record(Object.keys(files)[i],r.value.payload)});
  });
})();
