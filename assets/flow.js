/* Walkthrough engine shared by every topic page. No build step, no dependencies.
   A page calls Flow({...}) with a map (zones, nodes, cards, edges) and a list of steps.
   README.md describes the format. */
(function(){
const NS='http://www.w3.org/2000/svg';
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const list=x=>x==null?[]:Array.isArray(x)?x:[x];

/* 'api.r' = middle of the right side, 'api.b.25' = a quarter along the bottom side */
function anchor(ref,boxes){
  const [id,side,f]=ref.split('.'), b=boxes[id];
  if(!b) throw new Error('Unknown node in edge: '+ref);
  const k=f?+('0.'+f):.5;
  return side==='l'?[b.x,b.y+b.h*k,-1,0]:side==='r'?[b.x+b.w,b.y+b.h*k,1,0]:
         side==='t'?[b.x+b.w*k,b.y,0,-1]:[b.x+b.w*k,b.y+b.h,0,1];
}
function edgePath(e,boxes){
  if(typeof e==='string') return e;
  const a=anchor(e[0],boxes), b=anchor(e[1],boxes);
  const d=Math.max(12,Math.hypot(b[0]-a[0],b[1]-a[1])*.42);
  return `M${a[0]} ${a[1]} C${a[0]+a[2]*d} ${a[1]+a[3]*d} ${b[0]+b[2]*d} ${b[1]+b[3]*d} ${b[0]} ${b[1]}`;
}

function drawMap(svg,c){
  const boxes={}; [...(c.nodes||[]),...(c.cards||[])].forEach(n=>boxes[n.id]=n);
  let h='';
  for(const z of c.zones||[]) h+=`<g class="zone c-${z.c}"><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="14"/><text class="zl" x="${z.x+16}" y="${z.y+26}">${esc(z.l)}</text>${z.s?`<text class="zs" x="${z.x+16}" y="${z.y+43}">${esc(z.s)}</text>`:''}</g>`;
  for(const f of c.frames||[]) h+=`<rect class="frame" x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" rx="10"/><text class="frame-l" x="${f.x+16}" y="${f.y+22}">${esc(f.l)}</text>`;
  const cards=(c.cards||[]).map(n=>{
    let s=`<g class="card" data-id="${n.id}" data-state="ghost"><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="9"/>`;
    if(n.row) s+=`<text class="t" x="${n.x+14}" y="${n.y+n.h/2+4}"></text><text class="st" text-anchor="end" x="${n.x+n.w-14}" y="${n.y+n.h/2+4}"></text>`;
    else s+=`<text class="t" x="${n.x+12}" y="${n.y+22}"></text><text class="st" x="${n.x+12}" y="${n.y+40}"></text><g class="ls"></g>`;
    return s+'</g>';
  });
  h+=cards.filter((_,i)=>c.cards[i].under).join('');   // containers such as a VPC sit below the edges
  for(const id in c.edges||{}) h+=`<path class="edge" data-id="${id}" d="${edgePath(c.edges[id],boxes)}"/>`;
  for(const n of c.nodes||[]){
    h+=`<g class="comp c-${n.c}" data-id="${n.id}"><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8"/><text class="t" x="${n.x+14}" y="${n.y+24}">${esc(n.t)}</text>`;
    list(n.s).forEach((s,i)=>h+=`<text class="s" x="${n.x+14}" y="${n.y+42+i*16}">${esc(s)}</text>`);
    if(n.chips){
      const m=n.chips.length,g=8,w=(n.w-28-g*(m-1))/m,two=n.chips.some(k=>Array.isArray(k[1])),ch=two?42:32,y=n.y+n.h-ch-12;
      n.chips.forEach((k,i)=>{const x=n.x+14+i*(w+g);
        h+=`<g class="chip" data-id="${k[0]}"><rect x="${x}" y="${y}" width="${w}" height="${ch}" rx="6"/>`+
           list(k[1]).map((t,j,a)=>`<text text-anchor="middle" x="${x+w/2}" y="${y+ch/2+4+(j-(a.length-1)/2)*15}">${esc(t)}</text>`).join('')+'</g>';});
    }
    h+='</g>';
  }
  h+=cards.filter((_,i)=>!c.cards[i].under).join('');
  for(const n of c.notes||[]) h+=`<text class="note" x="${n[0]}" y="${n[1]}">${esc(n[2])}</text>`;
  svg.innerHTML=h+'<g class="packets"></g>';
  for(const n of c.cards||[]) setCard(svg,c,n.id,['ghost',n.st||'',n.lines],n.t);
}
function setCard(svg,c,id,v,title){
  const g=svg.querySelector(`.card[data-id="${id}"]`), n=c.cards.find(k=>k.id===id);
  if(!g) throw new Error('Unknown card: '+id);
  g.dataset.state=v[0];
  if(v[1]!=null) g.querySelector('.st').textContent=v[1];
  if(title||v[3]) g.querySelector('.t').textContent=title||v[3];
  const ls=g.querySelector('.ls');
  if(ls&&v[2]) ls.innerHTML=v[2].map((t,i)=>`<text class="l" x="${n.x+12}" y="${n.y+62+i*18}">${esc(t)}</text>`).join('');
}
function move(svg,ref,alive,slow=1){
  const back=ref[0]==='-', path=svg.querySelector(`.edge[data-id="${back?ref.slice(1):ref}"]`);
  if(!path) throw new Error('Unknown edge: '+ref);
  if(reduce) return sleep(350);
  return new Promise(res=>{
    const len=path.getTotalLength(), dur=Math.max(650,Math.min(1900,len*3.2))*slow, t0=performance.now();
    const dot=document.createElementNS(NS,'circle'); dot.setAttribute('r',6); dot.setAttribute('class','packet');
    svg.querySelector('.packets').appendChild(dot);
    (function f(now){
      if(!alive()){dot.remove();return res();}
      const t=Math.max(0,Math.min(1,(now-t0)/dur)), e=t<.5?2*t*t:1-Math.pow(2-2*t,2)/2, p=path.getPointAtLength((back?1-e:e)*len);
      dot.setAttribute('cx',p.x); dot.setAttribute('cy',p.y);
      if(t<1) requestAnimationFrame(f); else {dot.remove();res();}
    })(t0);
  });
}
const bare=p=>p.replace(/^-/,'');

window.Flow=function(c){
  const root=document.getElementById('flow'), S=c.steps;
  root.innerHTML=`<div class="main">
  <section class="stage" aria-label="Diagram"><div class="svgbox" tabindex="-1"><svg viewBox="8 24 ${c.view[0]-16} ${c.view[1]-24}" role="img" aria-label="${esc(c.label)}"></svg></div><div class="caption" aria-live="polite"></div></section>
  <section class="player" aria-label="Step details">
    <div class="controls"><button type="button" data-a="prev">← Prev</button><button type="button" data-a="play" class="primary">▶ Play all</button><button type="button" data-a="next">Next →</button><button type="button" data-a="replay">↻ Replay</button><span class="count"></span></div>
    <div class="bar"><i></i></div>
    <div><div class="where"></div><h2></h2></div>
    <p class="lead"></p><ul></ul>
    <div class="sub">See it yourself</div><pre class="term" tabindex="0"></pre>
    <div class="sub">${esc(c.stateTitle)}</div><div class="tablebox"></div>
    <div class="kbd">Keys: ← → to move between steps · Space to play or pause</div>
  </section></div><ol class="steps" aria-label="All steps"></ol>`;
  root.style.cssText='display:flex;flex-direction:column;gap:22px';
  const q=s=>root.querySelector(s), svg=q('svg'), box=q('.svgbox'), btn=a=>q(`[data-a=${a}]`);
  drawMap(svg,c);
  q('.steps').innerHTML=S.map((s,i)=>`<li><button type="button" class="c-${s.w}" style="color:var(--fg)"><span class="n">${i+1}</span><span>${esc(s.short)}</span><span class="dot"></span></button></li>`).join('');
  const stepBtns=[...root.querySelectorAll('.steps button')];
  let cur=0,token=0,playing=false,timer;
  const apply=set=>{for(const id in set||{}) setCard(svg,c,id,set[id]);};
  const finish=s=>{s.flows.forEach(f=>apply(f.set));apply(s.set);};

  async function run(s,tok){
    const alive=()=>tok===token;
    for(const f of s.flows){
      if(!alive()) return;
      q('.caption').textContent=f.m;
      if(f.p) await Promise.all(list(f.p).map(p=>move(svg,p,alive)));
      if(!alive()) return;
      if(f.c){
        const chips=list(f.c).map(id=>svg.querySelector(`.chip[data-id="${id}"]`));
        chips.forEach(x=>x.classList.add('pulse'));
        await sleep(reduce?400:1100); if(!alive()) return;
        chips.forEach(x=>{x.classList.remove('pulse');x.classList.add('done');});
      }
      if(f.wait) await sleep(f.wait);
      if(!alive()) return;
      apply(f.set);
      await sleep(f.set?420:180);
    }
    if(!alive()) return;
    apply(s.set);
    if(playing) timer=setTimeout(()=>cur<S.length-1?go(cur+1):stop(),3200);
  }
  function go(i){
    cur=Math.max(0,Math.min(S.length-1,i)); token++; clearTimeout(timer); svg.querySelector('.packets').innerHTML='';
    const s=S[cur];
    for(const n of c.cards||[]) setCard(svg,c,n.id,['ghost',n.st||'',n.lines||[]],n.t);
    for(let k=0;k<cur;k++) finish(S[k]);
    svg.classList.add('focus');
    svg.querySelectorAll('.comp').forEach(g=>g.classList.toggle('on',s.on.includes(g.dataset.id)));
    svg.querySelectorAll('.chip').forEach(g=>g.classList.remove('pulse','done'));
    const live=new Set(s.flows.flatMap(f=>list(f.p)).map(bare));
    svg.querySelectorAll('.edge').forEach(e=>e.classList.toggle('live',live.has(e.dataset.id)));
    q('.count').textContent=`${cur+1} / ${S.length}`;
    q('.bar i').style.width=(cur+1)/S.length*100+'%';
    q('.where').className='where c-'+s.w; q('.where').textContent=s.wl;
    q('h2').textContent=s.t; q('.lead').textContent=s.lead;
    q('ul').innerHTML=s.b.map(x=>`<li>${x}</li>`).join('');
    q('.term').textContent=s.term;
    q('.tablebox').innerHTML=s.rows&&s.rows.length?`<table><thead><tr>${c.cols.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${
      s.rows.map(r=>'<tr>'+c.cols.map((_,k)=>{const v=r[k]??'—';return Array.isArray(v)?`<td><span class="pill ${v[0]}">${esc(v[1])}</span></td>`:`<td>${esc(v)}</td>`;}).join('')+'</tr>').join('')}</tbody></table>`
      :`<div class="empty">${esc(c.empty)}</div>`;
    btn('prev').disabled=cur===0; btn('next').disabled=cur===S.length-1;
    stepBtns.forEach((b,k)=>k===cur?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
    try{localStorage.setItem('flow-'+c.key,cur)}catch(e){}
    // on a phone the map is wider than the screen: bring the active part into view
    if(box.scrollWidth>box.clientWidth+4){
      const on=[...(c.nodes||[]),...(c.cards||[])].filter(n=>s.on.includes(n.id));
      if(on.length){const a=Math.min(...on.map(n=>n.x)),z=Math.max(...on.map(n=>n.x+n.w)),k=box.scrollWidth/c.view[0];
        const wide=(z-a)*k>box.clientWidth-20;
        box.scrollTo({left:wide?a*k-10:(a+z)/2*k-box.clientWidth/2,behavior:reduce?'auto':'smooth'});}
    }
    run(s,token);
  }
  function stop(){playing=false;clearTimeout(timer);btn('play').textContent='▶ Play all';}
  function play(){playing=true;btn('play').textContent='❚❚ Pause';go(cur===S.length-1?0:cur);}
  const act={prev:()=>{stop();go(cur-1)},next:()=>{stop();go(cur+1)},replay:()=>{stop();go(cur)},play:()=>playing?stop():play()};
  for(const a in act) btn(a).addEventListener('click',act[a]);
  stepBtns.forEach((b,i)=>b.addEventListener('click',()=>{stop();go(i)}));
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey) return;
    if(e.key==='ArrowRight') act.next();
    else if(e.key==='ArrowLeft') act.prev();
    else if(e.key===' '&&!/^(BUTTON|A)$/.test(e.target.tagName)){e.preventDefault();act.play();}
  });
  const hash=()=>+(location.hash.match(/^#step-(\d+)$/)||[])[1]||0;
  addEventListener('hashchange',()=>{if(hash()){stop();go(hash()-1)}});
  let start=0; try{start=+localStorage.getItem('flow-'+c.key)||0}catch(e){}
  go(hash()?hash()-1:start);
};

/* Small looping diagram for main.html. Runs only while it is on screen. */
Flow.mini=function(el,c){
  el.innerHTML=`<svg viewBox="0 0 ${c.view[0]} ${c.view[1]}" role="img" aria-label="${esc(c.label)}"></svg><p class="mini-cap"></p>`;
  const svg=el.querySelector('svg'), cap=el.querySelector('p'); drawMap(svg,c);
  let on=false,running=false,i=0;
  const reset=()=>(c.cards||[]).forEach(n=>setCard(svg,c,n.id,['ghost',n.st||'',n.lines||[]],n.t));
  function show(f){
    cap.textContent=f.m;
    svg.querySelectorAll('.comp').forEach(g=>g.classList.toggle('on',list(f.on).includes(g.dataset.id)));
    svg.querySelectorAll('.edge').forEach(e=>e.classList.toggle('live',list(f.p).map(bare).includes(e.dataset.id)));
  }
  const apply=f=>{for(const id in f.set||{}) setCard(svg,c,id,f.set[id]);};
  if(reduce){c.seq.forEach(apply);show({m:c.still});return;}
  async function loop(){
    if(running) return; running=true;
    while(on){
      const f=c.seq[i]; if(i===0) reset();
      show(f); await Promise.all(list(f.p).map(p=>move(svg,p,()=>on,1.25)));
      if(!on) break;
      apply(f); await sleep(i===c.seq.length-1?2600:900); i=(i+1)%c.seq.length;
    }
    running=false; if(on) loop();
  }
  show(c.seq[0]);
  new IntersectionObserver(es=>{on=es[es.length-1].isIntersecting;if(on) loop();},{threshold:.25}).observe(el);
};
})();
