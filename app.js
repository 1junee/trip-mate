const CATS={'12':['관광지','🏯'],'14':['문화시설','🏛️'],'15':['축제·행사','🎊'],'28':['레포츠·캠핑','⛺'],'32':['숙박','🛏️'],'38':['쇼핑','🛍️'],'39':['음식점','🍚'],'25':['여행코스','🗺️']};
const $=s=>document.querySelector(s);
const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let places=[],cat='all',favs=new Set();
try{favs=new Set(JSON.parse(localStorage.getItem('favs')||'[]'))}catch{}
const saveFavs=()=>{try{localStorage.setItem('favs',JSON.stringify([...favs]))}catch{}};
const map=L.map('map').setView([35.8562,129.2247],11);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);
const layer=L.layerGroup().addTo(map);
const markers={};

fetch('data/places.json').then(r=>r.json()).then(d=>{
  places=d.filter(p=>p.title);
  renderChips();render();
}).catch(()=>{$('#list').innerHTML='<p class="empty">데이터를 불러오지 못했어요. <code>python3 -m http.server</code>로 실행해 주세요.</p>'});

function renderChips(){
  const n={};places.forEach(p=>n[p.contenttypeid]=(n[p.contenttypeid]||0)+1);
  $('#chips').innerHTML=`<button data-c="all" class="on">전체 ${places.length}</button>`+
    Object.keys(CATS).filter(k=>n[k]).map(k=>`<button data-c="${k}">${CATS[k][1]} ${CATS[k][0]} ${n[k]}</button>`).join('');
}
$('#chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;cat=b.dataset.c;
  document.querySelectorAll('#chips button').forEach(x=>x.classList.toggle('on',x===b));render()};
['#q','#favOnly','#imgOnly'].forEach(s=>$(s).addEventListener('input',render));
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));
  $('.split').dataset.view=b.dataset.v;setTimeout(()=>map.invalidateSize(),50)});

function filtered(){
  const q=$('#q').value.trim().toLowerCase();
  return places.filter(p=>(cat==='all'||p.contenttypeid===cat)
    &&(!$('#favOnly').checked||favs.has(p.contentid))
    &&(!$('#imgOnly').checked||p.firstimage)
    &&(!q||(p.title+p.addr1+(p.overview||'')).toLowerCase().includes(q)));
}
function render(){
  const list=filtered();
  $('#count').textContent=`경주의 ${list.length}곳을 둘러보세요`;
  $('#list').innerHTML=list.length?list.map(card).join(''):'<p class="empty">조건에 맞는 장소가 없어요.</p>';
  layer.clearLayers();
  const pts=[];
  list.forEach(p=>{
    const lat=+p.mapy,lng=+p.mapx;if(!lat||!lng)return;
    const m=L.circleMarker([lat,lng],{radius:7,color:'#fff',weight:2,fillColor:'#b4452f',fillOpacity:.9})
      .bindTooltip(esc(p.title)).on('click',()=>open(p.contentid)).addTo(layer);
    markers[p.contentid]=m;pts.push([lat,lng]);
  });
  if(pts.length&&(cat!=='all'||$('#q').value))map.fitBounds(pts,{padding:[30,30],maxZoom:14});
}
function card(p){
  const [name,ico]=CATS[p.contenttypeid]||['기타','📍'];
  const th=p.firstimage?`style="background-image:url('${esc(p.firstimage)}')"`:'';
  return `<article class="card" data-id="${p.contentid}"><div class="thumb" ${th}>${p.firstimage?'':ico}</div>
  <button class="heart ${favs.has(p.contentid)?'on':''}" data-f="${p.contentid}" aria-label="찜">♥</button>
  <div class="body"><span class="tag">${name}</span><h3>${esc(p.title)}</h3><p class="addr">${esc(p.addr1)}</p></div></article>`;
}
$('#list').onclick=e=>{
  const h=e.target.closest('.heart');
  if(h){toggleFav(h.dataset.f);return}
  const c=e.target.closest('.card');if(c)open(c.dataset.id);
};
function toggleFav(id){favs.has(id)?favs.delete(id):favs.add(id);saveFavs();render()}
function open(id){
  const p=places.find(x=>x.contentid===id);if(!p)return;
  const [name]=CATS[p.contenttypeid]||['기타'];
  const url=`https://map.kakao.com/link/map/${encodeURIComponent(p.title)},${p.mapy},${p.mapx}`;
  $('#dlg').innerHTML=`${p.firstimage?`<div class="hero" style="background-image:url('${esc(p.firstimage)}')"></div>`:''}
  <div class="in"><span class="tag">${name}</span><h2>${esc(p.title)}</h2><p class="addr">${esc(p.addr1)}</p>
  <p class="ov">${esc(p.overview)}</p>
  <div class="acts"><a class="p" href="${url}" target="_blank" rel="noopener">카카오맵에서 보기</a>
  <button id="dfav">${favs.has(id)?'♥ 찜 해제':'♡ 찜하기'}</button><button id="dclose">닫기</button></div></div>`;
  $('#dlg').showModal();
  $('#dclose').onclick=()=>$('#dlg').close();
  $('#dfav').onclick=()=>{toggleFav(id);open(id)};
  if(+p.mapy){map.setView([+p.mapy,+p.mapx],15)}
}
$('#dlg').addEventListener('click',e=>{if(e.target===$('#dlg'))$('#dlg').close()});
