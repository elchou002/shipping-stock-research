
(()=>{"use strict";
const $=id=>document.getElementById(id), codes=["2603","2637"], feeds={};
const f=(v,n=2)=>Number(v).toLocaleString("zh-TW",{minimumFractionDigits:n,maximumFractionDigits:n}), fmt=v=>Number(v).toLocaleString("zh-TW"), colors=["#d39639","#087c80","#7359ad"];
function el(tag,text,cls){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x}
function validate(d,code){
 const cols=["week_start","first_trade","last_trade","open","high","low","close","volume_shares","adjusted_open","adjusted_high","adjusted_low","adjusted_close","trading_days"];
 if(d.schema_version!==1||d.stock_code!==code||!Array.isArray(d.columns)||d.columns.join(",")!==cols.join(",")||!Array.isArray(d.rows)||d.rows.length<2||d.weekly_count!==d.rows.length||d.rows.at(-1)[2]!==d.as_of||typeof d.report!=="string"||typeof d.quality_note!=="string")throw Error("資料格式驗證失敗");
 let prev="";
 for(const r of d.rows){
  if(!Array.isArray(r)||r.length!==13||r.slice(0,3).some(v=>typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))||r[0]<=prev||r[0]>r[1]||r[1]>r[2]||r.slice(3).some(v=>!Number.isFinite(v))||r[7]<0||!Number.isInteger(r[7])||r[12]<1||r[12]>7||r[4]<Math.max(r[3],r[5],r[6])||r[5]>Math.min(r[3],r[6])||r[9]<Math.max(r[8],r[10],r[11])||r[10]>Math.min(r[8],r[11]))throw Error("週線完整性檢查失敗");
  prev=r[0]
 }
 return d
}
function avg(arr,i,n){if(i+1<n)return null;let sum=0;for(let j=i-n+1;j<=i;j++)sum+=arr[j];return sum/n}
function ctxFor(cv,h){const w=cv.clientWidth||300,dpr=Math.min(window.devicePixelRatio||1,2);cv.width=w*dpr;cv.height=h*dpr;const c=cv.getContext("2d");c.scale(dpr,dpr);c.fillStyle="#ffffff";c.fillRect(0,0,w,h);return {c,w,h}}
function error(cv,text){const {c,w,h}=ctxFor(cv,285);c.fillStyle="#597080";c.font="13px system-ui";c.textAlign="center";c.fillText(text,w/2,h/2)}
function axis(c,L,R,T,B,w,h,min,max,format){c.font="11px system-ui";c.textAlign="right";for(let j=0;j<=4;j++){const v=min+(max-min)*j/4,y=T+(max-v)*(h-T-B)/(max-min);c.strokeStyle="#e0e8eb";c.beginPath();c.moveTo(L,y);c.lineTo(w-R,y);c.stroke();c.fillStyle="#597080";c.fillText(format(v),L-5,y+4)}}
function line(c,points,color){c.strokeStyle=color;c.lineWidth=1.6;c.beginPath();let started=false;for(const p of points){if(!p){started=false;continue}if(started)c.lineTo(...p);else{c.moveTo(...p);started=true}}c.stroke()}
function candle(d,cv,adj,n){
 const full=d.rows,off=adj?8:3,closes=full.map(r=>r[off+3]),start=Math.max(0,full.length-n),rows=full.slice(start),{c,w,h}=ctxFor(cv,320),L=w<450?45:52,R=14,T=30,B=102,
  mas=[5,10,20].map(m=>rows.map((r,i)=>avg(closes,start+i,m))), values=rows.flatMap(r=>[r[off+1],r[off+2]]).concat(mas.flat().filter(x=>x!==null));
 let min=Math.min(...values),max=Math.max(...values);const pad=Math.max((max-min)*.06,0.3);min-=pad;max+=pad;const span=(w-L-R)/rows.length,x=i=>L+span*(i+.5),y=v=>T+(max-v)*(h-T-B)/(max-min),vmax=Math.max(1,...rows.map(r=>r[7])),vbase=h-30,barw=Math.max(.8,Math.min(9,span*.62));
 axis(c,L,R,T,B,w,h,min,max,v=>f(v,0));
 c.font="11px system-ui";c.textAlign="left";colors.forEach((co,i)=>{c.fillStyle=co;c.fillText("MA"+[5,10,20][i],L+i*54,17)});
 rows.forEach((r,i)=>{const col=r[off+3]>=r[off]?"#bd514b":"#148268";c.strokeStyle=col;c.fillStyle=col;c.lineWidth=1;c.beginPath();c.moveTo(x(i),y(r[off+1]));c.lineTo(x(i),y(r[off+2]));c.stroke();c.fillRect(x(i)-barw/2,Math.min(y(r[off]),y(r[off+3])),barw,Math.max(1.3,Math.abs(y(r[off])-y(r[off+3]))));c.globalAlpha=.55;const vh=48*r[7]/vmax;c.fillRect(x(i)-barw/2,vbase-vh,barw,vh);c.globalAlpha=1});
 mas.forEach((m,i)=>line(c,m.map((v,j)=>v===null?null:[x(j),y(v)]),colors[i]));c.fillStyle="#597080";c.font="10px system-ui";c.textAlign="left";c.fillText("量（股）",L,h-84); c.fillText(rows[0][0],L,h-9);c.textAlign="right";c.fillText(rows.at(-1)[2],w-R,h-9);c.strokeStyle="#dce5e8";c.beginPath();c.moveTo(L,vbase);c.lineTo(w-R,vbase);c.stroke();
}
function comparison(cv,adj,n){
 const a=feeds["2603"],b=feeds["2637"];if(!a||!b){error(cv,"等待兩檔可用資料");return}
 const k=adj?11:6,bm=new Map(b.rows.map(r=>[r[0],r])),pairs=a.rows.filter(r=>bm.has(r[0])&&bm.get(r[0])[2]===r[2]).slice(-n);
 if(pairs.length<2){error(cv,"共同週資料不足");return}
 const aa=pairs.map(r=>100*r[k]/pairs[0][k]),bb=pairs.map(r=>100*bm.get(r[0])[k]/bm.get(pairs[0][0])[k]),{c,w,h}=ctxFor(cv,295),L=47,R=20,T=32,B=35;
 let min=Math.min(100,...aa,...bb),max=Math.max(100,...aa,...bb); const pad=Math.max(1,(max-min)*.08);min-=pad;max+=pad;const x=i=>L+i*(w-L-R)/(pairs.length-1),y=v=>T+(max-v)*(h-T-B)/(max-min);
 axis(c,L,R,T,B,w,h,min,max,v=>f(v,0));line(c,aa.map((v,i)=>[x(i),y(v)]),"#087c80");line(c,bb.map((v,i)=>[x(i),y(v)]),"#b35e21");c.font="12px system-ui";c.textAlign="left";c.fillStyle="#087c80";c.fillText("長榮 "+f(aa.at(-1)),L,18);c.fillStyle="#b35e21";c.fillText("慧洋 "+f(bb.at(-1)),L+115,18);c.fillStyle="#597080";c.font="11px system-ui";c.fillText(pairs[0][1],L,h-10);c.textAlign="right";c.fillText(pairs.at(-1)[2],w-R,h-10);$("compare-note").textContent="共同期間 "+pairs[0][1]+" 至 "+pairs.at(-1)[2]+"，共 "+pairs.length+" 週；首週收盤 = 100。非總報酬。";
}

function renderReadable(d,code,adj){
 const root=$("readable-"+code),brief=$("brief-"+code);if(!root||!brief)return;
 const last=d.rows.at(-1),previous=d.rows.at(-2),i=adj?8:3;
 const close=last[i+3],change=100*(close/previous[i+3]-1);
 const prior=d.rows.slice(-6,-1),mean=prior.length===5?prior.reduce((s,r)=>s+r[7],0)/5:0;
 const ratio=mean>0?last[7]/mean:null;
 const s=d.readable_report;
 const valid=s&&typeof s.headline==="string"&&Array.isArray(s.highlights)&&s.highlights.every(p=>typeof p.label==="string"&&typeof p.text==="string")&&Array.isArray(s.levels)&&s.levels.every(p=>typeof p.label==="string"&&typeof p.value==="string"&&typeof p.note==="string")&&Array.isArray(s.watch_items)&&s.watch_items.every(p=>typeof p==="string")&&typeof s.note==="string";
 brief.replaceChildren(el("span","本週一句話","brief-label"),el("h3",valid?s.headline:(change>0?"週收較前週上漲":change<0?"週收較前週下跌":"週收與前週持平")));
 const title=el("div",undefined,"readable-head");title.append(el("h3","研究週報｜易讀版"),el("span",d.report_date,"sub"));
 const facts=el("div",undefined,"weekly-facts");
 for(const [label,value] of [["週最高（元）",f(last[i+1])],["週最低（元）",f(last[i+2])],["週成交量（張）",f(last[7]/1000,3)],["量比（前5週）",ratio===null?"—":f(ratio,3)+" 倍"]]){
  const item=el("div",undefined,"weekly-fact");item.append(el("span",label),el("strong",value));facts.append(item);
 }
 const marketNote=el("p","本週 "+last[12]+" 個交易日；價量用目前圖表口徑，量比按完整週總量計算。","small readable-foot");
 const hi=el("div",undefined,"readable-section");hi.append(el("h4","本週關鍵訊號"));
 const list=el("ul",undefined,"signal-list");
 const highlights=valid?s.highlights:[{label:"價量",text:"週收 "+f(close)+" 元，較前週 "+(change>=0?"+":"")+f(change)+"%；其餘技術訊號請參閱原始研究週報。"}];
 highlights.forEach(p=>{const li=el("li");li.append(el("strong",p.label),el("span",p.text));list.append(li)});hi.append(list);
 const blocks=[title,facts,marketNote,hi];
 if(valid&&s.levels.length){
  const sec=el("div",undefined,"readable-section");sec.append(el("h4","關鍵價位（研究參考）"));
  const dl=el("div",undefined,"level-list");
  s.levels.forEach(p=>{const row=el("div",undefined,"level-row"),label=el("div",undefined,"level-description");label.append(el("strong",p.label),el("span",p.note));row.append(label,el("strong",p.value,"level-value"));dl.append(row)});
  sec.append(dl);blocks.push(sec);
 }
 if(valid&&s.watch_items.length){
  const sec=el("div",undefined,"readable-section");sec.append(el("h4","下週觀察重點"));
  const list=el("ul",undefined,"watch-list");
  s.watch_items.forEach(p=>list.append(el("li",p)));sec.append(list);blocks.push(sec)
 }
 if(valid&&s.note)blocks.push(el("p",s.note,"small readable-foot"));
 root.replaceChildren(...blocks)
}

function render(){
 const adj=$("auto-basis").value==="adj",n=Number($("auto-range").value);
 codes.forEach(code=>{const d=feeds[code];if(!d)return;const r=d.rows.at(-1),prev=d.rows.at(-2),i=adj?11:6,change=100*(r[i]/prev[i]-1);
 $("price-"+code).textContent=f(r[i]);$("change-"+code).textContent=(change>=0?"+":"")+f(change)+"% · "+d.as_of+" 週收盤";$("change-"+code).className="delta "+(change>=0?"up":"down");
 $("quality-"+code).textContent=d.quality_note;$("date-"+code).textContent=d.as_of+" · "+d.weekly_count+" 週 / "+d.daily_count+" 日";
 const closes=d.rows.map(row=>row[i]);$("ma-"+code).replaceChildren(...[5,10,20].map(n=>{const div=el("div");div.append(el("span","MA"+n+" 週"),el("strong",avg(closes,closes.length-1,n)===null?"—":f(avg(closes,closes.length-1,n))));return div}));
 $("report-"+code).textContent=d.report;$("report-date-"+code).textContent="展開完整週報與核對明細 · "+d.report_date; renderReadable(d,code,adj); candle(d,$("chart-"+code),adj,n)
 });comparison($("auto-comparison"),adj,n)
}
async function load(){
 $("auto-status").textContent="讀取每週公開研究資料…";
 await Promise.all(codes.map(async code=>{try{const r=await fetch("data/"+code+".json",{cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status);feeds[code]=validate(await r.json(),code)}catch(e){$("quality-"+code).textContent="資料讀取失敗；請稍後重新整理。";error($("chart-"+code),"目前資料無法讀取")}}));
 const list=codes.map(c=>feeds[c]).filter(Boolean);if(!list.length){$("auto-status").textContent="目前未能讀取資料。";return}
 const dates=list.map(x=>x.as_of).sort();$("auto-stamp").textContent=dates[0];$("auto-status").textContent=list.length===2?(dates[0]===dates[1]?"已載入兩檔週報，資料截止 "+dates[0]:"更新日期不同；比較僅用共同完成週："+dates.join(" / ")):"部分資料未載入；不顯示雙股比較";
 render();
 codes.forEach(code=>{if(feeds[code])window.ResearchUnread?.record(code,feeds[code])});
}
$("auto-basis").addEventListener("change",render);$("auto-range").addEventListener("change",render);
let pending;window.addEventListener("resize",()=>{clearTimeout(pending);pending=setTimeout(render,150)});load()
})();