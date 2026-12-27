/* The instrument as a model that turns sideways, all the way round, always seen from the same height. Shape, colours and light come from the same model as the pictures:
   the studio light on every surface is computed once, stored, and only the reflections are worked out live. */
import * as T from '../vendor/three/three.module.min.js';
const B=new URL('../models/',import.meta.url),V='?v=6',PACK=!/(^|\.)srisankaran\.com$|github\.io$|^localhost$/.test(location.hostname);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),D2R=Math.PI/180,wrap=a=>((a%360)+540)%360-180;
const VIEW={front:0,left:90,back:180,right:-90},HOME=26,EL=15;
export default async function(box,{RM,small,place,progress}){
  const cv=box.querySelector('canvas'),bt=[...document.querySelectorAll('.v3-b button')];
  const R=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'high-performance'});R.setClearColor(0,0);R.toneMapping=T.NoToneMapping;R.sortObjects=true;
  const tl=new T.TextureLoader(),tx=(n,s)=>tl.loadAsync(new URL(n+V,B).href).then(t=>{t.colorSpace=s;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());return t});
  let got=0;const part=(p,w)=>p.then(v=>{got+=w;progress&&progress(got);return v}),mesh=PACK?import('./vdp-mesh.js').then(m=>new Response(Uint8Array.from(atob(m.default),c=>c.charCodeAt(0)))):fetch(new URL('vdp.mesh'+V,B));
  const[raw,light,ui,stop,shadow]=await Promise.all([part(mesh.then(r=>{if(!r.ok)throw 0;return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}),.55),part(tx('vdp-light.webp',T.NoColorSpace),.3),part(tx('vdp-screen.webp',T.SRGBColorSpace),.05),part(tx('vdp-stop.webp',T.SRGBColorSpace),.05),part(tx('vdp-shadow.webp',T.SRGBColorSpace),.05)]);
  light.channel=1;
  const hl=new Uint32Array(raw,0,1)[0],H=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,hl))),o=4+hl,ST=20,vb=new T.InterleavedBuffer(new Int16Array(raw,o,H.nv*ST/2),ST/2);
  const g=new T.BufferGeometry(),vu=new T.InterleavedBuffer(new Uint16Array(raw,o,H.nv*ST/2),ST/2),vn=new T.InterleavedBuffer(new Int8Array(raw,o,H.nv*ST),ST);
  g.setAttribute('position',new T.InterleavedBufferAttribute(vb,3,0,true));g.setAttribute('normal',new T.InterleavedBufferAttribute(vn,3,8,true));g.setAttribute('uv',new T.InterleavedBufferAttribute(vu,2,6,true));g.setAttribute('uv1',new T.InterleavedBufferAttribute(vu,2,8,true));
  g.setIndex(new T.BufferAttribute(new Uint32Array(raw,o+H.nv*ST,H.ni),1));g.boundingSphere=new T.Sphere(new T.Vector3(),1.2);
  const S=new T.Scene();
  /* the studio, for reflections only: the same four soft lights and white table */
  {const E=new T.Scene(),bx=(p,t,w,h,v,c=0xffffff)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(v),side:T.DoubleSide}));m.position.set(...p);m.lookAt(...t);E.add(m)};
   E.background=new T.Color(.42,.43,.44);bx([0,0,-26],[0,0,0],900,900,.9);bx([-48,-42,82],[0,0,8],52,52,9,0xfffdf9);bx([72,-60,50],[0,0,10],60,60,2.1,0xf3f7ff);bx([8,62,78],[0,0,15],70,30,6);bx([-100,-8,34],[-20,0,10],40,40,2.8);
   const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(E,.012,.1,2000).texture;pm.dispose()}
  /* one set of rules for all materials: stored light for the matt part, live reflections for the sheen, and the picture's own warm finish */
  const fin=`gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(1.));{vec3 c=clamp(gl_FragColor.rgb,0.,1.);float L=dot(c,vec3(.3,.59,.11)),mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),t=clamp((L-.30)/.30,0.,1.);float w=t*t*(3.-2.*t)*clamp(1.-((mx-mn)/(mx+1e-4)-.10)/.16,0.,1.);gl_FragColor.rgb=mix(c,pow(c,vec3(.86))*vec3(1.026,1.006,.965),w);}`;
  const lit=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_maps>',`vec3 lm=texture2D(lightMap,vLightMapUv).rgb;lm=lm*lm*2.;irradiance+=lm*3.14159265;float so=${m.metalness>.5?'.95':'clamp(dot(lm,vec3(.6)),0.,1.)'};radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*so;`).replace('#include <opaque_fragment>','outgoingLight*=.812;\n#include <opaque_fragment>').replace('#include <colorspace_fragment>','#include <colorspace_fragment>\n'+fin)};m.customProgramCacheKey=()=>'v'+(m.metalness>.5);return m};
  const mats=[];H.groups.forEach((q,i)=>{const met=q.m>.5,m=q.n==='es'?new T.MeshBasicMaterial({map:stop,color:new T.Color(.80,.78,.75),side:T.DoubleSide}):q.n==='vg'?new T.MeshBasicMaterial({color:new T.Color(.86,.9,.94)}):lit(new T.MeshStandardMaterial({color:new T.Color().setRGB(...q.col),roughness:q.r??.5,metalness:met?1:0,lightMap:light,side:T.DoubleSide}));
    if(q.e&&Math.max(...q.e)>0&&q.n!=='ui'){m.emissive&&(m.emissive.setRGB(...q.e),m.emissiveIntensity=1)}
    if(q.n==='ui'){m.emissive.set(0xffffff);m.emissiveMap=ui;m.emissiveIntensity=1.12}
    if(q.n==='es'){m.transparent=true;m.polygonOffset=true;m.polygonOffsetFactor=-2}
    mats.push(m);g.addGroup(q.s,q.c,i)});
  const M=new T.Mesh(g,mats);M.scale.setScalar(H.scale);M.position.set(...H.centre);S.add(M);
  /* the red acrylic window: it colours what is behind it, and reflects like glass */
  if(H.pane){const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(H.pane.p,3));pg.setAttribute('normal',new T.Float32BufferAttribute([0,1,2,3].flatMap(()=>H.pane.n),3));pg.setIndex([0,1,2,0,2,3]);
    const a=new T.Mesh(pg,new T.MeshBasicMaterial({color:new T.Color().setRGB(.93,.05,.06,T.SRGBColorSpace),blending:T.MultiplyBlending,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}));a.renderOrder=2;S.add(a);
    const b=new T.MeshStandardMaterial({color:0,roughness:.04,metalness:0,transparent:true,blending:T.AdditiveBlending,depthWrite:false});b.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_maps>','radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*.3;')};const c=new T.Mesh(pg,b);c.renderOrder=3;S.add(c)}
  const sm=new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,color:0x9a8f82}),fg=new T.PlaneGeometry(140,120);const F=new T.Mesh(fg,sm);F.position.z=-.93;F.renderOrder=-1;S.add(F);

  const C=new T.PerspectiveCamera(20,1,60,600),DIST=238,TZ=10.2,e0=EL*D2R,ce=Math.cos(e0),se=Math.sin(e0);let az=HOME,goal=null,va=0,dirty=1,seen=true,W_=1,H_=1,Q=null,live=false,ent=0;
  /* what the instrument covers from every side, in centimetres at the distance of its centre: it keeps one size through the whole turn, and its middle stays in the middle */
  const NA=72,mid=new Float32Array(NA+1);let mw=0,y0=1e9,y1=-1e9;{const P=new Int16Array(raw,o,H.nv*ST/2),K=H.scale/32767,c=H.centre;const V3=[];for(let i=0;i<H.nv;i+=7){const b=i*ST/2;V3.push(P[b]*K+c[0],P[b+1]*K+c[1],P[b+2]*K+c[2]-TZ)}
    for(let a=0;a<NA;a++){const t=a/NA*2*Math.PI,ca=Math.cos(t),sa=Math.sin(t);let l=1e9,r=-1e9;for(let i=0;i<V3.length;i+=3){const x=V3[i],y=V3[i+1],z=V3[i+2],f=-(x*sa+y*ca),d=DIST/(DIST-(f*ce+z*se)),u=(x*ca-y*sa)*d,v=(z*ce-f*se)*d;if(u<l)l=u;if(u>r)r=u;if(v<y0)y0=v;if(v>y1)y1=v}mid[a]=(l+r)/2;mw=Math.max(mw,r-l)}
    const s=mid.slice();for(let a=0;a<NA;a++)mid[a]=(s[(a+NA-1)%NA]+2*s[a]+s[(a+1)%NA])/4;mid[NA]=mid[0]}
  const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;W_=w;H_=h;const z=parseFloat(getComputedStyle(document.documentElement).zoom)||1;R.setPixelRatio(Math.min((devicePixelRatio||1)*z,2,2600/w));R.setSize(w,h,false);Q=place();dirty=1;if(live)draw()};
  const draw=()=>{const a=az*D2R,s=Math.min(Q.w/mw,Q.h/(y1-y0)),t=(((az%360)+360)%360)/360*NA,i=Math.floor(t),m=mid[i]+(mid[i+1]-mid[i])*(t-i);C.fov=2*Math.atan(H_/(2*DIST*s))/D2R;C.aspect=W_/H_;C.setViewOffset(W_,H_,W_/2-Q.cx+m*s,H_/2-Q.cy-(y0+y1)/2*s,W_,H_);
    C.position.set(-Math.sin(a)*ce*DIST,-Math.cos(a)*ce*DIST,TZ+se*DIST);C.up.set(0,0,1);C.lookAt(0,0,TZ);C.updateProjectionMatrix();sm.opacity=.62;api_s=s;R.render(S,C)};let api_s=0;
  size();new ResizeObserver(size).observe(cv);document.fonts&&document.fonts.ready.then(size);
  const mark=n=>bt.forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===n)),near=()=>{const c=Object.entries(VIEW).find(([n,a])=>Math.abs(wrap(a-az))<11);return c?c[0]:null};
  /* one finger or the mouse, sideways. Moving up or down does nothing here, so a phone keeps scrolling the page */
  let id=null,px=0,tl_=0;
  cv.addEventListener('pointerdown',e=>{if(e.button||id!==null)return;id=e.pointerId;px=e.clientX;cv.setPointerCapture(id);goal=null;va=0;ent=0;tl_=performance.now();box.classList.add('grab')});
  cv.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const dx=e.clientX-px,k=180/clamp(cv.getBoundingClientRect().width*.6,280,900),t=performance.now(),dt=Math.max(.004,(t-tl_)/1000);px=e.clientX;tl_=t;az+=dx*k;va+=(clamp(dx*k/dt,-520,520)-va)*.35;dirty=1;mark(near())});
  const up=e=>{if(e.pointerId!==id)return;id=null;box.classList.remove('grab');if(performance.now()-tl_>90||RM)va=0};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('keydown',e=>{const d={ArrowLeft:-15,ArrowRight:15}[e.key];if(!d)return;e.preventDefault();goal=(goal===null?az:goal)+d;va=0;ent=0});
  bt.forEach(b=>b.addEventListener('click',()=>{goal=az+wrap(VIEW[b.dataset.v]-az);va=0;ent=0;mark(b.dataset.v)}));mark(null);
  new IntersectionObserver(e=>{seen=e[0].isIntersecting},{rootMargin:'80px'}).observe(cv);
  let last=performance.now();const loop=t=>{const dt=clamp((t-last)/1000,.001,.05);last=t;if(seen&&live){
      if(ent){const k=clamp((t-ent)/2700,0,1);az=HOME-64*Math.pow(1-k,3.2);dirty=1;if(k>=1)ent=0}
      else if(goal!==null){const a=goal-az;az+=a*(RM?1:1-Math.pow(.0035,dt));dirty=1;if(Math.abs(a)<.05){az=goal;goal=null}}
      else if(id===null&&va){az+=va*dt;va*=Math.pow(.05,dt);if(Math.abs(va)<3)va=0;dirty=1;mark(near())}
      if(dirty){dirty=0;draw()}}requestAnimationFrame(loop)};
  /* everything is compiled and drawn once behind the loading screen, so nothing stutters or flashes when it lifts */
  draw();
const api={enter(q){live=true;last=performance.now();if(!RM&&!q){ent=last;az=HOME-64}draw();box.classList.add('on')},set(a){ent=0;live=true;az=a;goal=null;va=0;draw()},get at(){return az},get ext(){return[mw,y1-y0,api_s]},still(w,h){R.setPixelRatio(1);R.setSize(w,h,false);W_=w;H_=h;Q={cx:w/2,cy:h/2,w:w*.94,h:h*.9};az=HOME;draw();const u=cv.toDataURL('image/png');size();return u}};box._view=api;requestAnimationFrame(loop);return api}
