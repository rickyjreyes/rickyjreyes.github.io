(() => {
  const header=document.querySelector('.site-header'),menu=document.querySelector('.menu-button'),nav=document.querySelector('#site-nav'),year=document.querySelector('#year');
  const updateHeader=()=>header?.classList.toggle('scrolled',scrollY>12); updateHeader(); addEventListener('scroll',updateHeader,{passive:true});
  // Navigation is owned by site-nav-core.js on every page; do not attach a
  // second homepage menu controller to the same DOM elements.
  if(year)year.textContent=String(new Date().getFullYear());

  const utilityStyle=document.createElement('style');utilityStyle.textContent=`.orientation-grid{grid-template-columns:repeat(auto-fit,minmax(220px,1fr))!important}.orientation-grid li:last-child{grid-column:auto!important}.clickable-card{position:relative;cursor:pointer;transition:transform 180ms ease,border-color 180ms ease,background 180ms ease}.clickable-card:hover{transform:translateY(-4px);border-color:rgba(103,212,255,.38)!important;background-color:rgba(103,212,255,.035)}.clickable-card:focus-visible{outline:2px solid var(--accent);outline-offset:4px}.clickable-card a{position:relative;z-index:2}`;document.head.appendChild(utilityStyle);
  const isExternal=link=>{try{const url=new URL(link.href,location.href);return /^https?:$/.test(url.protocol)&&url.origin!==location.origin;}catch{return false;}};
  document.querySelectorAll('a[href]').forEach(link=>{if(!isExternal(link))return;link.target='_blank';link.rel='noopener noreferrer';if(!link.title)link.title='Opens in a new tab';const label=link.getAttribute('aria-label')||link.textContent.trim();if(label&&!label.includes('opens in a new tab'))link.setAttribute('aria-label',`${label} (opens in a new tab)`);});
  document.querySelectorAll('.orientation-grid li,.branch-card,.release-card,.object-card,.source-card').forEach(card=>{const link=card.querySelector('a[href]');if(!link)return;card.classList.add('clickable-card');card.tabIndex=0;card.setAttribute('role','link');card.setAttribute('aria-label',link.getAttribute('aria-label')||link.textContent.trim());const open=()=>link.target==='_blank'?window.open(link.href,'_blank','noopener,noreferrer'):location.href=link.href;card.addEventListener('click',e=>{if(!e.target.closest('a,button,input,select,textarea,summary'))open();});card.addEventListener('keydown',e=>{if(e.target!==card||!['Enter',' '].includes(e.key))return;e.preventDefault();open();});});

  const field=document.querySelector('.field-visual');if(!field)return;
  const stages = [
    ['Transport', 'Wave transport', 'Waves cross the field', 'Follow the moving crests. Where waves overlap, they reinforce or cancel one another.'],
    ['Selection', 'Finite-k selection', 'A preferred spacing emerges', 'The model favors a band of nonzero wavenumbers k. The spacing between neighboring crests represents the selected wavelength.'],
    ['Curvature', 'Curvature feedback', 'The wavefronts bend', 'In WCT, the field’s shape affects how waves propagate. The bending contours illustrate this proposed feedback.'],
    ['Locking', 'Phase locking', 'A localized mode persists', 'When the waves maintain fixed phase relationships, their interference can sustain a standing pattern around the center, labeled ψ.']
  ];
  const style = document.createElement('style');
  style.textContent = `
    .wct-wrap{width:min(100%,540px);min-width:0;align-self:center;justify-self:center;background:#071322;color:#edf8ff;border:1px solid #294056;border-radius:22px;overflow:hidden;box-shadow:0 20px 60px #02081244}
    .wct-wrap .field-visual.wct-field{width:100%;aspect-ratio:1.42;border:0;border-radius:0;box-shadow:none;overflow:hidden;background:radial-gradient(ellipse,#103454,#050f1d 74%)}
    .wct-field.field-visual:before,.wct-field.field-visual:after{content:none}
    .wct-field canvas{position:absolute;inset:0;width:100%;height:100%}
    .wct-bar{display:flex;align-items:center;justify-content:space-between;padding:8px 16px;background:#050f1d}
    .wct-bar span,.wct-tabs small{font:600 11px monospace;letter-spacing:.12em;text-transform:uppercase;color:#86dfff}
    .wct-wrap button{cursor:pointer;font:600 clamp(11px,1vw,13px) system-ui;color:#b6cadd;background:transparent;border:0;min-height:44px}
    .wct-wrap button:focus-visible{outline:2px solid white;outline-offset:-4px}
    .wct-wrap button:hover{color:white;background:#16324a}
    .wct-bar button{border:1px solid #304861;border-radius:24px;min-width:86px}
    .wct-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-block:1px solid #23394c}
    .wct-tabs button{padding:10px 0 12px;display:grid;gap:4px;place-items:center}
    .wct-tabs small{color:inherit}
    .wct-tabs button[aria-pressed=true]{background:#10324a;color:#94eeff;box-shadow:inset 0 2px #68e1ff}
    .wct-copy{padding:20px 5% 10px;min-height:158px}
    .wct-wrap .wct-copy h2{font:600 clamp(20px,2vw,25px)/1.2 system-ui;letter-spacing:-.025em;color:white;margin:0 0 9px}
    .wct-wrap .wct-copy p{font:15px/1.5 system-ui;margin:0;color:#c2d6e7}
    .wct-wrap .wct-note{display:block;background:none;padding:4px 5% 18px;margin:0;border:0;font:12px/1.5 system-ui;color:#94aabe}
    @media(max-width:480px){.wct-copy{min-height:192px}.wct-wrap .field-visual.wct-field{aspect-ratio:1.17}}
    @media(max-width:350px){.wct-tabs{grid-template-columns:1fr 1fr}}
  `;
  document.head.append(style);
  const wrap = document.createElement('div');
  wrap.className = 'wct-wrap';
  field.before(wrap);
  wrap.innerHTML = `
    <div class="wct-bar"><span>WCT / Field dynamics</span><button type="button"></button></div>
    <div class="wct-tabs" role="group" aria-label="Select a stage to pause here">
      ${stages.map(([label,name],i)=>`<button type="button" aria-label="${name}"><small>0${i+1}</small>${label}</button>`).join('')}
    </div>
    <div class="wct-copy"><h2></h2><p></p></div>
    <footer class="wct-note">Conceptual illustration of WCT. No simulation or measured data.</div>`;
  const bar = wrap.firstElementChild;
  bar.after(field);
  field.className = 'field-visual wct-field';
  field.setAttribute('role','img');
  field.innerHTML = '<canvas aria-hidden="true"></canvas>';
  const canvas = field.firstElementChild;
  const ctx = canvas.getContext('2d');
  const toggle = bar.querySelector('button');
  const tabs = wrap.querySelectorAll('.wct-tabs button');
  const copy = wrap.querySelector('.wct-copy');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !motion.matches, visible = true, index = 0, elapsed = 0, time = 0;
  let frame, last;
  const {sin,cos,PI} = Math;

  // Project a family of curves into the viewport. All units are illustrative.
  function draw(){
    if(!ctx) return;
    const w=canvas.width, h=canvas.height, scale=Math.min(h/360,w/404);
    ctx.setTransform(scale,0,0,scale,w/2,h/2);
    const edge=w/(2*scale);
    ctx.clearRect(-edge,-h/(2*scale),2*edge,h/scale);
    ctx.fillStyle='#86ceff35';
    for(let x=-260;x<=260;x+=20)
      for(let y=-160;y<=160;y+=20) ctx.fillRect(x,y,1,1);
    ctx.globalCompositeOperation='lighter';
    for(let j=0;j<72;j++){
      const v=j/71, side=j<36?-1:1;
      const u=(j%36)/35;
      ctx.beginPath();
      for(let i=0;i<=256;i++){
        const a=i*PI/128;
        let x,y;
        if(index===0){
          x=(i/128-1)*edge;
          y=side*(x*.30+44*sin(x*.028-side*time*1.65+u*1.9)+70*(u-.5));
        }else{
          let r;
          if(index===1){
            r=32+Math.floor(j/12)*25+(j%12)*.86+3*sin(time*1.6);
          }else if(index===2){
            r=44+v*100+(10+13*v)*sin(3*a-time+v*5)+9*cos(2*a+time);
          }else{
            r=80+36*cos(2*a+v*2*PI)+7*sin(4*a)*cos(time*2);
          }
          x=1.16*r*cos(a);
          y=r*sin(a);
        }
        ctx.lineTo(x,y);
      }
      ctx.strokeStyle=side<0?'#33bcff':'#956dff';
      ctx.globalAlpha=.17+.35*Math.pow(cos(v*PI*6-time*.75),8);
      ctx.lineWidth=j%12===0?1.5:.7;
      ctx.stroke();
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
    if(index===3){
      ctx.fillStyle='#ebfaff';
      ctx.font='italic 44px Georgia';
      ctx.textAlign='center';
      ctx.fillText('ψ',0,10);
    }
  }

  function resize(){
    const ratio=Math.min(devicePixelRatio,2);
    canvas.width=Math.max(1,Math.round(field.clientWidth*ratio));
    canvas.height=Math.max(1,Math.round(field.clientHeight*ratio));
    draw();
  }
  function display(){
    const [,name,title,description]=stages[index];
    field.setAttribute('aria-label',name+', '+title);
    toggle.textContent=playing?'Ⅱ  Pause':'▶  Play';
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)));
    copy.setAttribute('aria-live',playing?'off':'polite');
    copy.firstElementChild.textContent=title;
    copy.lastElementChild.textContent=description;
    draw();
  }
  function tick(now){
    const dt=last===undefined?0:now-last;
    if(last===undefined || dt>=32){
      last=now;
      elapsed+=dt;
      time+=dt/1000;
      if(elapsed>=7500){
        elapsed=0;
        index=(index+1)%stages.length;
        display();
      }else draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function schedule(){
    cancelAnimationFrame(frame);
    last=undefined;
    if(playing && visible && !document.hidden) frame=requestAnimationFrame(tick);
  }
  function setPlaying(value){
    playing=value;
    display();
    schedule();
  }
  toggle.onclick=()=>setPlaying(!playing);
  tabs.forEach((tab,i)=>tab.onclick=()=>{
    index=i;
    elapsed=0;
    setPlaying(false);
  });
  motion.addEventListener('change',()=>{if(motion.matches)setPlaying(false)});
  document.addEventListener('visibilitychange',schedule);
  if('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    schedule();
  }).observe(field);
  if('ResizeObserver' in window) new ResizeObserver(resize).observe(field);
  else addEventListener('resize',resize);
  resize();
  display();
  schedule();
})();
