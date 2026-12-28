(() => {
"use strict";
const table=document.getElementById("freight"),status=document.getElementById("freight-status"),note=document.getElementById("freight-note"),select=document.getElementById("freight-history"),label=document.getElementById("freight-label");
if(!table||!status||!note||!select)return;
const disclaimer=note.textContent;
const codes=["BDI","BCI","BPI","BSI","BHSI","SCFI","CCFI"];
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
}
fetch("data/cross-year-freight.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()}).then(json=>{
 if(json.schema_version!==1||json.kind!=="freight"||!Array.isArray(json.entries))throw Error("Invalid archive");
 const entries=json.entries.filter(e=>e&&typeof e.date==="string"&&typeof e.checked_at==="string"&&Array.isArray(e.indices)&&e.date>="2026-12-28"&&e.date<="2027-02-28").sort((a,b)=>b.date.localeCompare(a.date)||b.checked_at.localeCompare(a.checked_at));
 if(!entries.length)return;
 for(let i=0;i<entries.length;i++){const opt=document.createElement("option");opt.value=String(i);opt.textContent=(i===0?"最新 · ":"")+entries[i].date+" | "+entries[i].checked_at;select.append(opt)}
 select.hidden=false;label.hidden=false;select.addEventListener("change",()=>render(entries[Number(select.value)]));render(entries[0]);
}).catch(()=>{status.textContent="暫時無法讀取查核紀錄；請使用下方官方來源查詢。"});
})();