(() => {
"use strict";
const table=document.getElementById("freight"),status=document.getElementById("freight-status"),note=document.getElementById("freight-note"),select=document.getElementById("freight-history"),label=document.getElementById("freight-label");
if(!table||!status||!note||!select)return;
const disclaimer=note.textContent;
const codes=["BDI","BCI","BPI","BSI","BHSI","SCFI","CCFI"];
const analysisCards=document.getElementById("freight-analysis-cards"),analysisSummary=document.getElementById("freight-analysis-summary");
function e(tag,text,cls){const x=document.createElement(tag);if(text!==undefined&&text!==null)x.textContent=String(text);if(cls)x.className=cls;return x}
function add(parent,tag,text,cls){const child=e(tag,text,cls);parent.append(child);return child}
function safeSource(parent,factor){
 if(!factor||!factor.source_url||!factor.source_label)return;
 try{const url=new URL(factor.source_url);if(!["https:","http:"].includes(url.protocol))return;
 const link=e("a",factor.source_label);link.href=url.href;link.target="_blank";link.rel="noopener noreferrer";parent.append(document.createTextNode(" · "),link)}catch{}
}
function directionClass(direction){return direction==="偏多"?"freight-up":direction==="偏空"?"freight-down":"freight-flat"}
function formatForecast(parent,forecast,horizon){
 const box=e("div",null,"freight-forecast-box");parent.append(box);
 add(box,"div",horizon,"sub");
 const valid=["偏多","偏空","盤整","證據不足"];
 const direction=valid.includes(forecast?.direction)?forecast.direction:"證據不足";
 add(box,"strong",direction,directionClass(direction));
 if(forecast?.target_window)add(box,"div",forecast.target_window,"sub");
 if(["高","中","低"].includes(forecast?.confidence)&&direction!=="證據不足")add(box,"div","信心："+forecast.confidence,"sub");
 if(forecast?.rationale)add(box,"p",forecast.rationale);
}
function renderAnalysis(entry){
 if(!analysisCards||!analysisSummary)return;
 analysisCards.replaceChildren();
 const available=(entry.indices||[]).some(x=>x&&x.analysis&&typeof x.analysis==="object");
 analysisSummary.textContent=entry.analysis_summary||(available?"本次分析以已核實的獨立公開市場資訊為基礎。":"此歷史紀錄尚未附方向分析。");
 if(!available)return;
 for(const code of codes){
  const datum=(entry.indices||[]).find(x=>x&&x.code===code);
  const a=datum?.analysis;
  const card=e("article",null,"freight-analysis-card");analysisCards.append(card);
  add(card,"h5",code);
  add(card,"div","基準日："+(a?.as_of||entry.date||"未確認")+" ｜ 指數發布日："+(datum?.as_of||"未確認"),"sub");
  add(card,"p",a?.summary||"本期證據不足／未完成分析。");
  const forecasts=e("div",null,"freight-forecast-grid");card.append(forecasts);
  formatForecast(forecasts,a?.next_release,"下一發布期");
  formatForecast(forecasts,a?.short_term,"未來 1–2 週");
  if(Array.isArray(a?.factors)&&a.factors.length){
   const list=e("ul",null,"freight-factors");card.append(list);
   for(const f of a.factors.slice(0,4)){
    if(!f?.label||!f?.text)continue;
    const li=e("li");list.append(li);
    add(li,"strong",f.label+"："+(f.impact||"影響未確認"),directionClass(f.impact));
    add(li,"div",f.text);
    const source=add(li,"div",f.as_of?"資料日："+f.as_of:"資料日未確認","sub");safeSource(source,f);
   }
  }
  if(a?.invalidation)add(card,"p","失效條件："+a.invalidation,"cross-note");
  if(a?.basis_note)add(card,"p",a.basis_note,"sub");
  if(a?.review)add(card,"p","前期檢討："+a.review,"sub");
 }
}
function render(entry){
 if(!entry)return;
 status.textContent="查核時間："+entry.checked_at+"（台灣時間）";
 for(const code of codes){
  const row=table.querySelector('[data-freight="'+code+'"]');if(!row)continue;
  const datum=(entry.indices||[]).find(x=>x&&x.code===code);
  const date=row.querySelector('[data-field="as_of"]'),cell=row.querySelector('[data-field="status"]');
  date.textContent=datum&&datum.as_of?datum.as_of:"未確認";
  cell.textContent=datum?.status||"未確認";
  if(datum?.note){const small=document.createElement("div");small.className="sub";small.textContent=datum.note;cell.append(small)}
  if(datum?.public_value_authorized===true&&typeof datum?.value==="number"&&Number.isFinite(datum.value)&&typeof datum?.license_url==="string"&&/^https:\/\//.test(datum.license_url)){
    const div=document.createElement("div");div.textContent=datum.value.toLocaleString("zh-TW")+" 點"+(typeof datum.change_pct==="number"&&Number.isFinite(datum.change_pct)?"（"+(datum.change_pct>0?"+":"")+datum.change_pct.toFixed(2)+"%）":"");cell.append(div);
    const a=document.createElement("a");a.href=datum.license_url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="轉載權利來源";a.className="sub";cell.append(a);
  }
 }
 note.textContent=disclaimer+(entry.quality_note?" 本次："+entry.quality_note:"");
 renderAnalysis(entry);
}
fetch("data/cross-year-freight.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()}).then(json=>{
 if(json.schema_version!==1||json.kind!=="freight"||!Array.isArray(json.entries))throw Error("Invalid archive");
 const entries=json.entries.filter(e=>e&&typeof e.date==="string"&&typeof e.checked_at==="string"&&Array.isArray(e.indices)&&e.date>="2026-12-28"&&e.date<="2027-02-28").sort((a,b)=>b.date.localeCompare(a.date)||b.checked_at.localeCompare(a.checked_at));
 if(!entries.length)return;
 for(let i=0;i<entries.length;i++){const opt=document.createElement("option");opt.value=String(i);opt.textContent=(i===0?"最新 · ":"")+entries[i].date+" | "+entries[i].checked_at;select.append(opt)}
 select.hidden=false;label.hidden=false;select.addEventListener("change",()=>render(entries[Number(select.value)]));render(entries[0]);
}).catch(()=>{status.textContent="暫時無法讀取查核紀錄；請使用下方官方來源查詢。"});
})();