{
const $=i=>document.getElementById(i),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FILES=[['vendor/three.min.js',608],['vendor/OrbitControls.js',27],['refs.js',35],['content.js',75],['content_ext.js',62],['data/regions.js',160],...[['t1',3951],['labels',406],['pmaps',604],['pial',613],['infl',615],['surflab',30],['sulc',45],['faces',1018],['meshv',248],['meshf',470],['sc',146],['fc',146],['ext_regions',45],['ext_labels',200],['ext_surflab',12],['ext_pmaps',500],['ext_meshv',420],['ext_meshf',780]].map(([n,k])=>['data/'+n+'.js',k])];
const TOT=FILES.reduce((a,f)=>a+f[1],0);
const add=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('Could not load '+src));document.head.append(s)});
const unpack=async(n,T)=>{const b=atob(self.ATLAS_BIN[n]);delete self.ATLAS_BIN[n];const u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);
  return new T(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())};

const main=async()=>{
let done=0;for(const [f,k] of FILES){await add(f);done+=k;$('lp').value=done/TOT*100;$('lt').textContent=`Loading maps: ${(done/1000).toFixed(1)} of ${(TOT/1000).toFixed(1)} MB`}
const D={};for(const [n,T] of [['t1',Uint8Array],['labels',Uint16Array],['pmaps',Uint8Array],['pial',Int16Array],['infl',Int16Array],['surflab',Uint8Array],['sulc',Int8Array],['faces',Uint16Array],['meshv',Int16Array],['meshf',Uint16Array],['sc',Uint8Array],['fc',Int8Array],['ext_labels',Uint16Array],['ext_surflab',Uint16Array],['ext_pmaps',Uint8Array],['ext_meshv',Int16Array],['ext_meshf',Uint16Array]])D[n]=await unpack(n,T);

/* ---------- model ---------- */
const {regions:RG,pmeta,meshes,conn}=self.ATLAS,EXT=self.ATLAS_EXT,NJ=RG.length,HB=1024; // label = id+1 + HB on the right
{ // other atlases are appended to the Julich-Brain tables; D.labels and D.surf switch between the two versions
  const join=(a,b)=>{const o=new a.constructor(a.length+b.length);o.set(a);o.set(b,a.length);return o},P=D.pmaps.length,V=D.meshv.length/3,F=D.meshf.length/3;
  for(const k in EXT.pmeta)pmeta[k]=[EXT.pmeta[k][0]+P,...EXT.pmeta[k].slice(1)];for(const k in EXT.meshes){const [a,b,c,d]=EXT.meshes[k];meshes[k]=[a+V,b,c+F,d]}
  for(const k of ['pmaps','meshv','meshf']){D[k]=join(D[k],D['ext_'+k]);delete D['ext_'+k]}
  D.lab0=D.labels.map(v=>(v&255)+(v>>8)*HB);D.lab1=D.ext_labels;for(let i=0;i<D.lab1.length;i++)D.lab1[i]||=D.lab0[i];
  D.sur0=Uint16Array.from(D.surflab);D.sur1=D.ext_surflab;for(let i=0;i<D.sur1.length;i++)D.sur1[i]||=D.sur0[i];
  RG.push(...EXT.regions)}
const SRC=self.SOURCES,DIM=[193,229,193],ORG=[-96,-132,-78],NC=conn.length;
const shortOf=n=>{if(/GapMap/.test(n))return n;if(n==='CM (Amygdala)')return'CM (amygdala)';return n.replace(/^Area /,'').replace(/ \(.*$/,'')};
const ALIAS={'EC':'entorhinal','hOc1':'V1 BA17 striate','hOc2':'V2 BA18','hOc5':'V5 MT+','44':'BA44 Broca','45':'BA45 Broca','PF':'BA40','PGa':'BA39','PGp':'BA39','4a':'M1 BA4','4p':'M1 BA4','AV':'ANT anterior nucleus','VIM':'Vim ventralis intermedius','AcbM':'nucleus accumbens shell','AcbL':'nucleus accumbens core','Ch 4':'Meynert','6v1':'FEF frontal eye field','6v2':'FEF frontal eye field',...self.EXT_ALIAS};
const by={};RG.forEach((r,i)=>{r.s??=shortOf(r.name);r.src??='jul';if(by[r.s])console.warn('name used twice',r.s);by[r.s]=r;const h=(i*137.508)%360;if(!r.rgb)r.rgb=hsl(h,.55,.62);r.c=[1,3,5].map(k=>parseInt(r.rgb.slice(k,k+2),16));r.kids=[]});
RG.forEach(r=>{if(r.parent!=null)RG[r.parent].kids.push(r.id)});
function hsl(h,s,l){const f=n=>{const k=(n+h/30)%12,a=s*Math.min(l,1-l);return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)}
self.GROUPS.forEach(g=>g.m.forEach(m=>{if(by[m])by[m].g=g;else console.warn('unmatched member',m)}));
RG.filter(r=>!r.g).forEach(r=>console.warn('no text for',r.s));
self.SYNDROMES.forEach(s=>s.r.forEach(m=>by[m]||console.warn('unmatched syndrome area',s.n,m)));
const draw=i=>RG[i].parent??i;                    // structure that carries the drawn label
const cix={};conn.forEach(([i,h],k)=>cix[i+h]=k);
const FC=(a,b)=>{const v=D.fc[a*NC+b];return v===-128?null:v/100},SC=(a,b)=>10**(D.sc[a*NC+b]/40)-1;
const vox=(x,y,z)=>x+DIM[0]*(y+DIM[1]*z);
const probAt=p=>{const v=p.map((c,k)=>Math.floor((c-ORG[k])/2)),o=[];for(const k in pmeta){if(!S.fill&&parseInt(k)>=NJ)continue;const [f,x,y,z,a,b,c]=pmeta[k],i=v[0]-x,j=v[1]-y,l=v[2]-z;if(i<0||j<0||l<0||i>=a||j>=b||l>=c)continue;const q=D.pmaps[f+i+a*(j+b*l)];if(q)o.push([+k.slice(0,-1),k.slice(-1),q])}return o.sort((a,b)=>b[2]-a[2])};
const REC=['AMPA','kainate','NMDA','mGluR2_3','GABAA','GABAB','BZ','M1','M2','M3','alpha4beta2','alpha1','alpha2','5-HT1A','5-HT2','D1'];
const RN={mGluR2_3:'mGluR2/3',GABAA:'GABA-A',GABAB:'GABA-B',BZ:'GABA-A (BZ site)',alpha4beta2:'nicotinic α4β2',alpha1:'α1',alpha2:'α2'};
const recVal=(r,n)=>{const a=(r.rec||[]).flatMap(e=>{const k=e.r.indexOf(n);return k<0?[]:[e.m[k]]});return a.length?a.reduce((x,y)=>x+y)/a.length:null};
const recMax={};REC.forEach(n=>recMax[n]=Math.max(...RG.map(r=>recVal(r,n)||0)));
const SYS=[['Motor, basal ganglia, cerebellar','#ef6f6c',/^(Motor|Basal|Cerebellar)/],['Somatosensory','#f3b04d',/^Somato/],['Visual','#6fa8f5',/^Visual/],['Language, auditory, social','#5fd0a5',/^(Lang|Audit|Social)/],['Control, attention, default mode','#c9a2f2',/^(Cogn|Dorsal|Default)/],['Limbic, interoceptive, reward','#f58fc0',/^(Limbic|Sal|Inter|Reward|Olf)/],['Memory, arousal','#e9e27a',/^(Memory|Arousal)/],['Brainstem, hypothalamus','#ff9f7a',/^(Brainstem|Autonomic)/],['Uncharted','#6d6276',/^Unch/]];
const sysC=r=>SYS.find(s=>s[2].test(r.g.sys))[1];
const hex=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16));

/* ---------- state ---------- */
const S={sel:by['44'].id,h:'L',syn:null,xyz:[-52,12,18],shape:'pial',hemi:'B',view:'lat',mode:'atlas',conv:'rad',slay:'lab',op:100,ov:55,tab:'area',q:'',fill:true};
const save=()=>({...S});
const ramp=t=>{t=Math.max(0,Math.min(1,t));const a=[62,44,88],b=[232,68,124],c=[255,232,196],[p,q,u]=t<.55?[a,b,t/.55]:[b,c,(t-.55)/.45];return p.map((v,k)=>v+(q[k]-v)*u)};
/* one colour per label value (index+1 + 256*right); alpha is used on slices */
const LUT=new Uint8Array(HB*8),ACC=[255,96,152],GREY=[122,110,132];
const synSet=()=>{const o=new Set();if(S.syn!=null)self.SYNDROMES[S.syn].r.forEach(m=>{const r=by[m];if(!r)return;o.add(draw(r.id));r.kids.forEach(k=>o.add(draw(k)))});return o};
const colours=()=>{const ss=synSet(),sh=S.syn!=null?self.SYNDROMES[S.syn].h:null,sd=draw(S.sel),seed=cix[sd+S.h];
  RG.forEach((r,i)=>['L','R'].forEach((h,k)=>{let c=r.c,a=1;const me=i===sd&&h===S.h;
    if(S.syn!=null){const on=ss.has(i)&&(sh==='B'||sh===h);c=on?ACC:GREY;a=on?1:0}
    else if(S.mode==='atlas'){c=me?ACC:r.c.map((v,j)=>v*.62+GREY[j]*.38)}
    else if(S.mode==='sys')c=me?[255,255,255]:hex(sysC(r));
    else if(S.mode==='fc'||S.mode==='sc'){const j=cix[i+h];const v=seed==null||j==null?null:S.mode==='fc'?FC(seed,j):SC(seed,j);if(me)c=[255,255,255];else if(v==null){c=GREY;a=0}else c=ramp(S.mode==='fc'?v/.6:Math.log10(1+v)/4)}
    else{const v=recVal(r,S.mode.slice(4));if(v==null){c=[74,64,84];a=0}else c=ramp(v/recMax[S.mode.slice(4)])}
    LUT.set([...c,a*255],(i+1+HB*k)*4)}));LUT.set([...GREY,0],0)};

/* ---------- 3D ---------- */
const THREE=self.THREE,ren=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});
ren.setClearColor(0x130c1c);const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,10,2000);cam.up.set(0,0,1);
const ctl=new THREE.OrbitControls(cam,$('gl'));ctl.enablePan=false;ctl.minDistance=150;ctl.maxDistance=900;
const light=new THREE.DirectionalLight(0xffffff,.78);cam.add(light);light.position.set(-.5,.7,1);scene.add(cam,new THREE.HemisphereLight(0xffffff,0x9a86a8,.52));
const useFill=()=>{D.labels=S.fill?D.lab1:D.lab0};useFill();
const NV=40962,NF=81920;
const build=k=>{ // one hemisphere, unindexed; triangles crossing a border are cut at edge midpoints so borders look smooth
  const f=D.faces.subarray(k*NF*3,(k+1)*NF*3),g=new THREE.BufferGeometry(),L=v=>D.sur1[v+k*NV],lab=[],old=[],C=[]; // C holds corner triples: a corner is the mean of up to 3 vertices
  const tri=(l,...c)=>{lab.push(l?l+HB*k:0);const o=D.sur0[c[0][0]+k*NV];old.push(l>NJ?(RG[o-1]?.name.includes('GapMap')?o:gapNear(c)):l);old[old.length-1]&&=old.at(-1)+HB*k;c.forEach(q=>C.push(q[0],q[1]??q[0],q[2]??-1))};
  const gapNear=c=>{for(const v of c.flat()){const o=D.sur0[v+k*NV];if(o&&RG[o-1].name.includes('GapMap'))return o}return 0};
  for(let i=0;i<NF;i++){let a=f[i*3],b=f[i*3+1],c=f[i*3+2],x=L(a),y=L(b),z=L(c);
    if(x===y&&y===z){tri(x,[a],[b],[c]);continue}
    if(x!==y&&y!==z&&x!==z){const m=[a,b,c];tri(x,[a],[a,b],m);tri(x,[a],m,[a,c]);tri(y,[b],[b,c],m);tri(y,[b],m,[a,b]);tri(z,[c],[a,c],m);tri(z,[c],m,[b,c]);continue}
    if(y===z)[a,b,c,x,y,z]=[b,c,a,y,z,x];else if(x===z)[a,b,c,x,y,z]=[c,a,b,z,x,y]; // now c is the odd corner, winding kept
    tri(z,[c],[c,a],[b,c]);tri(x,[a],[b],[b,c]);tri(x,[a],[b,c],[c,a])}
  const n=lab.length,mix=(src,w,out,o)=>{for(let i=0;i<n*3;i++){const p=C[i*3],q=C[i*3+1],r=C[i*3+2];for(let j=0;j<w;j++)out[i*w+j]=o*(r<0?(src[p*w+j]+src[q*w+j])/2:(src[p*w+j]+src[q*w+j]+src[r*w+j])/3)}return out};
  const pos={},nor={};for(const s of ['pial','infl']){const src=D[s].subarray(k*NV*3,(k+1)*NV*3),q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(src,v=>v/100),3));q.setIndex(new THREE.BufferAttribute(f,1));q.computeVertexNormals();
    pos[s]=new THREE.BufferAttribute(mix(q.attributes.position.array,3,new Float32Array(n*9),1),3);nor[s]=new THREE.BufferAttribute(mix(q.attributes.normal.array,3,new Float32Array(n*9),1),3)}
  const sh=mix(D.sulc.subarray(k*NV,(k+1)*NV),1,new Float32Array(n*3),1/127);
  g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(n*12),4,true));
  g.setAttribute('pid',new THREE.BufferAttribute(new Uint8Array(n*9),3,true));
  const mat=new THREE.MeshLambertMaterial({vertexColors:true}),m=new THREE.Mesh(g,mat),d=new THREE.Mesh(g,new THREE.MeshBasicMaterial({colorWrite:false,transparent:true}));d.renderOrder=1;m.renderOrder=2;scene.add(d,m);return{g,m,d,lab,lab1:lab,lab0:old,pos,nor,sh,mat,k,n}};
const HS=[build(0),build(1)];
const relabel=()=>HS.forEach(o=>{o.lab=S.fill?o.lab1:o.lab0;const a=o.g.attributes.pid.array;for(let i=0;i<o.n;i++)for(let j=0;j<9;j+=3){const l=o.lab[i]%HB;a[i*9+j]=l&255;a[i*9+j+1]=l>>8;a[i*9+j+2]=1+o.k}o.g.attributes.pid.needsUpdate=true});relabel();
const NU=[];{for(const key in meshes){const [vo,vn,fo,fn]=meshes[key],i=+key.slice(0,-1),h=key.slice(-1),g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(D.meshv.subarray(vo*3,(vo+vn)*3),v=>v/100),3));g.setIndex(new THREE.BufferAttribute(D.meshf.slice(fo*3,(fo+fn)*3),1));g.computeVertexNormals();
  const id=new Uint8Array(vn*3);for(let v=0;v<vn;v++){id[v*3]=i+1&255;id[v*3+1]=i+1>>8;id[v*3+2]=h==='L'?1:2}g.setAttribute('pid',new THREE.BufferAttribute(id,3,true));
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial());m.userData={i,h};m.renderOrder=RG[i].cover?.5:0;scene.add(m);NU.push(m)}}
const marker=new THREE.Mesh(new THREE.SphereGeometry(1.6,16,12),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true}));marker.renderOrder=5;scene.add(marker);
const pickM=new THREE.ShaderMaterial({vertexShader:'attribute vec3 pid;varying vec3 p;void main(){p=pid;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){gl_FragColor=vec4(p,1.);}'});
const rt=new THREE.WebGLRenderTarget(1,1);
let dirty=true;const need=()=>{dirty=true};ctl.addEventListener('change',need);
const show=h=>S.hemi==='B'||S.hemi===h;
/* highlighted areas stay solid while the rest of the cortex fades */
const paint3=()=>{const op=S.op/100,hot={},ss=synSet();if(S.syn!=null){const h=self.SYNDROMES[S.syn].h;ss.forEach(i=>{if(h!=='R')hot[i+1]=1;if(h!=='L')hot[i+1+HB]=1})}else hot[draw(S.sel)+1+(S.h==='R'?HB:0)]=1;HS.forEach(o=>{const a=o.g.attributes.color.array;for(let i=0;i<o.n;i++){const l=o.lab[i]*4,r=LUT[l],g=LUT[l+1],b=LUT[l+2];for(let j=0;j<3;j++){const q=i*3+j,s=1-.3*Math.max(0,Math.min(1,o.sh[q]*(S.shape==='infl'?1.4:.9)));a[q*4]=r*s;a[q*4+1]=g*s;a[q*4+2]=b*s;a[q*4+3]=hot[o.lab[i]]?Math.max(op,.92)*255:op*255}}o.g.attributes.color.needsUpdate=true});
  NU.forEach(m=>{const q=m.userData.i+1+(m.userData.h==='R'?HB:0),l=q*4;if(RG[m.userData.i].cover){const M=m.material,fade=op<1&&!hot[q];if(M.transparent!==fade)M.needsUpdate=true;M.transparent=fade;M.depthWrite=!fade;M.opacity=fade?op*.7:1}m.material.color.setRGB(LUT[l]/255,LUT[l+1]/255,LUT[l+2]/255)});need()};
const shape3=()=>{HS.forEach((o,k)=>{o.g.setAttribute('position',o.pos[S.shape]);o.g.setAttribute('normal',o.nor[S.shape]);o.g.computeBoundingSphere();const v=show('LR'[k]),t=S.op/100;o.m.visible=v&&t>0;o.d.visible=v&&t>0&&t<1;o.mat.transparent=t<1;o.mat.depthWrite=t>=1;o.mat.needsUpdate=true});
  NU.forEach(m=>m.visible=show(m.userData.h)&&S.shape==='pial'&&(S.fill||m.userData.i<NJ));need()};
const camTo=()=>{const c=new THREE.Vector3(0,-18,8),s=(S.hemi==='B'?S.h:S.hemi)==='R'?1:-1,a=cam.aspect,f=Math.max(1,1.15/a),d={lat:[s*375,0,0],med:[-s*375,0,0],top:[0,-1,420],bot:[0,-1,-420],ant:[0,375,25]}[S.view];if(S.hemi!=='B')c.x=S.view==='lat'||S.view==='med'?s*34:s*30;ctl.target.copy(c);cam.position.set(c.x+d[0]*f,c.y+d[1]*f,c.z+d[2]*f);ctl.update();need()};
const pick=(x,y)=>{const w=$('gl').clientWidth,h=$('gl').clientHeight;cam.setViewOffset(w,h,x,y,1,1);const vis=scene.children.filter(o=>o.visible);const go=l=>{vis.forEach(o=>{if(o.isMesh)o.visible=l.includes(o)});scene.overrideMaterial=pickM;ren.setRenderTarget(rt);const cc=ren.getClearColor(new THREE.Color()).getHex();ren.setClearColor(0);ren.clear();ren.render(scene,cam);const p=new Uint8Array(4);ren.readRenderTargetPixels(rt,0,0,1,1,p);ren.setRenderTarget(null);ren.setClearColor(cc);scene.overrideMaterial=null;vis.forEach(o=>o.visible=true);return p};
  const all=NU.filter(m=>vis.includes(m)),cv=S.op<60?all.filter(m=>m.material.transparent):[],nu=all.filter(m=>!cv.includes(m)),cx=HS.map(o=>o.m).filter(m=>vis.includes(m));let p=S.op<60&&nu.length?go(nu):[0,0,0];if(!p[2])p=go(S.op<60?(S.op>0?[...cx,...cv]:cv):[...cx,...nu]);cam.clearViewOffset();return p[2]?{i:p[0]+256*p[1]-1,h:p[2]===1?'L':'R'}:null};
const ray=new THREE.Raycaster();
const hit=(x,y)=>{const c=$('gl');ray.setFromCamera({x:x/c.clientWidth*2-1,y:1-y/c.clientHeight*2},cam);const r=ray.intersectObjects(HS.map(o=>o.m).filter(m=>m.visible),false)[0];if(!r)return null;const o=HS.find(o=>o.m===r.object),P=o.pos.pial.array,f=r.faceIndex*9;return[0,1,2].map(j=>Math.round((P[f+j]+P[f+3+j]+P[f+6+j])/3))};
{let dn=null,busy=0;const c=$('gl'),xy=e=>{const b=c.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
c.addEventListener('pointerdown',e=>{dn=xy(e);$('tip').style.display='none'});
c.addEventListener('pointerup',e=>{const p=xy(e);if(!dn||Math.hypot(p[0]-dn[0],p[1]-dn[1])>5){dn=null;return}dn=null;const r=pick(...p);if(!r)return;if(r.i<0)return;const at=RG[r.i].surf?hit(...p):null;S.syn=null;select(r.i,r.h,at)});
c.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType!=='mouse'||busy)return;busy=1;requestAnimationFrame(()=>{busy=0;const p=xy(e),r=pick(...p),t=$('tip');need();if(!r||r.i<0){t.style.display='none';return}t.textContent=`${RG[r.i].s} ${r.h==='L'?'left':'right'} · ${RG[r.i].g.t}${tag(RG[r.i],' · ')}`;t.style.display='block';t.style.left=Math.min(p[0]+14,Math.max(0,c.clientWidth-t.offsetWidth-6))+'px';t.style.top=Math.max(4,p[1]-30)+'px'})});
c.addEventListener('pointerleave',()=>$('tip').style.display='none')}
const loop=()=>{if(dirty){dirty=false;marker.visible=S.shape==='pial';marker.position.set(...S.xyz);ren.render(scene,cam)}requestAnimationFrame(loop)};

const tag=(r,a='')=>r.src==='jul'?'':a+SRC[r.src].n;

/* ---------- slices ---------- */
const PL=$$('.pl canvas').map(c=>({c,ax:+c.dataset.p,off:document.createElement('canvas')}));
const UV={2:[0,1],1:[0,2],0:[1,2]};
const flip=ax=>ax!==0&&S.conv==='rad';
const slices=()=>{const v=S.xyz.map((c,k)=>Math.max(0,Math.min(DIM[k]-1,Math.round(c-ORG[k]))));let pmK=null;if(S.slay==='pm'&&S.syn==null){const r=RG[S.sel];pmK=(r.kids.length?r.kids:[r.id]).map(i=>pmeta[i+S.h]).filter(Boolean);if(!pmK.length)pmK=null}
  const sd=draw(S.sel)+1+(S.h==='R'?HB:0),ov=S.ov/100;
  PL.forEach(o=>{const [a,b]=UV[o.ax],W=DIM[a],H=DIM[b],im=new ImageData(W,H),d=im.data,p=[0,0,0];p[o.ax]=v[o.ax];const fl=flip(o.ax);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){p[a]=fl?W-1-x:x;p[b]=H-1-y;const i=vox(p[0],p[1],p[2]),t=D.t1[i];let r=t,g=t,bl=t;
      if(pmK){let q=0;for(const [f,x0,y0,z0,A,B,C] of pmK){const i0=(p[0]>>1)-x0,j0=(p[1]>>1)-y0,k0=(p[2]>>1)-z0;if(i0>=0&&j0>=0&&k0>=0&&i0<A&&j0<B&&k0<C)q=Math.max(q,D.pmaps[f+i0+A*(j0+B*k0)])}
        if(q>2){const c=ramp(q/90),w=.35+.65*ov;r+=(c[0]-r)*w;g+=(c[1]-g)*w;bl+=(c[2]-bl)*w}}
      else{const l=D.labels[i];if(l&&LUT[l*4+3]){const w=l===sd&&S.syn==null?Math.max(ov,.6*(ov>0)):ov;const s=.55+t/460;r+=(LUT[l*4]*s-r)*w;g+=(LUT[l*4+1]*s-g)*w;bl+=(LUT[l*4+2]*s-bl)*w}}
      const k=(y*W+x)*4;d[k]=r;d[k+1]=g;d[k+2]=bl;d[k+3]=255}
    o.off.width=W;o.off.height=H;o.off.getContext('2d').putImageData(im,0,0);
    const c=o.c,q=Math.min(2,devicePixelRatio||1),cw=c.clientWidth,ch=c.clientHeight;if(!cw)return;c.width=cw*q;c.height=ch*q;const g=c.getContext('2d');g.scale(q,q);const s=Math.min(cw/W,ch/H)*.98,ox=(cw-W*s)/2,oy=(ch-H*s)/2;o.t={s,ox,oy,W,H,a,b,fl};
    g.imageSmoothingQuality='high';g.drawImage(o.off,ox,oy,W*s,H*s);const X=ox+((fl?W-1-v[a]:v[a])+.5)*s,Y=oy+(H-1-v[b]+.5)*s;g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=1;g.beginPath();for(const [x1,y1,x2,y2] of [[X,oy,X,Y-6],[X,Y+6,X,oy+H*s],[ox,Y,X-6,Y],[X+6,Y,ox+W*s,Y]]){g.moveTo(x1,y1);g.lineTo(x2,y2)}g.stroke();
    const e=c.parentNode;e.querySelector('.n').textContent=`${['Sagittal x','Coronal y','Axial z'][o.ax]} ${S.xyz[o.ax]}`;if(o.ax){e.querySelector('.a').textContent=fl?'R':'L';e.querySelector('.b').textContent=fl?'L':'R'}})};
const goTo=p=>{S.xyz=p.map((c,k)=>Math.max(ORG[k],Math.min(ORG[k]+DIM[k]-1,Math.round(c))));slices();here();need()};
let raf=0;PL.forEach(o=>{const mv=e=>{const b=o.c.getBoundingClientRect(),t=o.t;let x=Math.floor((e.clientX-b.left-t.ox)/t.s),y=Math.floor((e.clientY-b.top-t.oy)/t.s);if(t.fl)x=t.W-1-x;const p=[...S.xyz];p[t.a]=x+ORG[t.a];p[t.b]=t.H-1-y+ORG[t.b];cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>goTo(p))};
  o.c.addEventListener('pointerdown',e=>{o.c.setPointerCapture(e.pointerId);mv(e)});o.c.addEventListener('pointermove',e=>{if(e.buttons)mv(e)});
  o.c.addEventListener('wheel',e=>{e.preventDefault();const p=[...S.xyz];p[o.ax]+=e.deltaY<0?1:-1;goTo(p)},{passive:false})});
const here=()=>{['mx','my','mz'].forEach((i,k)=>$(i).value=S.xyz[k]);const v=S.xyz.map((c,k)=>c-ORG[k]),l=D.labels[vox(...v)],P=probAt(S.xyz);
  $('prob').innerHTML=(l?`<p>Combined map: <strong>${esc(RG[l%HB-1].s)} ${l>=HB?'right':'left'}</strong>${tag(RG[l%HB-1],'<br>From ')}</p>`:'<p>No area labelled at this voxel.</p>')+(P.slice(0,7).map(([i,h,q])=>`<button class="p" data-r="${i}" data-h="${h}"><span>${esc(RG[i].s)} ${h}${i>=NJ?' *':''}</span><em>${q}%</em><i><b style="width:${q}%"></b></i></button>`).join('')||'<p>No area with a probability map reaches 1% here.</p>')+(P.slice(0,7).some(x=>x[0]>=NJ)?'<p>* Not Julich-Brain: probabilities come from another atlas and sample.</p>':'')};

/* ---------- text ---------- */
const ref=(p)=>{const r=self.REFS[p];return`<li>${esc(r[0])}${r[1]>1?' et al.':'.'} ${esc(r[3])} <em>${esc(r[4])}</em> ${r[2]}. <a href="${r[5]?'https://doi.org/'+esc(encodeURI(r[5])):'https://pubmed.ncbi.nlm.nih.gov/'+p+'/'}">${r[5]?'doi':'PubMed'}</a></li>`};
const bar=(n,w,v,at='')=>`<${at?'button '+at:'div'}><span title="${esc(n)}">${esc(n)}</span><i><b style="width:${Math.max(0,Math.min(100,w))}%"></b></i><em>${v}</em></${at?'button':'div'}>`;
const top=(seed,fn)=>conn.map(([i,h],k)=>[i,h,fn(seed,k),k]).filter(x=>x[3]!==seed&&x[2]!=null&&x[2]>0&&!/GapMap/.test(RG[x[0]].name)).sort((a,b)=>b[2]-a[2]).slice(0,10);
const chip=(i,h)=>`<button data-r="${i}" data-h="${h}">${esc(RG[i].s)}</button>`;
const areaT=()=>{const r=RG[S.sel],g=r.g,q=r[S.h],o=S.h==='L'?'R':'L',par=r.parent!=null?RG[r.parent]:null,seed=cix[draw(r.id)+S.h],side=S.h==='L'?'left':'right';
  const note=self.NOTES[r.s]||(par&&self.NOTES[par.s])||'',syn=self.SYNDROMES.map((s,i)=>[s,i]).filter(([s])=>s.r.some(m=>by[m]===r||by[m]===par||r.kids.includes(by[m]?.id)));
  const ext=r.src!=='jul',V=x=>x.full??x.vol??x.evol,vol=V(q),ov=V(r[o]),as=(V(r.L)-V(r.R))/(V(r.L)+V(r.R))*200;
  const fc=seed!=null?top(seed,FC):[],sc=seed!=null?top(seed,SC):[],pt=q.com||q.peak;
  let t=`<h2>${esc(r.s)}</h2><p class="sub">${esc(r.name)}, ${side}<br>${esc(r.path.join(' › '))}</p><div class="chips"><button data-side="L" aria-pressed="${S.h==='L'}">Left</button><button data-side="R" aria-pressed="${S.h==='R'}">Right</button><button data-go="${q.at||q.peak}">Centre slices</button>${r.surf||r.parent!=null&&RG[r.parent].surf?'':'<button data-glass="1">See through cortex</button>'}</div>`;
  if(ext)t+=`<p class="src"><strong>Not from Julich-Brain.</strong> ${esc(SRC[r.src].d)}${q.vol<q.full*.9?` Julich-Brain labels take precedence, so only ${q.vol} of its ${q.full} mm³ are drawn here.`:''}</p>`;
  t+=`<p><span class="key">${esc(g.sys)}.</span> ${esc(note)}</p>`;
  if(par)t+=`<p class="sub">Subdivision with its own probability map. The combined map draws it as ${esc(par.s)}, which is what the 3D view highlights; set the slices to Probability to see this part.</p>`;
  if(r.kids.length)t+=`<p class="sub">Subdivisions with their own probability maps:</p><div class="chips">${r.kids.map(i=>chip(i,S.h)).join('')}</div>`;
  t+=`<div class="facts"><div><b>${vol.toLocaleString('en')} mm³</b><span>${ext?(r.src==='hoc'?'inside the gap maps':'in the source atlas'):q.vol!=null?'in the combined map':'sum of probabilities'}, ${side}</span></div><div><b>${pt.map(Math.round).join(', ')}</b><span>MNI ${q.com?'centre of mass':'peak'}</span></div><div>${q.pmax?`<b>${Math.round(q.pmax*100)}%</b><span>peak overlap at ${q.peak.join(', ')}</span>`:ext?'<b>None</b><span>probability map: the source gives labels only</span>':`<b>${r.kids.length}</b><span>mapped parts</span>`}</div></div><p class="sub">Volume asymmetry (L−R)/mean: ${as>0?'+':''}${as.toFixed(0)}%; ${o==='L'?'left':'right'} ${ov.toLocaleString('en')} mm³.</p>`;
  const ck=Object.entries(EXT.check).find(([k])=>k.split(',').includes(r.s));if(ck){const c=ck[1][S.h],n=ck[0].split(',').join(' and ');t+=`<h3>Position in other atlases</h3><p>Centre of ${esc(n)} here: ${c.j.join(', ')}.</p><table><tr><th>Atlas</th><th>Centre (MNI)</th><th>Distance</th></tr>${c.alt.map(([a,x,d])=>`<tr><td>${esc(a)}</td><td>${x.join(', ')}</td><td>${d} mm</td></tr>`).join('')}</table><p class="sub">Julich-Brain maps come from post mortem brains, the others from MRI of living people. Definitions of the borders differ as well.</p>`}
  if(r.nb?.length)t+=`<h3>Neighbours in the map</h3><div class="chips">${r.nb.map(i=>chip(i,S.h)).join('')}</div>`;
  t+=`<div class="clin"><h3>Clinical picture</h3><p>${esc(g.c)}</p><h3>Pathology</h3><p>${esc(g.x)}</p><h3>Examination and tests</h3><p>${esc(g.e)}</p>${syn.length?`<h3>Syndromes that include it</h3><div class="chips">${syn.map(([s,i])=>`<button data-syn="${i}">${esc(s.n)}</button>`).join('')}</div>`:''}</div>`;
  t+=`<h3>Anatomy and microstructure</h3><p>${esc(g.a)}</p><h3>Arterial supply</h3><p>${esc(g.v)}</p><h3>Connections</h3><p>${esc(g.k)}</p><h3>Physiology</h3><p>${esc(g.p)}</p><h3>Stimulation and surgery</h3><p>${esc(g.s)}</p><p class="sub">Text is written for the group “${esc(g.t)}” (${g.m.length} ${g.m.length>1?'maps':'map'}). Measurements are specific to this area.</p>`;
  if(r.rec)for(const e of r.rec)t+=`<h3>Receptor fingerprint${r.rec.length>1?`: ${esc(e.w)}`:''}</h3><p class="sub">fmol/mg protein, mean ± SD, autoradiography. Bar length is the share of the highest value among measured areas.</p><div class="bars">${e.r.map((n,k)=>bar(RN[n]||n,e.m[k]/Math.max(recMax[n],e.m[k])*100,`${Math.round(e.m[k])}${e.s?.[k]!=null?` ± ${Math.round(e.s[k])}`:''}`)).join('')}</div><p class="sub"><a href="${esc(e.u)}">EBRAINS dataset</a></p>`;
  if(r.cell){const c=r.cell,m=Math.max(...c.m);t+=`<h3>Cell density by layer</h3><p class="sub">Segmented cell bodies per 0.1 mm³, mean ± SD over ${c.n} cortical patches in BigBrain sections.</p><div class="bars">${c.l.map((l,k)=>bar('Layer '+l,c.m[k]/m*100,`${c.m[k].toFixed(0)} ± ${c.s[k].toFixed(0)}`)).join('')}</div>${c.u?`<p class="sub"><a href="${esc(c.u)}">EBRAINS dataset</a></p>`:''}`}
  if(ext)t+='<h3>Measured connectivity</h3><p>None. The connectivity, receptor and cell density data exist only for Julich-Brain areas.</p>';else{t+=`<h3>Strongest functional connections</h3><p class="sub">Resting-state correlation, mean of 200 Human Connectome Project subjects${par?`, for ${esc(par.s)}`:''}. Gap maps are left out.</p>`+(fc.length?`<div class="bars">${fc.map(([i,h,v])=>bar(`${RG[i].s} ${h}`,v/.8*100,'r '+v.toFixed(2),`data-r="${i}" data-h="${h}"`)).join('')}</div>`:'<p>No data for this structure.</p>');
  t+=`<h3>Strongest structural connections</h3><p class="sub">Streamline count, same subjects. Bars are logarithmic.</p>`+(sc.length?`<div class="bars">${sc.map(([i,h,v])=>bar(`${RG[i].s} ${h}`,Math.log10(1+v)/5*100,v>=100?Math.round(v).toLocaleString('en'):v.toFixed(1),`data-r="${i}" data-h="${h}"`)).join('')}</div>`:'<p>No streamlines were reconstructed for this small nucleus. That reflects tractography resolution, not absent wiring.</p>')}
  return t+`<h3>References</h3><ol>${[...new Set([...g.r,...SRC[r.src].r])].map(ref).join('')}</ol>`};
const hay=r=>r._h||(r._h=[r.name,r.s,SRC[r.src].n,ALIAS[r.s],self.NOTES[r.s],r.g.t,r.g.sys,...'akpxcevs'.split('').map(k=>r.g[k]),...self.SYNDROMES.filter(s=>s.r.some(m=>by[m]===r)).map(s=>s.n)].join(' ').toLowerCase());
const rowR=r=>`<button class="row" data-r="${r.id}" aria-pressed="${r.id===S.sel}"><i style="background:${r.rgb}"></i><span><strong>${esc(r.s)}</strong><small>${esc(r.g.t)}${tag(r,' · ')}</small></span></button>`;
const words=()=>S.q.toLowerCase().split(/\s+/).filter(Boolean);
const find=()=>{const w=words();if(!w.length)return RG;const sc=r=>{const s=r.s.toLowerCase(),n=(r.name+' '+(ALIAS[r.s]||'')).toLowerCase(),q=w.join(' ');return s===q?0:s.startsWith(q)?1:w.every(x=>n.includes(x))?2:w.every(x=>r.g.t.toLowerCase().includes(x))?3:4};return RG.filter(r=>w.every(x=>hay(r).includes(x))).sort((a,b)=>sc(a)-sc(b))};
const findS=()=>{const w=words();return self.SYNDROMES.map((s,i)=>[s,i]).filter(([s])=>w.every(x=>(s.n+' '+s.d+' '+s.g+' '+s.r.join(' ')).toLowerCase().includes(x)))};
const listT=()=>{const f=find();if(S.q){const s=findS();return(s.length?`<h3 style="margin-top:0">Syndromes and targets</h3>${s.map(([x,i])=>rowS(x,i)).join('')}`:'')+`<h3>${f.length} area${f.length===1?'':'s'} match “${esc(S.q)}”</h3>`+f.map(rowR).join('')}
  const T={};f.forEach(r=>{const k=r.src!=='jul'?'+'+r.path[0]:r.path.filter(p=>!/^(telencephalon|cerebral cortex|cerebral nuclei|diencephalon)$/.test(p))[0]||'Gap maps (uncharted)';(T[k]=T[k]||[]).push(r)});
  const E=Object.entries(T),part=E=>E.map(([k,a])=>`<details ${a.some(r=>r.id===S.sel)?'open':''}><summary>${esc((k=k.replace('+',''))[0].toUpperCase()+k.slice(1))} (${a.length})</summary>${a.map(rowR).join('')}</details>`).join('');
  return`<h3 style="margin-top:0">Julich-Brain v3.1</h3><p class="sub">227 structures per hemisphere: 207 drawn in the combined map, the rest are subdivisions.</p>${part(E.filter(([k])=>k[0]!=='+'))}<h3>Added from other atlases</h3><p class="sub">${EXT.regions.length} structures per hemisphere where Julich-Brain has no map.</p>${part(E.filter(([k])=>k[0]==='+'))}`};
const rowS=(s,i)=>`<button class="row" data-syn="${i}" aria-pressed="${S.syn===i}"><span><strong>${esc(s.n)}</strong><small>${esc(s.d)}</small></span></button>`;
const synT=()=>{let t='';if(S.syn!=null){const s=self.SYNDROMES[S.syn];t=`<h2>${esc(s.n)}</h2><p class="sub">${{L:'Dominant (left) hemisphere',R:'Usually right hemisphere',B:'Either or both sides'}[s.h]}</p><p>${esc(s.d)}</p><div class="chips">${s.r.map(m=>by[m]).filter(Boolean).map(r=>chip(r.id,s.h==='R'?'R':'L')).join('')}<button data-clear="1">Clear highlight</button></div><ol>${s.p.map(ref).join('')}</ol><h3>All syndromes and targets</h3>`}else t='<p>Pick a syndrome, stage or stimulation target to light up the areas involved. Sites are approximate and drawn on a group map.</p>';
  let g='';findS().forEach(([s,i])=>{if(s.g!==g){g=s.g;t+=`<h3>${esc(g)}</h3>`}t+=rowS(s,i)});return t};
const csv=()=>['id,area,full_name,source,group,system,hemisphere,drawn_volume_mm3,source_volume_mm3,com_x,com_y,com_z,peak_prob,peak_x,peak_y,peak_z',...RG.flatMap(r=>['L','R'].map(h=>{const q=r[h];return[r.id,r.s,r.name,SRC[r.src].n,r.g.t,r.g.sys,h,q.vol??'',q.full??'',...(q.com||['','','']),q.pmax??'',...(q.peak||['','',''])].map(v=>/[",]/.test(v)?`"${String(v).replace(/"/g,'""')}"`:v).join(',')}))].join('\n');
const aboutT=()=>`<h2>Sources and limits</h2>
<h3>Not for clinical decisions</h3><p>This is a reference and teaching tool. The maps are averages of ten post mortem brains in template space. The structures added from other atlases are MRI group maps. None of them locate an area in an individual patient, and they must not guide surgery or electrode placement.</p>
<h3>What is measured</h3><p>Maps: Julich-Brain Cytoarchitectonic Atlas v3.1, the newest version listed by EBRAINS on 22 December 2026 (<a href="https://doi.org/10.25493/KNSN-XB4">10.25493/KNSN-XB4</a>). Probability maps are shown at 2 mm in whole percent; labels and the MNI 152 ICBM 2009c asymmetric T1 at 1 mm. Volumes, centres, peaks and neighbours are calculated from those files.</p>
<p>Connectivity: 200 Human Connectome Project subjects parcellated with v3.1 (<a href="https://doi.org/10.25493/3PMM-FPW">10.25493/3PMM-FPW</a>). Receptors: autoradiography for ${RG.filter(r=>r.rec).length} areas. Cell density: BigBrain patches for ${RG.filter(r=>r.cell).length} areas. Areas without measurements show none.</p>
<h3>What fills the gaps</h3><p>Where Julich-Brain has no map, structures come from the atlases below. They rest on different methods, people and definitions, so they are tagged everywhere and can be switched off with “Fill gaps”. Julich-Brain labels are never overwritten, only its gap maps and empty voxels.</p><table><tr><th>Atlas</th><th>Used for</th><th>Licence</th></tr>${Object.entries(SRC).filter(([k])=>k!=='jul').map(([k,s])=>`<tr><td><a href="${s.u}">${esc(s.n)}</a></td><td>${esc(s.w)} (${EXT.regions.filter(r=>r.src===k).length})</td><td>${s.lic}</td></tr>`).join('')}</table>
<p>SUIT, Harvard AAN and Harvard-Oxford cortex were moved from the FSL template (MNI152NLin6Asym) to the Julich-Brain template with the TemplateFlow transform; without it they would sit about 2 mm off. The cuts between midbrain, pons and medulla were placed for this page.</p>
<h3>Midbrain positions disagree</h3><p>Three independent MRI atlases put the subthalamic nucleus 2–3 mm and the red nucleus 3–5 mm away from the Julich-Brain position, mostly higher, while agreeing much better with each other. Some midbrain nuclei drawn here are therefore partly covered by Julich-Brain labels. The pages of these nuclei list the positions side by side.</p>
<h3>What is written</h3><p>Anatomical, physiological, pathological and clinical text was drafted by Claude, an AI model, for ${self.GROUPS.length} groups of areas and has not been reviewed by a clinician. All ${Object.keys(self.REFS).length} references exist in PubMed; they support key statements, not every sentence. Check any statement against its source before teaching or citing it.</p>
<h3>Known gaps</h3><p>Still missing: cranial nerve nuclei and all other nuclei of the medulla, most pontine nuclei, the inferior olive, the vermis of lobules I–V, and white matter apart from internal capsule, fornix and mammillothalamic tract. Cortex added from Harvard-Oxford is gyral, not cytoarchitectonic. Connectivity, receptors and cell density exist for Julich-Brain areas only. Colours of structures without an official colour are assigned here.</p>
<p>The cortical surface is FreeSurfer fsaverage6 moved to MNI space with an affine transform, so surface and slice positions can differ by several millimetres. Deep nuclei are smoothed for display. Left is treated as the language-dominant side.</p>
<h3>Licence and citation</h3><p>Julich-Brain maps are licensed CC BY-NC-SA 4.0: non-commercial use, with attribution, under the same terms. The added atlases keep their own licences, listed above. Please cite the atlases you use:</p><ol>${[32732281,...new Set(Object.values(SRC).flatMap(s=>s.r))].map(ref).join('')}</ol>
<h3>Data table for R</h3><p>All areas with volumes, centres and peaks in CSV form.</p><button class="act" id="copy">Copy table as CSV</button> <span class="sub" id="copied" role="status"></span>`;
const text=(keep)=>{const b=$('body'),st=b.scrollTop;b.innerHTML={area:areaT,list:listT,syn:synT,about:aboutT}[S.tab]();b.scrollTop=keep?st:0;$$('#tabs button').forEach(t=>t.setAttribute('aria-selected',t.dataset.v===S.tab))};
const seedT=()=>cix[draw(S.sel)+S.h]==null?`<span>No connectivity data for ${esc(RG[S.sel].s)}. Pick a Julich-Brain area.</span>`:`<span>From ${esc(RG[draw(S.sel)].s)} ${S.h} (white)</span>`;
const legend=()=>{let t='';const R=(a,b)=>`<span>${a} <i class="ramp" style="background:linear-gradient(90deg,${[0,.28,.55,.78,1].map(x=>`rgb(${ramp(x).map(Math.round)})`)})"></i> ${b}</span>`;
  if(S.syn!=null)t=`<span><i style="background:rgb(${ACC})"></i>${esc(self.SYNDROMES[S.syn].n)}</span>`;
  else if(S.mode==='atlas')t=`<span><i style="background:rgb(${ACC})"></i>${esc(RG[draw(S.sel)].s)} ${S.h==='L'?'left':'right'}</span>`;
  else if(S.mode==='sys')t=SYS.map(s=>`<span><i style="background:${s[1]}"></i>${s[0]}</span>`).join('');
  else if(S.mode==='fc')t=seedT()+R('r 0','0.6');
  else if(S.mode==='sc')t=seedT()+R('0','10,000 streamlines');
  else{const n=S.mode.slice(4);t=`<span>${esc(RN[n]||n)}</span>`+R('0',Math.round(recMax[n])+' fmol/mg')+'<span>Dark grey: not measured</span>'}$('legend').innerHTML=t};
const paint=()=>{colours();paint3();slices();legend()};
const hash=()=>{try{history.replaceState(null,'','#r'+S.sel+S.h)}catch{}};
let autoOff=false; // a gap map page hides the fill only while it is open
const setFill=v=>{if(S.fill===v)return;S.fill=v;useFill();relabel();shape3()};
const select=(i,h,at,tab=true)=>{if(RG[i].name.includes('GapMap')){if(S.fill){setFill(false);autoOff=true}}else if(i>=NJ||autoOff){setFill(true);autoOff=false}S.sel=i;S.h=h;const q=RG[i][h];S.xyz=[...(at||q.at||q.peak)];if(!at&&S.hemi!=='B'&&S.hemi!==h){S.hemi=h;shape3();camTo()}if(tab)S.tab='area';ui();paint();here();text();hash()};
const pickSyn=i=>{S.syn=i;const s=self.SYNDROMES[i];if(s.r.some(m=>by[m]?.id>=NJ))setFill(true);const h=s.h==='R'?'R':'L',r=by[s.r[0]];S.xyz=[...(r[h].at||r[h].peak)];if(s.r.some(m=>by[m]&&!by[m].surf&&!(by[m].parent!=null&&RG[by[m].parent].surf))){S.shape='pial';if(S.op>40)S.op=25}else S.op=100;S.tab='syn';ui();paint();shape3();here();text()};
const ui=()=>{for(const k of ['shape','hemi','view','conv','slay'])$$(`#${k} button`).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S[k]));$('mode').value=S.mode;$('op').value=S.op;$('ov').value=S.ov;$('fill').checked=S.fill};

$('mode').innerHTML=`<option value="atlas">Atlas colours</option><option value="sys">Functional system</option><optgroup label="From selected area"><option value="fc">Functional connectivity</option><option value="sc">Streamlines</option></optgroup><optgroup label="Receptor density">${REC.map(n=>`<option value="rec:${n}">${RN[n]||n}</option>`).join('')}</optgroup>`;
$('mode').onchange=e=>{S.mode=e.target.value;if(S.syn!=null){S.syn=null;text()}paint()};
for(const k of ['shape','hemi','view','conv','slay'])$(k).onclick=e=>{const b=e.target.closest('button');if(!b)return;S[k]=b.dataset.v;if(k==='view'&&S.view==='med'&&S.hemi==='B')S.hemi=S.h;if(k==='slay'&&S.syn!=null){S.syn=null;paint();text()}ui();if(k==='shape'){if(S.shape==='infl'){S.op=100;ui()}paint3();shape3()}else if(k==='hemi'||k==='view'){shape3();camTo()}else slices()};
$('op').oninput=e=>{S.op=+e.target.value;paint3();shape3()};$('ov').oninput=e=>{S.ov=+e.target.value;slices()};
$('fill').onchange=e=>{const v=e.target.checked;autoOff=false;setFill(v);if(!v&&S.sel>=NJ||v&&RG[S.sel].name.includes('GapMap')){S.syn=null;{const l=(v?D.lab1:D.lab0)[vox(...S.xyz.map((c,k)=>c-ORG[k]))];select(...(l?[l%HB-1,l>=HB?'R':'L',S.xyz]:[by['44'].id,'L']))}}else if(!v&&S.syn!=null&&self.SYNDROMES[S.syn].r.some(m=>by[m]?.id>=NJ)){S.syn=null;ui();paint();here();text()}else{ui();paint();here()}};
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){S.tab=b.dataset.v;text()}};
$('mni').onsubmit=e=>{e.preventDefault();const p=['mx','my','mz'].map(i=>parseFloat($(i).value));if(p.every(isFinite))goTo(p)};
$('q').oninput=e=>{S.q=e.target.value.trim();S.tab='list';text()};
$('q').onkeydown=e=>{if(e.key!=='Enter')return;const m=S.q.match(/^(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)$/);if(m){goTo(m.slice(1).map(Number));return}const f=find();if(S.q&&f.length){S.syn=null;select(f[0].id,S.h)}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.r!=null){S.syn=null;select(+d.r,d.h||S.h)}else if(d.syn!=null)pickSyn(+d.syn);else if(d.side){S.syn=null;select(S.sel,d.side)}else if(d.go)goTo(d.go.split(',').map(Number));
  else if(d.glass){S.op=20;S.shape='pial';ui();paint3();shape3()}else if(d.clear){S.syn=null;S.op=100;ui();paint();shape3();text()}
  else if(b.id==='copy')navigator.clipboard.writeText(csv()).then(()=>$('copied').textContent='Copied.',()=>$('copied').textContent='Copying was blocked by the browser.')});
addEventListener('claude:export',e=>e.detail.setRows('#body',RG.map(r=>({Area:r.s,Name:r.name,Group:r.g.t,'Left centre':(r.L.com||r.L.peak).join(', '),'Right centre':(r.R.com||r.R.peak).join(', '),Clinical:r.g.c}))));
const fromHash=()=>{const m=location.hash.match(/^#r(\d+)([LR])$/);if(m&&RG[m[1]])return[+m[1],m[2]]};
addEventListener('hashchange',()=>{const m=fromHash();if(m&&(m[0]!==S.sel||m[1]!==S.h)){S.syn=null;select(...m)}});
const hot=self.claude?.hot;hot?.snapshot?.(save);
const start=d=>{if(d&&d.xyz&&RG[d.sel]){Object.assign(S,{fill:true},d);useFill();relabel()}else{const m=fromHash();if(m){[S.sel,S.h]=m;S.xyz=[...(RG[m[0]][m[1]].at||RG[m[0]][m[1]].peak)];if(RG[m[0]].name.includes('GapMap'))setFill(false)}}
  $('q').value=S.q;ui();colours();paint3();shape3();const size=()=>{const e=$('v3'),w=e.clientWidth,h=e.clientHeight;if(!w||!h)return;ren.setPixelRatio(Math.min(2,devicePixelRatio||1));ren.setSize(w,h,false);const a=cam.aspect;cam.aspect=w/h;cam.updateProjectionMatrix();if(!size.f||Math.abs(a-cam.aspect)>.3)camTo();size.f=1;need();slices()};
  size();const ro=new ResizeObserver(size);ro.observe($('v3'));ro.observe($('sl'));legend();here();text();loop();$('load').remove();self.READY=true};
hot?.ready?hot.ready(start):start(hot?.data)};
main().catch(e=>{console.error(e);const l=$('load');if(l){$('lt').textContent='The atlas could not start: '+e.message;$('lp').remove()}});
}
