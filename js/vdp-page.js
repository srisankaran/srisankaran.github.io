/* The Van der Pauw page: rendered frames that follow the scroll or the hand, the relay sequence, and live physics drawings. */
const D=document,R=D.documentElement,$=(q,o=D)=>o.querySelector(q),$$=(q,o=D)=>[...o.querySelectorAll(q)];
const LIVE=[];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,ease=x=>x*x*(3-2*x);
const small=Math.min(innerWidth,innerHeight)<700||innerWidth<900,VER='?v=7',DIR='images/vdp/'+(small?'s':'l')+'/';
const save=navigator.connection&&navigator.connection.saveData;
const Z=()=>parseFloat(getComputedStyle(R).zoom)||1;
/* the exact height of the screen in page pixels; phones keep it steady while their toolbars slide */
{let w=0,h=0;const set=()=>{if(innerWidth===w&&Math.abs(innerHeight-h)<130)return;w=innerWidth;h=innerHeight;const z=Z();R.style.setProperty('--vh',h/z+'px');R.style.setProperty('--uz',z)};set();addEventListener('resize',set)}

/* the private preview copy of the site holds each set of frames in one file, js/vdp-frames-*.js; the public site loads them one by one */
const PACK=!/(^|\.)srisankaran\.com$|github\.io$|^localhost$/.test(location.hostname);

/* ---------- a set of rendered frames ---------- */
class Reel{
  constructor(name,n,loop,v){this.name=name;this.v=v?"?v=a"+v:VER;this.n=n;this.loop=loop;this.im=Array(n).fill(null);this.ok=new Uint8Array(n);this.q=[];this.done=0}
  src(i){return `${DIR}${this.name}/${String(i).padStart(3,'0')}.webp${this.v}`}
  get(i){if(this.ok[i]||this.im[i])return this.im[i]&&this.im[i].p;const m=new Image();m.decoding='async';this.im[i]=m;const ok=()=>{this.ok[i]=1;this.done++;this.onload&&this.onload(i)},no=()=>{this.im[i]=null};
    if(PACK)return m.p=(this.pk=this.pk||import(`./vdp-frames-${small?'s':'l'}-${this.name}.js`)).then(k=>{m.src='data:image/webp;base64,'+k.default[i];return m.decode()}).then(ok).catch(no);
    m.src=this.src(i);return m.p=m.decode().then(ok).catch(no)}
  /* coarse first, so any position has something close to show, then the gaps */
  all(first=0){if(this.started)return;this.started=1;const s=new Set(),add=i=>{if(i>=0&&i<this.n&&!s.has(i)){s.add(i);this.q.push(i)}};add(first);for(const st of[16,8,4,2,1])for(let i=0;i<this.n;i+=st)add(i);const go=()=>{const i=this.q.shift();if(i==null)return;Promise.resolve(this.get(i)).then(go)};for(let k=0;k<(small?4:6);k++)go()}
  near(f){const n=this.n;f=Math.round(f);f=this.loop?((f%n)+n)%n:clamp(f,0,n-1);for(let d=0;d<n;d++)for(const s of d?[-d,d]:[0]){let k=f+s;if(this.loop)k=((k%n)+n)%n;if(k>=0&&k<n&&this.ok[k])return this.im[k]}return null}
}
/* several sets of frames shown as one: each part says which of its frames belongs to a place in the whole */
class Join{constructor(...p){this.p=p}at(f){return this.p.find(q=>f<=q[0])||this.p[this.p.length-1]}near(f){const q=this.at(f);return q[1].near(q[2](f))||reels.film.near(119)}all(i){for(const r of new Set(this.p.map(q=>q[1])))r.all(i)}}
/* the frames have no background: the instrument and its own shadow are laid over the page */
class Screen{
  constructor(c,max=2000){this.c=c;this.max=max;this.g=c.getContext('2d');this.size();new ResizeObserver(()=>{this.size();this.last=null;this.again&&this.again()}).observe(c)}
  size(){const w=this.c.clientWidth,h=this.c.clientHeight,d=Math.min((devicePixelRatio||1)*Z(),2,(small?1400:this.max)/Math.max(w,1));this.w=Math.max(1,Math.round(w*d));this.h=Math.max(1,Math.round(h*d));this.c.width=this.w;this.c.height=this.h}
  /* fx, fy: the point of the frame to keep in view; z: how far a narrow screen may enlarge it; cov: 1 where the picture must reach the sides */
  draw(m,fx=.5,z=1.3,cov=0,fy=.5,dy=0){if(!m)return;const k=m.src.slice(-60)+fx.toFixed(3)+z.toFixed(3)+cov.toFixed(2)+fy.toFixed(3)+dy.toFixed(3);if(k===this.last)return;this.last=k;
    const{g,w,h}=this,iw=m.naturalWidth,ih=m.naturalHeight,ar=iw/ih;let dw=Math.max(w,h*ar);if(w/h>ar)dw=lerp(h*ar,w,ease(clamp(cov)));if(w/h<1.5)dw=Math.min(dw,Math.max(w,w*z));
    const dh=dw/ar,x=dw<w?(w-dw)/2:clamp(w/2-dw*fx,w-dw,0),y=(dh>=h?clamp(h/2-dh*fy,h-dh,0):(h-dh)*.5)+dy*h;
    g.clearRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(m,x,y,dw,dh);
    /* where the picture is shorter than its place, its top and bottom melt into the page */
    if(w/h<1.5&&dh<h-2&&dw>w+2){const f=dh*.13;g.globalCompositeOperation='destination-out';for(const[p,q]of[[y,y+f],[y+dh,y+dh-f]]){const s=g.createLinearGradient(0,p,0,q);s.addColorStop(0,'#000');s.addColorStop(.5,'rgba(0,0,0,.42)');s.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=s;g.fillRect(0,Math.min(p,q)-1,w,f+2)}g.globalCompositeOperation='source-over'}}
}
const track=(K,f)=>{let a=K[0];for(const b of K){if(f<=b[0]){const k=b[0]===a[0]?1:ease(clamp((f-a[0])/(b[0]-a[0])));return a.map((v,i)=>lerp(v,b[i],k))}a=b}return a};
const prog=el=>{const r=el.getBoundingClientRect(),t=r.height-innerHeight;return clamp(-r.top/Math.max(1,t))};

/* ---------- 1: the instrument, turned by hand (js/vdp-view.js draws it) ---------- */
/* the still picture's own size: the widest and tallest the instrument gets in a full turn, in centimetres, and its scale */
const PW=59.99,PH=42.00,PS=21.428;
const stv=$('#v3'),poster=$('.vt-p0',stv);let view=null;
/* where it stands: in the middle, between the words and the buttons. In page pixels */
function place(){const z=Z(),b=stv.getBoundingClientRect(),W=b.width/z,H=b.height/z,l=[...$('.vt-x').children].filter(e=>e.getBoundingClientRect().height).pop().getBoundingClientRect(),top=(l.bottom-b.top)/z+clamp(H*.018,8,18),k=$('.vt-b').getBoundingClientRect(),foot=(k.height?(k.top-b.top)/z:H*.985)-clamp(H*.016,6,16);
  return{cx:W/2,cy:(top+foot)/2,w:Math.min(W*.95,980),h:Math.max(140,foot-top)}}
const setPoster=()=>{const q=place(),s=Math.min(q.w/PW,q.h/PH);poster.style.width=1600*s/PS+'px';poster.style.left=q.cx+'px';poster.style.top=q.cy+'px'};
/* it turns into place as the light comes up */
function open(){R.classList.remove('g-on');R.classList.add('g-up');const g=$('.gate'),im=$('img',g),lg=$('.nh-b img'),z=Z();
  if(!view){setPoster();stv.classList.add('still')}
  if(RM){g.remove();if(view)view.enter(1);return}
  const a=im.getBoundingClientRect(),b=lg.getBoundingClientRect();g.style.setProperty('--tx_',(b.left+b.width/2-a.left-a.width/2)/z+'px');g.style.setProperty('--ty_',(b.top+b.height/2-a.top-a.height/2)/z+'px');g.style.setProperty('--sc_',Math.min(b.width/a.width,b.height/a.height)||.5);
  lg.style.opacity=0;g.classList.add('out');setTimeout(()=>{lg.style.transition='opacity .3s';lg.style.opacity='';im.style.transition='opacity .3s';im.style.opacity=0},840);setTimeout(()=>{g.remove();lg.style.transition=''},1250);
  if(view)view.enter()}

/* ---------- 2: pictures that follow the scroll ---------- */
class Film{
  constructor(sel,reel,pace,focus,cov){this.el=$(sel);this.r=reel;this.pace=pace;this.focus=focus;this.cov=cov;this.s=new Screen($('canvas',this.el));this.s.again=()=>this.paint();this.caps=$$('.cap',this.el).map(e=>({e,a:+e.dataset.a,b:+e.dataset.b}));this.bar=$('.pg i',this.el);this.cur=0;this.a=0}
  paint(){const[,fx,z,fy=.5]=track(this.focus,this.cur);this.s.draw(this.r.near(this.cur),fx,z,this.cov(this.cur),fy)}
  tick(t,dt){const p=prog(this.el),f=track(this.pace,p)[1];this.cur=RM||Math.abs(f-this.cur)<.02?f:lerp(this.cur,f,1-Math.pow(.00003,dt));this.paint();
    const q=this.el.getBoundingClientRect(),h=innerHeight,on=q.top<h*.45&&q.bottom>h*.7;for(const c of this.caps)c.e.classList.toggle('on',on&&this.cur>=c.a&&this.cur<=c.b);this.bar.style.transform=`scaleX(${p})`}}
const reels={film:new Reel('film',141),relay:new Reel('relay',32,0,3),inside:new Reel('inside',55),story:new Reel('story',276,0,3),method:new Reel('method',168,0,1),close:new Reel('close',60,0,1),holder:new Reel('holder',36),way:new Reel('way',54)};
/* first towards the sample holder, which is lifted out (way), opened (holder), closed again and lowered, on the way to the controls (way). Then the film, and at its end the whole (way) */
const show=new Join([17.5,reels.way,f=>f],[53,reels.holder,f=>f-18],[71.4,reels.holder,f=>Math.max(0,(71-f)*35/18)],[86,reels.way,f=>f-54],[166.4,reels.film,f=>f-59],[176.5,reels.way,f=>32+(f-167)],[200,reels.way,f=>42+(f-177)]);
/* scroll: how much of it each stretch of the story takes */
const steps=K=>{const T=K.reduce((a,k)=>a+k[1],0);let s=0;return K.map(k=>[(s+=k[1])/T,k[0]])};
/* the close: at first only the photograph of the bench. The view draws back, and the photograph is what the instrument's screen shows */
class Close{
  constructor(){const e=this.el=$('#end');this.pin=$('.pin',e);[this.i,this.p,this.a,this.b,this.c,this.n]=['.fi-i','.fi-p','.t1','.t2','.t3','.fi-n'].map(q=>$(q,e));this.cur=-1;this.w=$$('.ve-w>*');for(const s of this.w)s.innerHTML=s.textContent.trim().split(' ').map(x=>`<i>${x}</i>`).join(' ');this.w=$$('.ve-w i')}
  tick(t,dt){const q=this.el.getBoundingClientRect(),h=innerHeight;
    if(this.w.length&&$('.ve-w')){const z=$('.ve-w').getBoundingClientRect(),k=RM?1:clamp((h*.86-z.top)/(h*.5));if(k!==this.k){this.k=k;this.w.forEach((e,i)=>e.style.setProperty('--o',ease(clamp(k*(this.w.length+3)-i,0,3)/3).toFixed(3)))}}
    if(q.top>h||q.bottom<0)return;const go=prog(this.el),p=this.cur<0||RM||Math.abs(go-this.cur)<.0004?go:lerp(this.cur,go,1-Math.pow(.0004,dt)),W=this.pin.clientWidth,H=this.pin.clientHeight,key=p+'/'+W+'/'+H;if(key===this.last)return;this.last=key;this.cur=p;
    const sg=(a,b)=>ease(clamp((p-a)/(b-a))),up=W/H<.9,low=H<480,k=sg(.17,.47),m=sg(.63,.74);
    const w0=up?W-28:Math.min(W*.9,H*(low?1.3:1.29),1500),c0=[W/2,up?H*.36:H*.5],iw0=up?W*1.16:Math.min(W*.82,H*1.26),iw=iw0*lerp(1,up?.97:.80,m),cy=H*lerp(up?.56:.62,up?.60:.695,m);
    /* the screen: its middle, width and height in the picture of the instrument */
    const S=[.6583,.3955,.2005,.1745],s0=w0/(S[2]*iw0),s=Math.pow(s0,1-k),g=(s0-s)/(s0-1),X=lerp(c0[0],W/2+(S[0]-.5)*iw,g),Y=lerp(c0[1],cy+(S[1]-.5)*iw*.5625,g),I=iw*s;
    this.i.style.width=iw0+'px';this.i.style.height=iw0*.5625+'px';this.i.style.transform=`translate(${X-S[0]*I}px,${Y-S[1]*I*.5625}px) scale(${I/iw0})`;this.i.style.opacity=clamp((s0*.72-s)/(s0*.42));
    const pw=S[2]*I,ph=lerp(w0/1.5/w0,S[3]*.5625/S[2],sg(.17,.4))*pw;this.p.style.width=w0+'px';this.p.style.height=ph/pw*w0+'px';this.p.style.transform=`translate(${X-pw/2}px,${Y-ph/2}px) rotate(${.55*k}deg) scale(${pw/w0})`;this.p.style.opacity=1-sg(.49,.56);this.p.style.setProperty('--sh',1-sg(.13,.2));this.p.style.visibility=p>.565?'hidden':'';
    const put=(e,o,y)=>{e.style.opacity=o;e.style.transform=`translateY(${y}px)`;e.style.visibility=o<.01?'hidden':'visible'};
    if(up)this.a.style.cssText=`left:22px;top:${c0[1]+w0/3+26}px`;else{const x=c0[0]-w0/2,f=w0*(low?.035:.045);this.a.style.cssText=`left:${x+f}px;top:auto;bottom:${H-(c0[1]+w0/3)+f*.85}px;max-width:${w0*.62}px`}
    const o1=1-sg(.12,.19);put(this.a,o1,-24*(1-o1));const o2=sg(.46,.53)*(1-sg(.62,.67));put(this.b,o2,24*(1-sg(.46,.53)));const o3=sg(.68,.75);put(this.c,o3,30*(1-o3));
    this.n.textContent=String(Math.round(609298*(1-Math.pow(1-clamp((p-.68)/.17),3)))).padStart(6,'0');this.n.style.setProperty('--gx',lerp(100,0,sg(.70,1))+'%')}
}
const films=[
 new Film('#story',reels.story,steps([[0,0],[6,9],[24,8],[35,5],[39.4,8],[56,7],[64.5,8],[66.8,3],[71.8,7],[74.5,2],[80,4],[97.3,9],[100.5,3],[118.6,10],[124,3],[130.5,5],[133.4,7],[136.5,3],[145.2,9],[151,4],[161,9],[166,4],[181,11],[188,4],[202.2,10],[204.6,2],[208.8,6],[211,2],[224.4,10],[228.5,4],[235.4,9],[239.5,3],[243.7,7],[253.5,8],[260.6,8],[271.8,8],[275.5,8]]),
  [[0,0.39,1.4],[20,0.44,1.7],[36,0.42,1.75],[42,0.42,1.75],[56,0.35,1.55],[65,0.35,1.55],[69,0.36,1.7],[97,0.38,1.7],[101,0.36,1.5],[122,0.37,1.5],[132,0.35,1.6],[137,0.24,1.8],[150,0.35,1.5],[162,0.35,1.5],[167,0.28,1.8],[184,0.28,1.8],[189,0.72,1.9],[205,0.7,1.7],[218,0.7,1.6],[235,0.69,1.6],[239,0.42,1.8],[262,0.3,1.6],[275,0.3,1.6]],f=>1),
 new Film('#method',reels.method,steps([[0,0],[4,5],[20.5,11],[24,2],[30,4],[37,6],[46.5,10],[55.0,4],[59.3,9],[66.3,5],[76.7,10],[80.2,3],[84.2,11],[97.5,9],[104.5,11],[107.1,2],[109.4,12],[110.6,6],[123.6,10],[135.4,11],[144.1,8],[148.3,14],[155.4,5],[160.7,10],[165.4,5],[167,8]]),
  [[0,0.34,1.45,0.5],[11,0.42,1.5,0.5],[21,0.3,1.5,0.5],[23,0.32,1.7,0.5],[29,0.36,1.6,0.5],[34,0.36,1.35,0.47],[47,0.36,1.35,0.47],[49,0.33,1.5,0.5],[59.3,0.33,1.5,0.5],[65.4,0.32,1.7,0.46],[71.5,0.34,1.6,0.5],[76.7,0.34,1.6,0.5],[81.0,0.3,1.75,0.455],[117.5,0.3,1.75,0.455],[128.0,0.33,1.55,0.48],[148.8,0.33,1.5,0.48],[158.4,0.42,1.2,0.5],[162,0.42,1.2,0.5],[166,0.5,1.44,0.5]],f=>f<158?1:(165-f)/7),
 new Film('#last',reels.close,steps([[0,0],[3,7],[4.6,2],[7.8,7],[9.2,2],[13.2,8],[24,9],[36.5,10],[47,8],[59,11]]),[[0,0.31,1.6],[13,0.33,1.6],[23,0.42,1.3],[38,0.47,1.35],[59,0.49,1.38]],f=>(36-f)/12),
 new Film('#show',show,steps([[0,0],[2,4],[15,8],[18.4,8],[24,3],[38,7],[44,8],[49.5,5],[53.5,9],[71,4],[78,3],[88,6],[99,6],[108,5],[112,5],[122,5],[125,2],[141,9],[151,5],[165,9],[171,3],[178,2],[182,5],[188,8]]),
  [[0,.5,1.44],[14,.58,1.6],[20,.59,1.7],[33,.61,1.9],[42,.61,1.9],[49,.65,1.9],[53,.65,1.9],[71,.58,1.6],[80,.42,1.9],[88,.34,2.2],[95,.30,2.2],[99,.34,2.2],[108,.63,1.7],[112,.63,1.7],[122,.5,1.42],[142,.5,1.42],[151,.47,1.75],[163,.47,1.75],[172,.47,1.6],[178,.5,1.45],[188,.63,1.36]],f=>Math.min((f-3)/8,(186-f)/8)),
 new Film('#relay',reels.relay,[[0,0],[.16,2.6],[.24,4],[.4,9],[.52,11],[.9,31],[1,31]],innerWidth<innerHeight?[[0,.5,1.7],[11,.5,1.7],[31,.63,1.28]]:[[0,.565,1.7],[11,.565,1.7],[31,.5,1]],f=>1-(f-23)/5),
 new Film('#stage',reels.inside,[[0,0],[.1,0],[.28,17],[.36,23],[.7,38],[.82,47],[1,54]],[[0,.5,1.42],[14,.5,1.22],[22,.43,1.12],[38,.43,1.12],[47,.38,1.6],[54,.38,1.6]],f=>(f-36)/9)];
/* the two readings, 41.62 and 10.04 ohms, and the one sheet resistance that satisfies both */
{const e=$('#last'),c=$('canvas',e);let k=-1;LIVE.push(()=>{const q=e.getBoundingClientRect();if(q.top>innerHeight||q.bottom<0)return;const t=clamp(q.top/innerHeight*2.5).toFixed(2);if(t!==k){k=t;c.style.setProperty('--tm',t)}})}
{const f=films.find(f=>f.el.id==='method'),y=r=>Math.exp(-Math.PI*41.6173/r)+Math.exp(-Math.PI*10.0398/r),X=r=>34+r*1.8,Y=v=>106-62*v;let d='',k=-1;for(let r=2;r<=200;r+=3)d+=(d?'L':'M')+X(r).toFixed(1)+' '+Y(y(r)).toFixed(1);$('#eq-c').setAttribute('d',d);
 LIVE.push(()=>{const q=RM?1:ease(clamp((f.cur-107.4)/2.6));if(q===k)return;k=q;const r=lerp(188,100,q),v=y(r);$('#eq-p').setAttribute('cx',X(r));$('#eq-p').setAttribute('cy',Y(v));$('#eq-d').setAttribute('d',`M${X(r)} 106V${Y(v)}`);$('#eq-s').textContent=r.toFixed(1);$('#eq-t').textContent=v.toFixed(3);$('.eq-x').style.setProperty('--ok',q>.985?1:0)})}
{const c=new Close();LIVE.push((t,dt)=>c.tick(t,dt))}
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
const CUR='#a87a2b',VOL='#3a342b',INK='#201d19',FILM=['#fffefb','#efe6d4'];
class Pad{ /* a crisp canvas in css pixels */
  constructor(c){this.c=c;this.g=c.getContext('2d');this.fit();new ResizeObserver(()=>{this.fit();this.dirty=1}).observe(c)}
  fit(){const r=this.c,d=Math.min(devicePixelRatio||1,2);this.w=r.clientWidth;this.h=r.clientHeight;r.width=Math.round(this.w*d);r.height=Math.round(this.h*d);this.d=d}
  begin(){const g=this.g;g.setTransform(this.d,0,0,this.d,0,0);g.clearRect(0,0,this.w,this.h);g.lineCap=g.lineJoin='round';return g}
}
const poly=(g,P,cx,cy,s)=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(cx+p[0]*s,cy+p[1]*s):g.moveTo(cx+p[0]*s,cy+p[1]*s))};
function drawFilm(g,S,cx,cy,s){g.save();g.shadowColor='rgba(110,84,36,.26)';g.shadowBlur=34;g.shadowOffsetY=16;poly(g,S.edge,cx,cy,s);g.closePath();const q=g.createLinearGradient(cx-s,cy-s,cx+s,cy+s);q.addColorStop(0,FILM[0]);q.addColorStop(1,FILM[1]);g.fillStyle=q;g.fill();g.restore();poly(g,S.edge,cx,cy,s);g.closePath();g.strokeStyle='rgba(70,56,28,.5)';g.lineWidth=1.2;g.stroke()}
function drawField(g,S,i,j,cx,cy,s,t,a=1,eq=1){const F=S.field(i,j);g.save();poly(g,S.edge,cx,cy,s);g.closePath();g.clip();
  if(eq){g.strokeStyle=VOL;g.globalAlpha=.2*a;g.lineWidth=1;for(const P of F.E){poly(g,P,cx,cy,s);g.stroke()}}
  g.strokeStyle=CUR;g.globalAlpha=.55*a;g.lineWidth=1.25;for(const P of F.L){poly(g,P,cx,cy,s);g.stroke()}
  g.globalAlpha=a;g.fillStyle=CUR;const n=5;F.L.forEach((P,v)=>{for(let q=0;q<n;q++){const u=((q/n+(v*.377)%1/n+t*.11)%1+1)%1,x=along(P,u),y=along(P,Math.min(1,u+.012)),an=Math.atan2(y[1]-x[1],y[0]-x[0]);g.globalAlpha=a*Math.min(1,Math.sin(PI*u)*3.4);g.save();g.translate(cx+x[0]*s,cy+x[1]*s);g.rotate(an);const k=clamp(s/170,.6,1.15);g.scale(k,k);g.beginPath();g.moveTo(5.5,0);g.lineTo(-3.6,-3.7);g.lineTo(-1.6,0);g.lineTo(-3.6,3.7);g.closePath();g.fill();g.restore()}});g.restore()}
function contact(g,x,y,n,on,col,r=12){g.save();g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=on?col:'#fff';g.shadowColor='rgba(96,72,28,.3)';g.shadowBlur=8;g.shadowOffsetY=2;g.fill();g.restore();g.beginPath();g.arc(x,y,r,0,TAU);g.strokeStyle=on?col:'rgba(70,56,28,.5)';g.lineWidth=1.3;g.stroke();g.fillStyle=on?'#fff':INK;g.font=`500 ${r*1.05}px Inter,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(n,x,y+.5)}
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
    const S=getS(v),g=pad.begin(),w=pad.w,h=pad.h,cx=w/2,cy=h/2,s=Math.min(w,h)*.335,P=S.p.map(p=>[cx+p[0]*s,cy+p[1]*s]),o=s*1.34;
    drawFilm(g,S,cx,cy,s);const still=Math.abs(goal-v)<.05?1:.0;const a0=clamp(1-f*2),a1=clamp(f*2-1);
    if(a0>0){g.globalAlpha=a0;wire(g,P[0],P[1],cx,cy,o,'I',CUR,17);wire(g,P[2],P[3],cx,cy,o,'V',VOL,17);g.globalAlpha=1;drawField(g,S,0,1,cx,cy,s,t,a0)}
    if(a1>0){g.globalAlpha=a1;wire(g,P[1],P[2],cx,cy,o,'I',CUR,17);wire(g,P[3],P[0],cx,cy,o,'V',VOL,17);g.globalAlpha=1;drawField(g,S,1,2,cx,cy,s,t,a1)}
    const m=f<.5?0:1;P.forEach((p,i)=>contact(g,p[0],p[1],i+1,true,(m?[1,2]:[0,1]).includes(i)?CUR:VOL));
    const ra=100*S.R(0,1,2,3),rb=100*S.R(1,2,3,0);let lo=1,hi=1000;for(let i=0;i<46;i++){const q=(lo+hi)/2;Math.exp(-PI*ra/q)+Math.exp(-PI*rb/q)>1?hi=q:lo=q}const rs=(lo+hi)/2;
    out.a.textContent=ra.toFixed(1);out.b.textContent=rb.toFixed(1);out.ab.style.transform=`scaleX(${clamp(ra/75)})`;out.bb.style.transform=`scaleX(${clamp(rb/75)})`;out.s.textContent=rs.toFixed(1);out.e1.textContent=Math.exp(-PI*ra/rs).toFixed(3);out.e2.textContent=Math.exp(-PI*rb/rs).toFixed(3);nm.textContent=NAMES[Math.round(v)]};
  new IntersectionObserver(e=>{seen=e[0].isIntersecting},{rootMargin:'80px'}).observe(el);LIVE.push(step)})();

/* ---------- 4: the Hall effect, seen face-on ---------- */
(()=>{const el=$('#hall');if(!el)return;const pad=new Pad($('canvas',el)),S=new Sample(SQ,SQc),fb=$$('.hb button',el),tb=$$('.ht button',el),say=$('.hs',el);let B=1,type=-1,b=0,ty=-1,seen=false,auto=!RM,w8=0;
  const mark=()=>{fb.forEach((x,i)=>x.setAttribute('aria-pressed',(i?-1:1)===B));tb.forEach((x,i)=>x.setAttribute('aria-pressed',(i?1:-1)===type));const sign=type*B;say.innerHTML=`${type<0?'Electrons':'Holes'} are pushed towards contact ${B>0?4:2}. <span class="nw"><i>V</i><sub>42</sub> is <b>${sign>0?'positive':'negative'}</b>.</span>`};
  fb.forEach((x,i)=>x.addEventListener('click',()=>{B=i?-1:1;auto=false;mark()}));tb.forEach((x,i)=>x.addEventListener('click',()=>{type=i?1:-1;auto=false;mark()}));mark();
  LIVE.push((t,dt)=>{if(!seen)return;if(auto){w8+=dt;if(w8>4.2){w8=0;B=-B;mark()}}b=lerp(b,B,1-Math.pow(.01,dt));ty=lerp(ty,type,1-Math.pow(.004,dt));
    const g=pad.begin(),W=pad.w,H=pad.h,cx=W/2,cy=H*.46,s=Math.min(W,H)*.40,P=S.p.map(p=>[cx+p[0]*s,cy+p[1]*s]);drawFilm(g,S,cx,cy,s);
    /* the field: dots point towards you, crosses away */
    const q=s*.707,k=Math.abs(b);g.globalAlpha=.85*k;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const x=cx+i*q*.58,y=cy+j*q*.58,r=clamp(s*.052,7,11);g.beginPath();g.arc(x,y,r,0,TAU);g.strokeStyle='rgba(70,56,28,.38)';g.lineWidth=1.1;g.stroke();if(b>0){g.beginPath();g.arc(x,y,r*.26,0,TAU);g.fillStyle='rgba(70,56,28,.6)';g.fill()}else{const c=r*.7;g.beginPath();g.moveTo(x-c,y-c);g.lineTo(x+c,y+c);g.moveTo(x+c,y-c);g.lineTo(x-c,y+c);g.stroke()}}g.globalAlpha=1;
    /* carriers drift along the current lines and are pushed to one side. electrons run against the current */
    const F=S.field(0,2),NQ=6;g.save();poly(g,S.edge,cx,cy,s);g.closePath();g.clip();g.strokeStyle=CUR;g.globalAlpha=.26;g.lineWidth=1.1;for(const L of F.L){poly(g,L,cx,cy,s);g.stroke()}
    const push=[-.707*b,.707*b];F.L.forEach((L,v)=>{for(let n=0;n<NQ;n++){let u=((n/NQ+v*.139+t*.055)%1);const a=Math.min(1,Math.sin(PI*u)*3.2),m=Math.sin(PI*u)*.09;const x=along(L,ty<0?1-u:u),px=cx+(x[0]+push[0]*m)*s,py=cy+(x[1]+push[1]*m)*s;g.globalAlpha=a;chg(g,px,py,ty<0?-1:1,clamp(s*.03,4,5.6))}});g.restore();
    /* the charge that has gathered at contacts 2 and 4 */
    const at4=type*(b>0?1:-1);for(const[c,sg]of[[3,at4],[1,-at4]]){for(let n=0;n<7;n++){const an=(c===3?-90:90)+n*15,a2=an*D2R,r=s*(.17+(n%2)*.075),x=P[c][0]+Math.cos(a2)*r,y=P[c][1]+Math.sin(a2)*r;g.globalAlpha=.92*k;chg(g,x,y,sg,clamp(s*.034,4.6,6.4))}}g.globalAlpha=1;
    /* wires: current through 1 and 3, voltage across 2 and 4 */
    const o=s*1.14,lx=cx-o,rx=cx+o,y1=cy+s*1.0,y2=cy+s*1.17,run=(pts,col,halo)=>{const d=()=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()};if(halo){g.strokeStyle='#fffdf9';g.lineWidth=8;d()}g.strokeStyle=col;g.lineWidth=1.6;d()};
    run([P[0],[lx,P[0][1]],[lx,y1],[P[2][0],y1],P[2]],CUR);run([[P[3][0],y1-9],[P[3][0],y1+9]],VOL,1);run([P[3],[P[3][0],y2],[rx,y2],[rx,P[1][1]],P[1]],VOL);meter(g,lx,cy,'I',CUR,17);meter(g,rx,cy,'V',VOL,17);
    P.forEach((p,i)=>contact(g,p[0],p[1],i+1,true,i%2?VOL:CUR))});
  function chg(g,x,y,s,r){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=s<0?'#3a342b':'#b8862f';g.fill();g.strokeStyle='#fff';g.lineWidth=1.2;g.beginPath();g.moveTo(x-r*.5,y);g.lineTo(x+r*.5,y);if(s>0){g.moveTo(x,y-r*.5);g.lineTo(x,y+r*.5)}g.stroke()}
  new IntersectionObserver(e=>{seen=e[0].isIntersecting},{rootMargin:'80px'}).observe(el)})();

/* ---------- 5: the relays, exactly as the firmware sets them and as the patent's circuit joins them ---------- */
(()=>{const el=$('#relays');if(!el)return;const NS='http://www.w3.org/2000/svg';
  const SEQ={R:['01010','00010','00100','01100','11110','10110','10000','11000'],H:['01001','00001','11111','10111','00001','01001','10111','11111']};
  /* Fig. 5. Each relay carries two arms, a (upper) and b (lower). Switched on, each arm meets its own outer contact; switched off, it meets the other arm's */
  const route=st=>{const k=st.split('').map(Number),pick=(on,a,b)=>on?[a,b]:[b,a];
    const[c3,c4]=pick(k[1],'I+','I-'),[c8,c7]=pick(k[3],'V-','V+');            /* relays 2 and 4 face the source and the reader */
    const[no2,no1]=pick(k[0],c3,c8),[no5,no6]=pick(k[2],c4,c7),[p3,p2]=pick(k[4],no1,no5);
    return{c3,c4,c7,c8,no1,no2,no5,no6,P1:no6,P2:p2,P3:p3,P4:no2}};
  const at=(q,s)=>[1,2,3,4].find(i=>q['P'+i]===s),code=q=>['I+','I-','V+','V-'].map(s=>at(q,s)).join('');
  el._route=st=>code(route(st));

  /* the board: one photograph-like render with every relay at rest, and one strip for each relay switched on */
  const cv=$('.rx-b canvas',el),g=cv.getContext('2d'),W=small?1100:1600,base=new Image(),st5=[0,1,2,3,4].map(()=>new Image()),lit=[0,0,0,0,0];let box=null,ready=0;
  const src=n=>`images/vdp/${small?'s':'l'}/board/${n}.webp?v=a3`;let want=null,shown='';const tops=[];
  const load=()=>{if(box)return;box=[];Promise.resolve({"ar": 0.5625, "strips": [[0.16, 0.21333, 0.12, 0.48], [0.28, 0.17778, 0.13, 0.48], [0.4, 0.14222, 0.13, 0.48], [0.52, 0.10667, 0.13, 0.46222], [0.64, 0.05333, 0.13, 0.48]], "tops": [[0.1934, 0.2172], [0.3166, 0.1812], [0.4376, 0.1458], [0.5566, 0.1111], [0.6736, 0.0769]]}).then(j=>{box=j.strips;j.tops.forEach((q,i)=>{const e=D.createElement('span');e.className='rx-l';e.textContent=i+1;e.style.left=q[0]*100+'%';e.style.top=q[1]*100+'%';cv.parentNode.appendChild(e);tops.push(e)});cv.width=W;cv.height=Math.round(W*j.ar);cv.parentNode.style.aspectRatio=1/j.ar;const all=[base,...st5];base.src=src('off');st5.forEach((m,i)=>m.src=src('on'+(i+1)));return Promise.all(all.map(m=>m.decode()))}).then(()=>{ready=1;shown=''}).catch(()=>{box=null})};
  const board=dt=>{if(!ready||!want)return;let k='';for(let i=0;i<5;i++){lit[i]=RM?want[i]:lerp(lit[i],want[i],1-Math.pow(1e-7,dt));if(Math.abs(lit[i]-want[i])<.01)lit[i]=want[i];k+=lit[i].toFixed(2);tops[i].classList.toggle('on',!!want[i])}if(k===shown)return;shown=k;g.clearRect(0,0,cv.width,cv.height);g.globalAlpha=1;g.drawImage(base,0,0,cv.width,cv.height);for(let i=0;i<5;i++)if(lit[i]>0){const b=box[i];g.globalAlpha=lit[i];g.drawImage(st5[i],b[0]*cv.width,b[1]*cv.height,b[2]*cv.width,b[3]*cv.height)}g.globalAlpha=1};

  /* the circuit */
  const sv=$('.rx-w svg',el),BX={2:[196,14],4:[196,182],1:[446,14],3:[446,182],5:[690,98]},BW=112,BH=126,Y=[30,52,82,104];let h='';
  const px=(r,side)=>BX[r][0]+(side?BW:0),left=r=>r===2||r===4;            /* contacts on the left for relays 2 and 4 */
  const pole=(r,ab)=>{const x=BX[r][0]+(left(r)?BW-22:22),y=BX[r][1]+(ab?93:41);return[x,y]},con=(r,i)=>[BX[r][0]+(left(r)?26:BW-26),BX[r][1]+Y[i]];
  const w=(id,d)=>`<path class="w" data-w="${id}" d="${d}"/>`,S=(a,b,m)=>{const x=m==null?(a[0]+b[0])/2:m;return`M${a}C${x} ${a[1]} ${x} ${b[1]} ${b}`};
  const edge=(r,i)=>{const c=con(r,i);return[px(r,!left(r))+(left(r)?0:0),c[1]]},pe=(r,ab)=>{const p=pole(r,ab);return[px(r,left(r)),p[1]]};
  /* leads between the boxes */
  const TG=[['I+',18,44,'i'],['I−',18,118,'i'],['V−',18,212,'v'],['V+',18,286,'v']];
  for(const r of[2,4,1,3,5])h+=`<g class="rl" data-r="${r}"><rect class="bx" x="${BX[r][0]}" y="${BX[r][1]}" width="${BW}" height="${BH}" rx="12"/></g>`;
  h+=w('I+',`M66 ${BX[2][1]+Y[0]}H${con(2,0)[0]}`)+w('I-',`M66 ${BX[2][1]+Y[3]}H${con(2,3)[0]}`)+w('V-',`M66 ${BX[4][1]+Y[0]}H${con(4,0)[0]}`)+w('V+',`M66 ${BX[4][1]+Y[3]}H${con(4,3)[0]}`);
  const lead=(id,r,a,s,b)=>w(id,`M${pole(r,a)}H${pe(r,a)[0]}`+S(pe(r,a),pe(s,b)).slice(('M'+pe(r,a)).length)+`H${pole(s,b)[0]}`);
  h+=lead('c3',2,0,1,0)+lead('c4',2,1,3,0)+lead('c8',4,0,1,1)+lead('c7',4,1,3,1);
  const out=(id,r,i,s,b)=>w(id,`M${con(r,i)}H${px(r,1)}`+S([px(r,1),con(r,i)[1]],pe(s,b)).slice(('M'+[px(r,1),con(r,i)[1]]).length)+`H${pole(s,b)[0]}`);
  h+=out('no1',1,3,5,0)+out('no5',3,0,5,1);
  const PY={4:con(1,0)[1],3:con(5,0)[1],2:con(5,3)[1],1:con(3,3)[1]};
  h+=w('no2',`M${con(1,0)}H928`)+w('no6',`M${con(3,3)}H928`)+w('P3',`M${con(5,0)}H928`)+w('P2',`M${con(5,3)}H928`);
  for(const r of[2,4,1,3,5]){const[x,y]=BX[r],o=left(r)?-1:1,c=i=>con(r,i),k=c(0)[0]+o*12;h+=`<g class="rl" data-r="${r}">`;
    /* the cross links: each inner contact is joined to the far outer one */
    h+=`<path class="w x" data-x="${r}b" d="M${c(1)}H${k}V${c(3)[1]}H${c(3)[0]}"/><path class="w x" data-x="${r}a" d="M${c(2)}H${k-o*5}V${c(0)[1]}H${c(0)[0]}"/>`;
    for(const ab of[0,1]){const p=pole(r,ab);h+=`<line class="w arm" data-arm="${r}${ab}" x1="${p[0]}" y1="${p[1]}" x2="${c(0)[0]-o*3}" y2="${p[1]}"/>`}
    h+=[0,1,2,3].map(i=>`<circle class="t" cx="${c(i)[0]}" cy="${c(i)[1]}" r="3.6"/>`).join('')+[0,1].map(ab=>`<circle class="c" cx="${pole(r,ab)[0]}" cy="${pole(r,ab)[1]}" r="4"/>`).join('')+`<text class="rn" x="${x+BW/2-(o>0?6:-6)}" y="${y+72}">${r}</text><circle class="lm" cx="${x+BW/2-(o>0?6:-6)+(o>0?-14:14)}" cy="${y+67}" r="4"/></g>`}
  const tag=(x,y,t,c,ww=48)=>`<g class="tg ${c}"><rect x="${x}" y="${y-14}" width="${ww}" height="28" rx="8"/><text x="${x+ww/2}" y="${y+4.6}">${t}</text></g>`;
  h+=tag(18,BX[2][1]+Y[0],'I +','i')+tag(18,BX[2][1]+Y[3],'I −','i')+tag(18,BX[4][1]+Y[0],'V −','v')+tag(18,BX[4][1]+Y[3],'V +','v');
  h+=`<text x="42" y="${BX[2][1]+Y[0]+41}">Source</text><text x="42" y="${BX[4][1]+Y[0]+41}">Reader</text><text x="954" y="${(PY[4]+PY[3])/2+5}">Contacts</text>`;
  h+=[1,2,3,4].map(i=>`<g class="tg pt" data-p="${i}"><circle cx="942" cy="${PY[i]}" r="14"/><text x="942" y="${PY[i]+4.6}">${i}</text><text class="sg" x="976" y="${PY[i]+5}"></text></g>`).join('');
  sv.innerHTML=h;
  const wires=(st,q)=>{const on=st.split('').map(Number),cl=s=>s[0]==='I'?'i':'v',set=(e,s)=>{e.classList.remove('i','v');if(s)e.classList.add(cl(s))};
    $$('[data-w]',sv).forEach(e=>{const id=e.dataset.w;set(e,/^[IV]/.test(id)?id:q[id])});
    const A={2:[q.c3,q.c4,'I+','I-'],4:[q.c8,q.c7,'V-','V+'],1:[q.c3,q.c8,q.no2,q.no1],3:[q.c4,q.c7,q.no5,q.no6],5:[q.no1,q.no5,q.P3,q.P2]};
    for(const r of[1,2,3,4,5]){const k=on[r-1],a=A[r];$$(`.rl[data-r="${r}"]`,sv).forEach(e=>e.classList.toggle('on',!!k));
      for(const ab of[0,1]){const e=$(`[data-arm="${r}${ab}"]`,sv),p=pole(r,ab),c=con(r,k?(ab?3:0):(ab?2:1));set(e,a[ab]);const an=Math.atan2(c[1]-p[1],Math.abs(c[0]-p[0]))*180/PI*(left(r)?-1:1);e.style.transformOrigin=`${p[0]}px ${p[1]}px`;e.style.transform=`rotate(${an}deg)`}
      set($(`[data-x="${r}b"]`,sv),k?null:a[3]);set($(`[data-x="${r}a"]`,sv),k?null:a[2])}
    $$('.pt',sv).forEach(e=>{const s=q['P'+e.dataset.p];e.classList.remove('i','v');e.classList.add(cl(s));$('.sg',e).textContent=s.replace('-','\u2009−').replace('+','\u2009+')})};

  /* the sample beside it */
  const sm=$('.rx-s svg',el),PT=[[-42,-42],[42,-42],[42,42],[-42,42]];
  const pic=(q,hall,field)=>{const[a,b,m,n]=['I+','I-','V+','V-'].map(s=>at(q,s)-1),diag=Math.abs(a-b)===2;let o='<rect x="-42" y="-42" width="84" height="84" rx="1.5" fill="#fffdf8" stroke="rgba(70,56,28,.4)"/>';
    if(hall)for(const x of[-21,0,21])for(const y of[-21,0,21])o+=`<g stroke="rgba(70,56,28,.34)" fill="none"><circle cx="${x}" cy="${y}" r="4.4"/>${field>0?`<circle cx="${x}" cy="${y}" r=".8" fill="rgba(70,56,28,.6)"/>`:`<path d="M${x-2.6} ${y-2.6}l5.2 5.2M${x+2.6} ${y-2.6}l-5.2 5.2"/>`}</g>`;
    const A=PT[a],B=PT[b],mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;const bow=diag?[-.46,0,.46]:[1,.62,.2];
    for(const k of bow){const c=diag?[-(B[1]-A[1])*k,(B[0]-A[0])*k]:[mx*k,my*k],t=.54,x=(1-t)*(1-t)*A[0]+2*(1-t)*t*c[0]+t*t*B[0],y=(1-t)*(1-t)*A[1]+2*(1-t)*t*c[1]+t*t*B[1],an=Math.atan2(2*(1-t)*(c[1]-A[1])+2*t*(B[1]-c[1]),2*(1-t)*(c[0]-A[0])+2*t*(B[0]-c[0]))*180/PI;
      o+=`<path d="M${A}Q${c} ${B}" fill="none" stroke="#a87a2b" stroke-width="1.4"/><path d="M4.4 0L-3 -3.2V3.2Z" fill="#a87a2b" transform="translate(${x} ${y}) rotate(${an})"/>`}
    /* the leads: the same instruments, joined to other contacts */
    const arc=(i,j,col,l)=>{const p=PT[i],r=PT[j];if(diag){const s=l==='I'?[-88,0]:[88,0],yy=l==='I'?78:92;const u=[p,r].sort((f,k)=>Math.abs(f[0]-s[0])-Math.abs(k[0]-s[0]));return`<path d="M${u[0]}H${s[0]}V0M${u[1]}V${Math.sign(u[1][1])*yy}H${s[0]}V0" fill="none" stroke="${col}" stroke-width="1.5"/>`+mt(s,col,l)}
      const x=(p[0]+r[0])/2,y=(p[1]+r[1])/2,d=Math.hypot(x,y),ux=x/d,uy=y/d,s=[ux*88,uy*88];return[p,r].map(f=>`<path d="M${f}Q${f[0]+ux*46} ${f[1]+uy*46} ${s}" fill="none" stroke="${col}" stroke-width="1.5"/>`).join('')+mt(s,col,l)},
     mt=(s,col,l)=>`<circle cx="${s[0]}" cy="${s[1]}" r="14" fill="#fff" stroke="${col}" stroke-width="1.5"/><text x="${s[0]}" y="${s[1]+6}" text-anchor="middle" fill="${col}" font-family="Cormorant Garamond,serif" font-style="italic" font-size="19">${l}</text>`;
    o+=arc(m,n,'#3a342b','V')+arc(a,b,'#a87a2b','I');
    PT.forEach((p,i)=>{const c=i===a||i===b?'#a87a2b':'#3a342b';o+=`<circle cx="${p[0]}" cy="${p[1]}" r="10" fill="${c}"/><text x="${p[0]}" y="${p[1]+4}" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="500" font-family="Inter,sans-serif">${i+1}</text>`});sm.innerHTML=o};

  /* the player */
  const ol=$('.rx-n',el),pl=$('.rx-pl',el),tb=$$('.rx-t button',el),cy=$('.rx-i',el),rm=$('.rx-m',el),say=$('.rx-y',el);let mode='R',n=0,run=!RM,seen=false,c=0;const HOLD=2.6;
  const words=a=>a.length?(a.length>1?`Relays ${a.slice(0,-1).join(', ')} and ${a[a.length-1]} on`:`Relay ${a[0]} on`):'All relays at rest';
  const set=k=>{n=(k+8)%8;c=0;const st=SEQ[mode][n],q=route(st),hall=mode==='H',f=hall&&n>3?-1:1;want=st.split('').map(Number);[...ol.children].forEach((x,i)=>{const b=x.firstChild;b.setAttribute('aria-current',i===n);b.style.setProperty('--k',0)});
    cy.textContent=`Reading ${n+1} of 8`;rm.textContent=words(want.map((v,i)=>v?i+1:0).filter(Boolean));wires(st,q);pic(q,hall,f);
    const cd=SEQ[mode].map(s=>code(route(s))),me=cd[n];let rel='';if(!hall){const i=cd.findIndex((x,i)=>i<n&&x[0]===me[1]&&x[1]===me[0]);if(i>=0)rel=`The same pair as reading ${i+1}, with the current reversed.`}else rel=f>0?'The field points one way.':'The magnets have moved: the field is reversed.';
    say.innerHTML=`<p>Current from <b class="g">${me[0]}</b> to <b class="g">${me[1]}</b></p><p>Voltage between <b>${me[2]}</b> and <b>${me[3]}</b></p>${rel?`<p>${rel}</p>`:''}`};
  ol.innerHTML=[1,2,3,4,5,6,7,8].map(i=>`<li><button type="button" aria-label="Reading ${i}">${i}</button></li>`).join('');
  const state=()=>{pl.classList.toggle('off',!run);pl.setAttribute('aria-label',run?'Pause the sequence':'Play the sequence')};
  $$('button',ol).forEach((b,i)=>{b.addEventListener('click',()=>{run=false;state();set(i)});b.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){run=false;state();set(n+d);ol.children[n].firstChild.focus();e.preventDefault()}})});
  pl.addEventListener('click',()=>{run=!run;state()});tb.forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.m;tb.forEach(x=>x.setAttribute('aria-pressed',x===b));set(0)}));set(0);state();
  new IntersectionObserver(e=>{seen=e[0].isIntersecting},{threshold:.12}).observe($('.rx-g',el));new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){o.disconnect();load()}},{rootMargin:'2200px'}).observe(el);
  LIVE.push((t,dt)=>{board(dt);if(!seen||!run||D.hidden)return;c+=dt;ol.children[n].firstChild.style.setProperty('--k',clamp(c/HOLD));if(c>=HOLD)set(n+1)})})();

/* ---------- why one number is not enough: two films, one resistivity ---------- */
(()=>{const el=$('.pr-c');if(!el)return;const pad=new Pad($('canvas',el)),bt=$$('.pr-t button',el),sl=$$('input',el),out=$('.pr-o b',el),Q=1.602e-19,PRE=[[18,1.7],[16,3.7]],N=96,E=[];let n=18,m=1.7,gn=18,gm=1.7,seen=false,auto=!RM,w8=0,seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<N;i++)E.push({x:rnd(),y:rnd(),vx:0,vy:0,k:rnd()});
  const mark=()=>bt.forEach((b,i)=>b.setAttribute('aria-pressed',Math.abs(gn-PRE[i][0])<.02&&Math.abs(gm-PRE[i][1])<.02)),pre=i=>{[gn,gm]=PRE[i];mark()};
  bt.forEach((b,i)=>b.addEventListener('click',()=>{auto=false;pre(i)}));sl.forEach((s,i)=>s.addEventListener('input',()=>{auto=false;if(i)gm=m=+s.value;else gn=n=+s.value;mark()}));
  const show=v=>v>=100?v.toFixed(0):v>=10?v.toFixed(1):v>=1?v.toFixed(2):v.toFixed(3);
  const step=(t,dt)=>{if(!seen)return;if(auto){w8+=dt;if(w8>5.2){w8=0;pre(gn>17?1:0)}}
    const f=RM?1:1-Math.pow(.02,dt);n=Math.abs(gn-n)<.004?gn:lerp(n,gn,f);m=Math.abs(gm-m)<.004?gm:lerp(m,gm,f);if(D.activeElement!==sl[0])sl[0].value=n;if(D.activeElement!==sl[1])sl[1].value=m;
    const rho=1/(Q*Math.pow(10,n)*Math.pow(10,m));out.innerHTML=show(rho)+' Ω·cm';
    const g=pad.begin(),W=pad.w,H=pad.h,x0=W*.11,x1=W*.89,y0=H*.17,y1=H*.83,h=y1-y0,w=x1-x0;
    g.save();g.shadowColor='rgba(110,84,36,.24)';g.shadowBlur=30;g.shadowOffsetY=14;const q=g.createLinearGradient(x0,y0,x1,y1);q.addColorStop(0,FILM[0]);q.addColorStop(1,FILM[1]);g.fillStyle=q;g.fillRect(x0,y0,w,h);g.restore();
    /* the atoms, which knock the electrons off course */
    const cl=Math.max(8,Math.round(w/38)),rw=Math.max(4,Math.round(h/34));g.fillStyle='rgba(140,112,58,.2)';for(let i=0;i<cl;i++)for(let j=0;j<rw;j++){g.beginPath();g.arc(x0+(i+.5)*w/cl,y0+(j+.5)*h/rw,2.6,0,TAU);g.fill()}
    /* a freer electron goes further between two collisions, and so gains more speed along the field */
    const fr=(m-1.7)/2,free=lerp(.07,.62,fr),drift=lerp(.035,.34,fr),shown=lerp(9,N,Math.pow((n-16)/2,1.15));
    g.save();g.beginPath();g.rect(x0,y0,w,h);g.clip();E.forEach((e,i)=>{if(!RM){e.k-=dt/free;if(e.k<=0){e.k=.5+rnd();const a=rnd()*TAU,s=lerp(.10,.05,fr);e.vx=Math.cos(a)*s;e.vy=Math.sin(a)*s*w/h}e.x+=(e.vx+drift)*dt;e.y+=e.vy*dt;if(e.x>1.02)e.x-=1.04;if(e.x<-.02)e.x+=1.04;if(e.y<.05){e.y=.05;e.vy=Math.abs(e.vy)}if(e.y>.95){e.y=.95;e.vy=-Math.abs(e.vy)}}
      const al=clamp(shown-i);if(al<=0)return;const x=x0+e.x*w,y=y0+e.y*h,rd=clamp(W/105,3.6,5);if(fr>.02){const tl=drift*w*.11;const z=g.createLinearGradient(x-tl,0,x,0);z.addColorStop(0,'rgba(58,52,43,0)');z.addColorStop(1,`rgba(58,52,43,${.34*fr*al})`);g.strokeStyle=z;g.lineWidth=rd*1.1;g.beginPath();g.moveTo(x-tl,y-e.vy*.1*h);g.lineTo(x,y);g.stroke()}
      g.globalAlpha=al;g.beginPath();g.arc(x,y,rd,0,TAU);g.fillStyle=VOL;g.fill();g.strokeStyle='#fff';g.lineWidth=1.1;g.beginPath();g.moveTo(x-rd*.5,y);g.lineTo(x+rd*.5,y);g.stroke();g.globalAlpha=1});g.restore();
    g.strokeStyle='rgba(70,56,28,.45)';g.lineWidth=1.2;g.strokeRect(x0,y0,w,h);
    for(const[x,ch]of[[x0-W*.055,'−'],[x1+W*.055,'+']]){g.fillStyle='#c9a45c';g.fillRect(ch==='−'?x0-7:x1,y0,7,h);g.fillStyle=CUR;g.font='500 20px Inter,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,x,y0+h/2)}};
  mark();new IntersectionObserver(e=>{seen=e[0].isIntersecting},{rootMargin:'80px'}).observe(el);LIVE.push(step)})();

/* ---------- text and pictures arrive as they are reached ---------- */
{const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('vis');io.unobserve(e.target)}}),{rootMargin:'0px 0px -9% 0px'});$$('.rv').forEach(e=>io.observe(e))}
{const n=$('.cv b');if(n&&!RM)new IntersectionObserver((e,o)=>{if(!e[0].isIntersecting)return;o.disconnect();const t0=performance.now(),st=t=>{const k=clamp((t-t0)/1500);n.firstChild.data=(.19*(1-Math.pow(1-k,3))).toFixed(2);if(k<1)requestAnimationFrame(st)};requestAnimationFrame(st)},{threshold:.6}).observe(n)}

/* ---------- one clock for everything ---------- */
let last=performance.now();const near=(el,m=200)=>{const r=el.getBoundingClientRect();return r.bottom>-m&&r.top<innerHeight+m};
function frame(t){const dt=clamp((t-last)/1000,.001,.05);last=t;for(const f of films){if(near(f.el))f.r.all(0),f.tick(t,dt);else if(near(f.el,innerHeight*3))f.r.all(0)}
  for(const f of LIVE)f(RM?0:t/1000,dt);requestAnimationFrame(frame)}
/* ---------- start ---------- */
/* one gold line, one steady run: it only eases off near the end if something is still loading, and never stops or jumps */
const run=(b,done)=>new Promise(res=>{const a=b.getAnimations&&b.getAnimations()[0];if(!a){b.style.transform='none';done.then(res);return}
  const T=a.effect.getComputedTiming().endTime;let ok=false,rate=1;done.then(()=>{ok=true});
  const f=()=>{const p=(a.currentTime||0)/T;if(p>=1||a.playState==='finished')return res();const r=ok||p<.7?1:Math.max(.03,(.97-p)/.27);
    if(Math.abs(r-rate)>.01){rate+=(r-rate)*.3;a.updatePlaybackRate(rate)}setTimeout(f,50)};f()});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const load=import('./vdp-view.js?v=7').then(m=>m.default(stv,{RM,small,place,progress:()=>{}})).then(v=>{view=v;if(!R.classList.contains('g-on'))v.enter(1)}).catch(()=>{$('.vt-b').hidden=true;stv.classList.add('still');setPoster()});
run($('.gate .seal b'),Promise.race([Promise.all([load,D.fonts.ready]),wait(7000).then(()=>Promise.race([poster.decode().catch(()=>{}),wait(4000)]))])).then(()=>{requestAnimationFrame(frame);setTimeout(()=>{open();setTimeout(()=>{if(!save)reels.story.all(0)},small?2600:1200)},RM?0:160)});
addEventListener('resize',setPoster);
$$('.back').forEach(b=>b.addEventListener('click',e=>{let same=false;try{const u=new URL(D.referrer);same=u.origin===location.origin&&/notes/.test(u.pathname)}catch(x){}if(same&&history.length>1){e.preventDefault();history.back()}}));
addEventListener('pageshow',e=>{if(e.persisted){const g=$('.gate');g&&g.remove();R.classList.remove('g-on')}});
