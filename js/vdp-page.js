/* The Van der Pauw page: rendered frames that follow the scroll, and two live physics drawings. */
const D=document,R=D.documentElement,$=(q,o=D)=>o.querySelector(q),$$=(q,o=D)=>[...o.querySelectorAll(q)];
const LIVE=[];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,ease=x=>x*x*(3-2*x);
const small=Math.min(innerWidth,innerHeight)<700||innerWidth<900,DIR='images/vdp/'+(small?'s':'l')+'/',VER='?v=1';
const save=navigator.connection&&navigator.connection.saveData;

/* the private preview copy of the site holds each set of frames in one file, js/vdp-frames-*.js; the public site loads them one by one */
const PACK=!/(^|\.)srisankaran\.com$|github\.io$|^localhost$/.test(location.hostname);

/* ---------- a set of rendered frames ---------- */
class Reel{
  constructor(name,n){this.name=name;this.n=n;this.im=Array(n).fill(null);this.ok=new Uint8Array(n);this.q=[];this.live=0;this.done=0}
  src(i){return `${DIR}${this.name}/${String(i).padStart(3,'0')}.webp${VER}`}
  get(i){if(this.ok[i]||this.im[i])return this.im[i]&&this.im[i].p;const m=new Image();m.decoding='async';this.im[i]=m;if(PACK)return m.p=(this.pk=this.pk||import(`./vdp-frames-${small?'s':'l'}-${this.name}.js`)).then(k=>{m.src='data:image/webp;base64,'+k.default[i];return m.decode()}).then(()=>{this.ok[i]=1;this.done++;this.onload&&this.onload(i)}).catch(()=>{this.im[i]=null});m.src=this.src(i);
    return m.p=(m.decode?m.decode():new Promise((r,j)=>{m.onload=r;m.onerror=j})).then(()=>{this.ok[i]=1;this.done++;this.onload&&this.onload(i)}).catch(()=>{this.im[i]=null})}
  /* coarse first, so any position has something close to show, then the gaps */
  all(first=0){if(this.started)return;this.started=1;const s=new Set(),add=i=>{if(i>=0&&i<this.n&&!s.has(i)){s.add(i);this.q.push(i)}};add(first);for(const st of[16,8,4,2,1])for(let i=0;i<this.n;i+=st)add(i);const go=()=>{const i=this.q.shift();if(i==null)return;Promise.resolve(this.get(i)).then(go)};for(let k=0;k<(small?4:6);k++)go()}
  near(f){f=clamp(Math.round(f),0,this.n-1);for(let d=0;d<this.n;d++){if(f-d>=0&&this.ok[f-d])return this.im[f-d];if(f+d<this.n&&this.ok[f+d])return this.im[f+d]}return null}
}
/* draw a frame so it fills the space. On a tall phone it is scaled by z and the studio backdrop continues above and below */
/* the outermost column of a frame, smoothed, so the studio backdrop can continue past it */
function Edge(){const c=D.createElement('canvas');c.width=2;c.height=120;const g=c.getContext('2d',{alpha:false});g.imageSmoothingQuality='high';this.col=(m,x)=>{g.drawImage(m,x,0,6,m.naturalHeight,0,0,2,120);return c}}
class Screen{
  constructor(c){this.c=c;this.g=c.getContext('2d',{alpha:false});this.size();new ResizeObserver(()=>{this.size();this.last=null}).observe(c)}
  size(){const r=this.c.getBoundingClientRect(),z=parseFloat(getComputedStyle(R).zoom)||1,w=r.width/z,h=r.height/z,d=Math.min(devicePixelRatio||1,2,(small?1400:2000)/Math.max(w,1));this.w=Math.max(1,Math.round(w*d));this.h=Math.max(1,Math.round(h*d));this.c.width=this.w;this.c.height=this.h;this.g.fillStyle='#eff0f1';this.g.fillRect(0,0,this.w,this.h);this.t=this.t||new Edge()}
  draw(m,fx=.5,z=1.3,cov=0,fy=.5){if(!m)return;const k=m.src+fx.toFixed(3)+z.toFixed(3)+cov.toFixed(2);if(k===this.last)return;this.last=k;const{g,w,h}=this,iw=m.naturalWidth,ih=m.naturalHeight;
    const ar=iw/ih;let dw=Math.max(w,h*ar);if(w/h>ar)dw=lerp(h*ar,w,ease(clamp(cov)));if(w/h<1.25)dw=Math.min(dw,Math.max(w,w*z));const dh=dw*ih/iw,x=dw<w?(w-dw)/2:clamp(w/2-dw*fx,w-dw,0),y=dh>=h?clamp(h/2-dh*fy,h-dh,0):(h-dh)*.5;
    
    if(dw<w-1){const sw=(w-dw)/2+2;g.drawImage(this.t.col(m,0),0,y,sw,dh);g.drawImage(this.t.col(m,iw-6),w-sw,y,sw,dh)}
    g.imageSmoothingQuality='high';if(dh<h){g.fillStyle='#eff0f1';g.fillRect(0,0,w,h)}g.drawImage(m,x,y,dw,dh);
    if(dh<h){const q=dh*.15;for(const[a,b]of[[y-1,y+q],[y+dh+1,y+dh-q]]){const l=g.createLinearGradient(0,a,0,b);l.addColorStop(0,'rgba(239,240,241,1)');l.addColorStop(.5,'rgba(239,240,241,.55)');l.addColorStop(1,'rgba(239,240,241,0)');g.fillStyle=l;g.fillRect(0,Math.min(a,b),w,Math.abs(a-b))}}}
}
const track=(K,f)=>{let a=K[0];for(const b of K){if(f<=b[0]){const k=b[0]===a[0]?1:ease(clamp((f-a[0])/(b[0]-a[0])));return a.map((v,i)=>lerp(v,b[i],k))}a=b}return a};

/* ---------- 1 and 2: the opening turntable runs into the film ---------- */
const orbit=new Reel('orbit',43),film=new Reel('film',141),REST=34;
const stage=$('#show'),scr=new Screen($('#show canvas'));
const FOCUS=[[0,.5,1.44],[16,.635,1.62],[21,.635,1.62],[29,.34,2.2],[36,.30,2.2],[40,.34,2.2],[49,.63,1.7],[53,.63,1.7],[63,.45,1.5],[83,.44,1.5],[92,.47,1.75],[104,.47,1.75],[112,.45,1.55],[127,.45,1.55],[140,.5,1.36]];
/* scroll position to frame, with a pause wherever there is something to read */
const PACE=[[0,0],[.045,0],[.135,17],[.175,20],[.255,34],[.305,40],[.37,50],[.405,53],[.475,63],[.505,66],[.655,82],[.715,92],[.81,106],[.865,118],[.905,122],[.94,128],[1,140]];
let turn=16,vel=0,drag=null,opened=false,cur=0;
const prog=el=>{const r=el.getBoundingClientRect(),t=r.height-innerHeight;return clamp(-r.top/Math.max(1,t))};
const caps=$$('#show .cap').map(e=>({e,a:+e.dataset.a,b:+e.dataset.b})),bar=$('#show .pg i'),hero=$('#show .hero');
function showTick(){
  const p=prog(stage),f=track(PACE.map(a=>a),p)[1];cur=RM?f:Math.abs(f-cur)<.02?f:lerp(cur,f,.16);
  if(p<=.004&&cur<.5){turn+=vel;if(!drag){vel*=.94;if(Math.abs(vel)<.004)vel=0}if(turn<0){turn=lerp(turn,0,.25);vel=0}if(turn>42){turn=lerp(turn,42,.25);vel=0}scr.draw(orbit.near(turn),.5,1.44)}
  else if(Math.abs(turn-REST)>.6&&cur<3){turn=lerp(turn,REST,.22);vel=0;scr.draw(orbit.near(turn),.5,1.44)}
  else{turn=REST;const[,fx,z]=track(FOCUS,cur);scr.draw(film.near(cur)||orbit.near(REST),fx,z,Math.min((cur-10)/12,(138-cur)/9))}
  hero.style.setProperty('--o',(1-clamp(p/.05)).toFixed(3));hero.classList.toggle('off',p>.05);
  for(const c of caps)c.e.classList.toggle('on',cur>=c.a&&cur<=c.b&&p>.05);
  bar.style.transform=`scaleX(${clamp((p-.05)/.95)})`;stage.classList.toggle('rolling',p>.05&&p<.995)}
{const c=scr.c;c.addEventListener('pointerdown',e=>{if(prog(stage)>.004)return;drag={x:e.clientX,t:turn};vel=0;c.setPointerCapture(e.pointerId);stage.classList.add('grab')});
 c.addEventListener('pointermove',e=>{if(!drag)return;const n=drag.t-(e.clientX-drag.x)/Math.min(innerWidth,1100)*46;vel=(n-turn)*.35;turn=clamp(n,-1.5,43.5)});
 const up=()=>{drag=null;stage.classList.remove('grab')};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
 c.tabIndex=0;c.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){turn=clamp(turn+(e.key==='ArrowLeft'?-2:2),0,42);e.preventDefault()}})}
/* the opening: the instrument turns into place as the light comes up */
function open(){R.classList.remove('hold');R.classList.add('up');if(RM){turn=REST;opened=true;return}const t0=performance.now(),A=8;turn=A;const st=t=>{if(drag||prog(stage)>.004){opened=true;return}const k=clamp((t-t0)/2900),e=1-Math.pow(1-k,3.2);turn=lerp(A,REST,e);if(k<1)requestAnimationFrame(st);else opened=true};requestAnimationFrame(st)}

/* ---------- the cutaway ---------- */
const inside=new Reel('inside',55),cut=$('#stage'),scr2=new Screen($('#stage canvas')),caps2=$$('#stage .cap').map(e=>({e,a:+e.dataset.a,b:+e.dataset.b})),bar2=$('#stage .pg i');let cur2=0;
const PACE2=[[0,0],[.1,0],[.28,17],[.36,23],[.7,38],[.82,47],[1,54]],FOC2=[[0,.5,1.42],[14,.5,1.22],[22,.5,1.22],[38,.5,1.22],[47,.44,1.7],[54,.44,1.7]];
function cutTick(){const p=prog(cut),f=track(PACE2,p)[1];cur2=RM?f:Math.abs(f-cur2)<.02?f:lerp(cur2,f,.16);const[,fx,z]=track(FOC2,cur2);scr2.draw(inside.near(cur2),fx,z,(cur2-36)/9);for(const c of caps2)c.e.classList.toggle('on',cur2>=c.a&&cur2<=c.b&&p>.02);bar2.style.transform=`scaleX(${p})`}

/* ---------- exact fields in a flat sample, by conformal mapping ---------- */
const TAU=Math.PI*2,PI=Math.PI,NC=110,D2R=PI/180;
const cm=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],cd=(a,b)=>{const d=b[0]*b[0]+b[1]*b[1];return[(a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d]},ex=a=>[Math.cos(a),Math.sin(a)];
function coefs(V){const l=[];for(let n=1;n<=NC;n++){let x=0,y=0;for(const[a,al]of V){x+=al*Math.cos(n*a*D2R);y-=al*Math.sin(n*a*D2R)}l.push([x,y])}
  const p=[[1,0]];for(let n=1;n<=NC;n++){let x=0,y=0;for(let k=1;k<=n;k++){const q=cm(l[k-1],p[n-k]);x+=q[0];y+=q[1]}p.push([x/n,y/n])}
  return p.map((q,n)=>{const s=1/(n+1)*Math.pow(1-n/(NC+1),.35);return[q[0]*s,q[1]*s]})}
function fmap(c,w){let x=0,y=0;const a=w[0]*.9985,b=w[1]*.9985;for(let n=c.length-1;n>=0;n--){const X=x*a-y*b+c[n][0];y=x*b+y*a+c[n][1];x=X}return[x*a-y*b,x*b+y*a]}
class Sample{
  constructor(V,cont){this.c=coefs(V);this.w=cont.map(a=>ex(a*D2R));this.a=cont;this.B=[];for(let i=0;i<360;i++)this.B.push(fmap(this.c,ex(i/360*TAU)));const X=this.B.map(p=>p[0]),Y=this.B.map(p=>p[1]);this.ox=(Math.max(...X)+Math.min(...X))/2;this.oy=(Math.max(...Y)+Math.min(...Y))/2;this.m=Math.max(...this.B.map(p=>Math.hypot(p[0]-this.ox,p[1]-this.oy)));this.F={}}
  at(w){const p=fmap(this.c,w);return[(p[0]-this.ox)/this.m,-(p[1]-this.oy)/this.m]}
  get edge(){return this._e||(this._e=this.B.map(p=>[(p[0]-this.ox)/this.m,-(p[1]-this.oy)/this.m]))}
  get p(){return this._p||(this._p=this.w.map(w=>this.at(w)))}
  range(i,j){const c1=this.w[i],c2=this.w[j],ar=w=>{const z=cd([w[0]-c1[0],w[1]-c1[1]],[w[0]-c2[0],w[1]-c2[1]]);return Math.atan2(z[1],z[0])};const a=ar(ex((this.a[i]+this.a[j])/2*D2R));let o=ar([0,0]);while(o<a)o+=TAU;return o-a<=PI?[a,1]:[a,-1]}
  pt(i,j,u,v,r){const c1=this.w[i],c2=this.w[j],ps=r[0]+r[1]*v*PI,e=Math.exp(u),z=[e*Math.cos(ps),e*Math.sin(ps)],q=cm(z,c2);return this.at(cd([c1[0]-q[0],c1[1]-q[1]],[1-z[0],-z[1]]))}
  /* current lines and lines of equal voltage between contacts i and j */
  field(i,j){const k=i+'-'+j;if(this.F[k])return this.F[k];const r=this.range(i,j),L=[],E=[],NL=11;for(let v=0;v<NL;v++){const P=[];for(let n=0;n<=70;n++){const s=n/70*2-1;P.push(this.pt(i,j,5.2*Math.sign(s)*Math.pow(Math.abs(s),1.35),(v+.5)/NL,r))}let l=0;P.S=[0];for(let n=1;n<P.length;n++){l+=Math.hypot(P[n][0]-P[n-1][0],P[n][1]-P[n-1][1]);P.S.push(l)}P.L=l;L.push(P)}
    for(let u=-3;u<=3.01;u+=.75){const P=[];for(let n=0;n<=48;n++)P.push(this.pt(i,j,u,n/48,r));E.push(P)}return this.F[k]={L,E}}
  R(i,j,m,n){const d=(a,b)=>Math.hypot(this.w[a][0]-this.w[b][0],this.w[a][1]-this.w[b][1]);return Math.abs(Math.log(d(m,i)*d(n,j)/(d(m,j)*d(n,i))))/PI} /* in units of the sheet resistance */
}
const along=(P,d)=>{d*=P.L;let a=0,b=P.S.length-1;while(b-a>1){const m=a+b>>1;P.S[m]<=d?a=m:b=m}const k=(d-P.S[a])/(P.S[b]-P.S[a]||1);return[lerp(P[a][0],P[b][0],k),lerp(P[a][1],P[b][1],k)]};
const CUR='#b1602a',VOL='#2b5f92',INK='#1b1e22',FILM=['#eef2f5','#dbe3ea'];
class Pad{ /* a crisp canvas in css pixels */
  constructor(c){this.c=c;this.g=c.getContext('2d');this.fit();new ResizeObserver(()=>{this.fit();this.dirty=1}).observe(c)}
  fit(){const r=this.c,d=Math.min(devicePixelRatio||1,2);this.w=r.clientWidth;this.h=r.clientHeight;r.width=Math.round(this.w*d);r.height=Math.round(this.h*d);this.d=d}
  begin(){const g=this.g;g.setTransform(this.d,0,0,this.d,0,0);g.clearRect(0,0,this.w,this.h);g.lineCap=g.lineJoin='round';return g}
}
const poly=(g,P,cx,cy,s)=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(cx+p[0]*s,cy+p[1]*s):g.moveTo(cx+p[0]*s,cy+p[1]*s))};
function drawFilm(g,S,cx,cy,s){g.save();g.shadowColor='rgba(28,36,46,.20)';g.shadowBlur=34;g.shadowOffsetY=16;poly(g,S.edge,cx,cy,s);g.closePath();const q=g.createLinearGradient(cx-s,cy-s,cx+s,cy+s);q.addColorStop(0,FILM[0]);q.addColorStop(1,FILM[1]);g.fillStyle=q;g.fill();g.restore();poly(g,S.edge,cx,cy,s);g.closePath();g.strokeStyle='rgba(27,30,34,.55)';g.lineWidth=1.2;g.stroke()}
function drawField(g,S,i,j,cx,cy,s,t,a=1,eq=1){const F=S.field(i,j);g.save();poly(g,S.edge,cx,cy,s);g.closePath();g.clip();
  if(eq){g.strokeStyle=VOL;g.globalAlpha=.2*a;g.lineWidth=1;for(const P of F.E){poly(g,P,cx,cy,s);g.stroke()}}
  g.strokeStyle=CUR;g.globalAlpha=.55*a;g.lineWidth=1.25;for(const P of F.L){poly(g,P,cx,cy,s);g.stroke()}
  g.globalAlpha=a;g.fillStyle=CUR;const n=5;F.L.forEach((P,v)=>{for(let q=0;q<n;q++){const u=((q/n+(v*.377)%1/n+t*.11)%1+1)%1,x=along(P,u),y=along(P,Math.min(1,u+.012)),an=Math.atan2(y[1]-x[1],y[0]-x[0]);g.globalAlpha=a*Math.min(1,Math.sin(PI*u)*3.4);g.save();g.translate(cx+x[0]*s,cy+x[1]*s);g.rotate(an);const k=clamp(s/170,.6,1.15);g.scale(k,k);g.beginPath();g.moveTo(5.5,0);g.lineTo(-3.6,-3.7);g.lineTo(-1.6,0);g.lineTo(-3.6,3.7);g.closePath();g.fill();g.restore()}});g.restore()}
function contact(g,x,y,n,on,col,r=12){g.save();g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=on?col:'#fff';g.shadowColor='rgba(20,28,38,.22)';g.shadowBlur=8;g.shadowOffsetY=2;g.fill();g.restore();g.beginPath();g.arc(x,y,r,0,TAU);g.strokeStyle=on?col:'rgba(27,30,34,.55)';g.lineWidth=1.3;g.stroke();g.fillStyle=on?'#fff':INK;g.font=`500 ${r*1.05}px Inter,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(n,x,y+.5)}
function meter(g,x,y,l,col,r=17){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle='#fff';g.fill();g.strokeStyle=col;g.lineWidth=1.6;g.stroke();g.fillStyle=col;g.font=`italic 400 ${r*1.35}px "Cormorant Garamond",serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(l,x,y+r*.02)}
/* a wire from contact a round the outside to contact b, with an instrument in the middle */
function wire(g,A,B,cx,cy,out,l,col,r,plus){/* each lead leaves its contact outwards, then follows a circle outside the sample to the meter */
  const a0=Math.atan2(A[1]-cy,A[0]-cx);let da=Math.atan2(B[1]-cy,B[0]-cx)-a0;while(da>PI)da-=TAU;while(da<=-PI)da+=TAU;const am=a0+da/2,dx=Math.cos(am),dy=Math.sin(am),q=[cx+dx*out,cy+dy*out],at=(t,k)=>[cx+Math.cos(t)*k,cy+Math.sin(t)*k];g.strokeStyle=col;g.lineWidth=1.6;
  for(const[z,t0,s]of[[A,a0,Math.sign(da)],[B,a0+da,-Math.sign(da)]]){const h=Math.abs(da)/2,c=Math.min(h*.6,.3),t1=t0+s*c,rz=Math.hypot(z[0]-cx,z[1]-cy);g.beginPath();g.moveTo(z[0],z[1]);g.lineTo(...at(t0,Math.max(rz,out*(1-c*.8))));g.quadraticCurveTo(...at(t0,out*1.0),...at(t1,out));g.arc(cx,cy,out,t1,am,s<0);g.stroke()}
  meter(g,q[0],q[1],l,col,r);if(plus!=null){const z=plus?A:B,w=plus?B:A,s=(o,ch)=>{const vx=o[0]-q[0],vy=o[1]-q[1],vd=Math.hypot(vx,vy)||1,tx=-dy,ty=dx,sg=Math.sign(vx*tx+vy*ty)||1;g.fillStyle=col;g.font='500 13px Inter,sans-serif';g.fillText(ch,q[0]+tx*sg*(r+10)+dx*8,q[1]+ty*sg*(r+10)+dy*8)};s(z,'+');s(w,'−')}}

/* ---------- 3: any shape ---------- */
const SQ=[[45,.5],[135,.5],[225,.5],[315,.5]],SQc=[135,45,-45,-135];
const SHAPES=[[SQ,SQc],[[[45,.5],[135,.5],[225,.5],[315,.5]],[112,62,-70,-120]],[[[0,0]],[150,62,-20,-112]],[[[104,.78],[18,.42],[-52,.3],[-128,.5]],[128,30,-34,-150]],[[[88,.7],[-28,.62],[214,.68]],[122,20,-58,-160]]];
const NAMES=['A square, contacts at the corners','The same square, contacts moved along the edge','A circle','A broken piece','A triangle'];
const mixS=(a,b,k)=>[[...a[0].map(([x,y])=>[x,y*(1-k)]),...b[0].map(([x,y])=>[x,y*k])],a[1].map((x,i)=>lerp(x,b[1][i],k))];
const cache=new Map(),getS=v=>{const k=Math.round(v*50)/50;if(!cache.has(k)){const i=Math.min(SHAPES.length-2,Math.floor(k)),q=mixS(SHAPES[i],SHAPES[i+1],k-i);if(cache.size>260)cache.clear();cache.set(k,new Sample(...q))}return cache.get(k)};
(()=>{const el=$('#shape');if(!el)return;const pad=new Pad($('canvas',el)),sl=$('input[type=range]',el),nm=$('.sh-n',el),bt=$$('.sh-t button',el),out={a:$('.ra b',el),b:$('.rb b',el),ab:$('.ra dd i',el),bb:$('.rb dd i',el),s:$('.rs b',el),e1:$('.e1',el),e2:$('.e2',el)};
  let v=0,goal=0,mode=0,seen=false,auto=!RM,wait=0,f=0;
  sl.addEventListener('input',()=>{auto=false;goal=+sl.value;if(RM)v=goal});bt.forEach((b,i)=>b.addEventListener('click',()=>{mode=i;auto=false;bt.forEach(x=>x.setAttribute('aria-pressed',x===b))}));
  const step=(t,dt)=>{if(!seen)return;if(auto){wait+=dt;if(wait>3.4){wait=0;if(mode===0){mode=1}else{mode=0;goal=(Math.round(goal)+1)%SHAPES.length;if(goal===0)v=v}bt.forEach((x,i)=>x.setAttribute('aria-pressed',i===mode))}sl.value=v}
    v=Math.abs(goal-v)<.012?goal:lerp(v,goal,1-Math.pow(.02,dt));f=lerp(f,mode,1-Math.pow(.004,dt));
    const S=getS(v),g=pad.begin(),w=pad.w,h=pad.h,cx=w/2,cy=h/2,s=Math.min(w,h)*.31,P=S.p.map(p=>[cx+p[0]*s,cy+p[1]*s]),o=s*1.34;
    drawFilm(g,S,cx,cy,s);const still=Math.abs(goal-v)<.05?1:.0;const a0=clamp(1-f*2),a1=clamp(f*2-1);
    if(a0>0){g.globalAlpha=a0;wire(g,P[0],P[1],cx,cy,o,'I',CUR,17);wire(g,P[2],P[3],cx,cy,o,'V',VOL,17);g.globalAlpha=1;drawField(g,S,0,1,cx,cy,s,t,a0)}
    if(a1>0){g.globalAlpha=a1;wire(g,P[1],P[2],cx,cy,o,'I',CUR,17);wire(g,P[3],P[0],cx,cy,o,'V',VOL,17);g.globalAlpha=1;drawField(g,S,1,2,cx,cy,s,t,a1)}
    const m=f<.5?0:1;P.forEach((p,i)=>contact(g,p[0],p[1],i+1,true,(m?[1,2]:[0,1]).includes(i)?CUR:VOL));
    const ra=100*S.R(0,1,2,3),rb=100*S.R(1,2,3,0);let lo=1,hi=1000;for(let i=0;i<46;i++){const q=(lo+hi)/2;Math.exp(-PI*ra/q)+Math.exp(-PI*rb/q)>1?hi=q:lo=q}const rs=(lo+hi)/2;
    out.a.textContent=ra.toFixed(1);out.b.textContent=rb.toFixed(1);out.ab.style.transform=`scaleX(${clamp(ra/75)})`;out.bb.style.transform=`scaleX(${clamp(rb/75)})`;out.s.textContent=rs.toFixed(1);out.e1.textContent=Math.exp(-PI*ra/rs).toFixed(3);out.e2.textContent=Math.exp(-PI*rb/rs).toFixed(3);nm.textContent=NAMES[Math.round(v)]};
  new IntersectionObserver(e=>{seen=e[0].isIntersecting},{rootMargin:'80px'}).observe(el);LIVE.push(step)})();

/* ---------- eight arrangements, as the firmware runs them ---------- */
var CFG=['2134','1234','3241','2341','4312','3412','1423','4123'],BIT=['0101','0001','0010','0110','1111','1011','1000','1100'];
(()=>{const el=$('#eight');if(!el)return;const ol=$('ol',el),sw=$$('.rl i',el),nx=$('.rl-n',el),NS='http://www.w3.org/2000/svg';
  const p=[[-30,-30],[30,-30],[30,30],[-30,30]];
  ol.innerHTML=CFG.map((c,k)=>{const[a,b,m,n]=[...c].map(x=>x-1);const arc=(i,j,cls,l)=>{const mx=(p[i][0]+p[j][0])/2,my=(p[i][1]+p[j][1])/2,d=Math.hypot(mx,my),ux=mx/d,uy=my/d,q=[ux*66,uy*66];return[i,j].map(z=>`<path class="${cls}" d="M${p[z]}Q${p[z][0]+ux*36} ${p[z][1]+uy*36} ${q}"/>`).join('')+`<circle class="${cls} mt" cx="${q[0]}" cy="${q[1]}" r="12"/><text class="${cls}" x="${q[0]}" y="${q[1]+5.5}">${l}</text>`};
    const mx=(p[a][0]+p[b][0])/2,my=(p[a][1]+p[b][1])/2,cv=`M${p[a]}Q${mx*.1} ${my*.1} ${p[b]}`,cv2=`M${p[a]}Q${mx*.62} ${my*.62} ${p[b]}`;
    return `<li><svg viewBox="-84 -84 168 168" role="img" aria-label="Reading ${k+1}: current from contact ${a+1} to contact ${b+1}, voltage between contacts ${m+1} and ${n+1}"><rect x="-30" y="-30" width="60" height="60" class="fm"/><path class="fl" d="${cv}"/><path class="fl" d="${cv2}"/>${arc(a,b,'ci','I')}${arc(m,n,'cv','V')}${p.map((q,i)=>`<circle class="ct" cx="${q[0]}" cy="${q[1]}" r="6.4"/><text class="cn" x="${q[0]}" y="${q[1]+3}">${i+1}</text>`).join('')}</svg><span><i>R</i><sub>${c.slice(0,2)},${c.slice(2)}</sub></span></li>`}).join('');
  const li=$$('li',ol);let n=-1,seen=false,hold=0;const set=k=>{n=k;li.forEach((x,i)=>x.classList.toggle('on',i===k));sw.forEach((x,i)=>x.classList.toggle('on',BIT[k][i]==='1'));nx.textContent=`Reading ${k+1} of 8`};set(0);
  li.forEach((x,i)=>x.addEventListener('pointerenter',()=>{hold=performance.now()+4000;set(i)}));
  new IntersectionObserver(e=>seen=e[0].isIntersecting,{threshold:.25}).observe(el);if(!RM)setInterval(()=>{if(seen&&performance.now()>hold&&!D.hidden)set((n+1)%8)},1500)})();

/* ---------- 4: the Hall effect, seen face-on ---------- */
(()=>{const el=$('#hall');if(!el)return;const pad=new Pad($('canvas',el)),S=new Sample(SQ,SQc),fb=$$('.hb button',el),tb=$$('.ht button',el),say=$('.hs',el);let B=1,type=-1,b=0,ty=-1,seen=false,auto=!RM,w8=0;
  const mark=()=>{fb.forEach((x,i)=>x.setAttribute('aria-pressed',(i?-1:1)===B));tb.forEach((x,i)=>x.setAttribute('aria-pressed',(i?1:-1)===type));const neg=type<0?4:2,sign=-type*B;say.innerHTML=`${type<0?'Electrons':'Holes'} are pushed towards contact ${B>0?4:2}. <span class="nw"><i>V</i><sub>24</sub> is <b>${sign>0?'positive':'negative'}</b>.</span>`};
  fb.forEach((x,i)=>x.addEventListener('click',()=>{B=i?-1:1;auto=false;mark()}));tb.forEach((x,i)=>x.addEventListener('click',()=>{type=i?1:-1;auto=false;mark()}));mark();
  LIVE.push((t,dt)=>{if(!seen)return;if(auto){w8+=dt;if(w8>4.2){w8=0;B=-B;mark()}}b=lerp(b,B,1-Math.pow(.01,dt));ty=lerp(ty,type,1-Math.pow(.004,dt));
    const g=pad.begin(),W=pad.w,H=pad.h,cx=W/2,cy=H*.46,s=Math.min(W,H)*.40,P=S.p.map(p=>[cx+p[0]*s,cy+p[1]*s]);drawFilm(g,S,cx,cy,s);
    /* the field: dots point towards you, crosses away */
    const q=s*.707,k=Math.abs(b);g.globalAlpha=.85*k;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const x=cx+i*q*.58,y=cy+j*q*.58,r=clamp(s*.052,7,11);g.beginPath();g.arc(x,y,r,0,TAU);g.strokeStyle='rgba(27,30,34,.42)';g.lineWidth=1.1;g.stroke();if(b>0){g.beginPath();g.arc(x,y,r*.26,0,TAU);g.fillStyle='rgba(27,30,34,.62)';g.fill()}else{const c=r*.7;g.beginPath();g.moveTo(x-c,y-c);g.lineTo(x+c,y+c);g.moveTo(x+c,y-c);g.lineTo(x-c,y+c);g.stroke()}}g.globalAlpha=1;
    /* carriers drift along the current lines and are pushed to one side. electrons run against the current */
    const F=S.field(0,2),NQ=6;g.save();poly(g,S.edge,cx,cy,s);g.closePath();g.clip();g.strokeStyle=CUR;g.globalAlpha=.26;g.lineWidth=1.1;for(const L of F.L){poly(g,L,cx,cy,s);g.stroke()}
    const push=[-.707*b,.707*b];F.L.forEach((L,v)=>{for(let n=0;n<NQ;n++){let u=((n/NQ+v*.139+t*.055)%1);const a=Math.min(1,Math.sin(PI*u)*3.2),m=Math.sin(PI*u)*.09;const x=along(L,ty<0?1-u:u),px=cx+(x[0]+push[0]*m)*s,py=cy+(x[1]+push[1]*m)*s;g.globalAlpha=a;chg(g,px,py,ty<0?-1:1,clamp(s*.03,4,5.6))}});g.restore();
    /* the charge that has gathered at contacts 2 and 4 */
    const at4=type*(b>0?1:-1);for(const[c,sg]of[[3,at4],[1,-at4]]){for(let n=0;n<7;n++){const an=(c===3?-90:90)+n*15,a2=an*D2R,r=s*(.17+(n%2)*.075),x=P[c][0]+Math.cos(a2)*r,y=P[c][1]+Math.sin(a2)*r;g.globalAlpha=.92*k;chg(g,x,y,sg,clamp(s*.034,4.6,6.4))}}g.globalAlpha=1;
    /* wires: current through 1 and 3, voltage across 2 and 4 */
    const o=s*1.14,lx=cx-o,rx=cx+o,y1=cy+s*1.0,y2=cy+s*1.17,run=(pts,col,halo)=>{const d=()=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()};if(halo){g.strokeStyle='#fff';g.lineWidth=8;d()}g.strokeStyle=col;g.lineWidth=1.6;d()};
    run([P[0],[lx,P[0][1]],[lx,y1],[P[2][0],y1],P[2]],CUR);run([[P[3][0],y1-9],[P[3][0],y1+9]],VOL,1);run([P[3],[P[3][0],y2],[rx,y2],[rx,P[1][1]],P[1]],VOL);meter(g,lx,cy,'I',CUR,17);meter(g,rx,cy,'V',VOL,17);
    P.forEach((p,i)=>contact(g,p[0],p[1],i+1,true,i%2?VOL:CUR))});
  function chg(g,x,y,s,r){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=s<0?'#2b5f92':'#b1602a';g.fill();g.strokeStyle='#fff';g.lineWidth=1.2;g.beginPath();g.moveTo(x-r*.5,y);g.lineTo(x+r*.5,y);if(s>0){g.moveTo(x,y-r*.5);g.lineTo(x,y+r*.5)}g.stroke()}
  new IntersectionObserver(e=>{seen=e[0].isIntersecting},{rootMargin:'80px'}).observe(el)})();

/* ---------- text and pictures arrive as they are reached ---------- */
{const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('vis');io.unobserve(e.target)}}),{rootMargin:'0px 0px -9% 0px'});$$('.rv').forEach(e=>io.observe(e))}
{const n=$('.cv b');if(n&&!RM)new IntersectionObserver((e,o)=>{if(!e[0].isIntersecting)return;o.disconnect();const t0=performance.now(),st=t=>{const k=clamp((t-t0)/1500);n.firstChild.data=(.19*(1-Math.pow(1-k,3))).toFixed(2);if(k<1)requestAnimationFrame(st)};requestAnimationFrame(st)},{threshold:.6}).observe(n)}
{const d=$('dialog.ph');$$('.mk button').forEach(b=>b.addEventListener('click',()=>{const i=$('img',b);$('img',d).src=i.src;$('img',d).alt=i.alt;$('p',d).textContent=i.alt;d.showModal()}));d.addEventListener('click',e=>{if(e.target===d||e.target.closest('button'))d.close()})}

/* ---------- one clock for everything ---------- */
let last=performance.now();const near=(el,m=200)=>{const r=el.getBoundingClientRect();return r.bottom>-m&&r.top<innerHeight+m};
function frame(t){const dt=Math.min(.05,(t-last)/1000);last=t;if(near(stage))showTick();if(near(cut)){inside.all();cutTick()}else if(near(cut,innerHeight*3))inside.all();for(const f of LIVE)f(RM?0:t/1000,dt);requestAnimationFrame(frame)}
/* ---------- start ---------- */
const b0=$('.seal b'),go=v=>{b0.style.transform=`scaleX(${v})`};let got=0;go(.08);
const first=[34,8,12,16,20,24,28,31,36,40];const load=Promise.all(first.map(i=>Promise.resolve(orbit.get(i)).then(()=>{got++;go(.08+.84*got/first.length)})));
Promise.race([load,new Promise(r=>setTimeout(r,5000))]).then(()=>Promise.all([orbit.get(34),D.fonts.ready])).then(()=>{go(1);requestAnimationFrame(frame);setTimeout(()=>{open();orbit.all(34);setTimeout(()=>{if(!save||scrollY>10)film.all(0)},small?900:300);addEventListener('scroll',()=>film.all(0),{once:true,passive:true})},RM?0:380)});
$$('.back').forEach(b=>b.addEventListener('click',e=>{let same=false;try{const u=new URL(D.referrer);same=u.origin===location.origin&&/notes/.test(u.pathname)}catch(x){}if(same&&history.length>1){e.preventDefault();history.back()}}));
