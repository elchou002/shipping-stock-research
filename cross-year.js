(() => {
"use strict";
const root=document.getElementById("cross-reports");
if(!root)return;
const config=[
{kind:"daily",title:"每日盤後追蹤",schedule:"交易日 18:00（台灣時間）",placeholder:"尚無已發布盤後研究；首次排程完成並核對資料後顯示。"},
{kind:"weekly",title:"每週行情展望",schedule:"週日 10:00（台灣時間）",placeholder:"尚無已發布跨年展望；首次排程完成後顯示。"}
];
function node(tag,text,cls){const el=document.createElement(tag);if(text!=null)el.textContent=String(text);if(cls)el.className=cls;return el}
function appendText(parent,tag,text,cls){const el=node(tag,text,cls);parent.append(el);return el}
function showSource(parent,source){
  if(!source||typeof source.label!=="string")return;
  try{const u=new URL(source.url);if(!["https:","http:"].includes(u.protocol))return;
    const li=node("li");const a=node("a",source.label);a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";li.append(a);if(source.date)li.append(document.createTextNode(" · "+source.date));parent.append(li)
  }catch{}
}
function renderEntry(container,entry){
  container.replaceChildren();
  appendText(container,"p","資料截止："+(entry.as_of||"未確認")+" ｜ 研究日期："+entry.date+" ｜ 發布："+entry.generated_at,"sub");
  appendText(container,"h3",entry.headline,"cross-headline");
  const cards=node("div",null,"grid");
  for(const stock of entry.stocks||[]){
    if(!["2603","2637"].includes(stock.code))continue;
    const card=node("article",null,"cross-stock");cards.append(card);
    appendText(card,"h4",stock.code==="2603"?"長榮 2603":"慧洋-KY 2637");
    appendText(card,"p","資料日："+(stock.as_of||"未確認"),"sub");
    if(stock.headline)appendText(card,"p",stock.headline,"cross-summary");
    const metrics=node("dl",null,"cross-metrics");
    for(const metric of stock.metrics||[]){
      if(!metric||!metric.label)continue;
      const wrap=node("div");
      appendText(wrap,"dt",metric.label);appendText(wrap,"dd",metric.value==null?"未確認":metric.value);
      if(metric.note)appendText(wrap,"small",metric.note);metrics.append(wrap);
    }
    if(metrics.children.length)card.append(metrics);
    const details=node("ul",null,"cross-points");
    for(const line of stock.highlights||[]){
      if(!line||!line.text)continue;
      const li=node("li");if(line.label){appendText(li,"strong",line.label+"：");}li.append(document.createTextNode(line.text));details.append(li);
    }
    if(details.children.length)card.append(details);
    if(stock.note)appendText(card,"p",stock.note,"cross-note");
  }
  container.append(cards);
  if(Array.isArray(entry.observations)&&entry.observations.length){
    appendText(container,"h4","共同觀察重點");
    const list=node("ul",null,"cross-points");for(const item of entry.observations)if(typeof item==="string")appendText(list,"li",item);container.append(list);
  }
  if(entry.quality_note)appendText(container,"p",entry.quality_note,"cross-note");
  const sourceList=node("ul",null,"cross-sources");
  for(const source of entry.sources||[])showSource(sourceList,source);
  if(sourceList.children.length){
    const details=node("details");appendText(details,"summary","資料來源及日期");details.append(sourceList);container.append(details);
  }
  if(entry.archive_note)appendText(container,"p",entry.archive_note,"sub");
}
async function loadReport(c){
  const shell=node("article",null,"card cross-shell");
  const header=node("div",null,"sectionhead");
  appendText(header,"h3",c.title);appendText(header,"span",c.schedule,"sub");shell.append(header);
  const status=appendText(shell,"p","讀取研究資料中…","sub");status.setAttribute("role","status");
  const selector=node("select",null,"field");selector.setAttribute("aria-label",c.title+"歷史版本");selector.hidden=true;shell.append(selector);
  const report=node("div");shell.append(report);root.append(shell);
  try{
    const resp=await fetch("data/cross-year-"+c.kind+".json",{cache:"no-store"});if(!resp.ok)throw Error("HTTP "+resp.status);
    const payload=await resp.json();
    if(payload.schema_version!==1||payload.kind!==c.kind||!Array.isArray(payload.entries))throw Error("資料格式不符");
    const items=payload.entries.filter(e=>e&&e.id&&e.date&&e.generated_at&&Array.isArray(e.stocks)&&e.date>="2026-12-28"&&e.date<="2027-02-28").sort((a,b)=>b.date.localeCompare(a.date)||b.generated_at.localeCompare(a.generated_at));
    if(!items.length){status.textContent=c.placeholder;window.ResearchUnread?.record(c.kind,payload);return}
    status.textContent="已保存 "+items.length+" 個研究版本；預設顯示最新一期。";
    for(let i=0;i<items.length;i++){const option=node("option",(i===0?"最新 · ":"")+items[i].date+" | "+items[i].generated_at);option.value=String(i);selector.append(option)}
    selector.hidden=false;
    selector.addEventListener("change",()=>renderEntry(report,items[Number(selector.value)]));
    renderEntry(report,items[0]);
    window.ResearchUnread?.record(c.kind,payload);
  }catch(err){status.textContent="暫時無法讀取研究資料。請稍後重新整理；不以舊資料冒充最新。";console.error(c.kind,err)}
}
for(const item of config)loadReport(item);
})();
