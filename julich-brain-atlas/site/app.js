{
const $=i=>document.getElementById(i),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FILES=[['vendor/three.min.js',608],['vendor/OrbitControls.js',27],['refs.js',35],['content.js',75],['content_ext.js',90],['content_tracts.js',21],['ontology.js',11],['data/regions.js',160],...[['t1',3951],['labels',406],['pmaps',604],['pial',613],['surflab',30],['sulc',45],['faces',1018],['meshv',248],['meshf',470],['sc',146],['fc',146],['ext_regions',45],['ext_labels',200],['ext_surflab',12],['ext_pmaps',500],['ext_meshv',420],['ext_meshf',780],['tracts',30],['tr_lines',1500],['tr_maps',900]].map(([n,k])=>['data/'+n+'.js',k])];
const TOT=FILES.reduce((a,f)=>a+f[1],0);
const add=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('Could not load '+src));document.head.append(s)});
const unpack=async(n,T)=>{const b=atob(self.ATLAS_BIN[n]);delete self.ATLAS_BIN[n];const u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);
  return new T(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())};

const main=async()=>{
let done=0;for(const [f,k] of FILES){await add(f);done+=k;$('lp').value=done/TOT*100;$('lt').textContent=`Loading maps: ${(done/1000).toFixed(1)} of ${(TOT/1000).toFixed(1)} MB`}
const D={};for(const [n,T] of [['t1',Uint8Array],['labels',Uint16Array],['pmaps',Uint8Array],['pial',Int16Array],['surflab',Uint8Array],['sulc',Int8Array],['faces',Uint16Array],['meshv',Int16Array],['meshf',Uint16Array],['sc',Uint8Array],['fc',Int8Array],['ext_labels',Uint16Array],['ext_surflab',Uint16Array],['ext_pmaps',Uint8Array],['ext_meshv',Int16Array],['ext_meshf',Uint16Array],['tr_lines',Int16Array],['tr_maps',Uint8Array]])D[n]=await unpack(n,T);

/* ---------- model ---------- */
const {regions:RG,pmeta,meshes,conn}=self.ATLAS,EXT=self.ATLAS_EXT,NJ=RG.length,HB=1024; // label = id+1 + HB on the right
{ // other atlases are appended to the Julich-Brain tables; D.labels and D.surf switch between the two versions
  const join=(a,b)=>{const o=new a.constructor(a.length+b.length);o.set(a);o.set(b,a.length);return o},P=D.pmaps.length,V=D.meshv.length/3,F=D.meshf.length/3;
  for(const k in EXT.pmeta)pmeta[k]=[EXT.pmeta[k][0]+P,...EXT.pmeta[k].slice(1)];for(const k in EXT.meshes){const [a,b,c,d]=EXT.meshes[k];meshes[k]=[a+V,b,c+F,d]}
  for(const k of ['pmaps','meshv','meshf']){D[k]=join(D[k],D['ext_'+k]);delete D['ext_'+k]}
  D.lab0=D.labels.map(v=>(v&255)+(v>>8)*HB);D.labels=D.ext_labels;for(let i=0;i<D.ext_labels.length;i++)D.labels[i]||=D.lab0[i];delete D.lab0;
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
const probAt=p=>{const v=p.map((c,k)=>Math.floor((c-ORG[k])/2)),o=[];for(const k in pmeta){if(RG[parseInt(k)].name.includes('GapMap'))continue;const [f,x,y,z,a,b,c]=pmeta[k],i=v[0]-x,j=v[1]-y,l=v[2]-z;if(i<0||j<0||l<0||i>=a||j>=b||l>=c)continue;const q=D.pmaps[f+i+a*(j+b*l)];if(q)o.push([+k.slice(0,-1),k.slice(-1),q])}return o.sort((a,b)=>b[2]-a[2])};
const REC=['AMPA','kainate','NMDA','mGluR2_3','GABAA','GABAB','BZ','M1','M2','M3','alpha4beta2','alpha1','alpha2','5-HT1A','5-HT2','D1'];
const RN={mGluR2_3:'mGluR2/3',GABAA:'GABA-A',GABAB:'GABA-B',BZ:'GABA-A (BZ site)',alpha4beta2:'nicotinic α4β2',alpha1:'α1',alpha2:'α2'};
const recVal=(r,n)=>{const a=(r.rec||[]).flatMap(e=>{const k=e.r.indexOf(n);return k<0?[]:[e.m[k]]});return a.length?a.reduce((x,y)=>x+y)/a.length:null};
const recMax={};REC.forEach(n=>recMax[n]=Math.max(...RG.map(r=>recVal(r,n)||0)));
const SYS=[['Motor, basal ganglia, cerebellar','#ef6f6c',/^(Motor|Basal|Cerebellar)/],['Somatosensory','#f3b04d',/^Somato/],['Visual','#6fa8f5',/^Visual/],['Language, auditory, social','#5fd0a5',/^(Lang|Audit|Social)/],['Control, attention, default mode','#c9a2f2',/^(Cogn|Dorsal|Default)/],['Limbic, interoceptive, reward','#f58fc0',/^(Limbic|Sal|Inter|Reward|Olf)/],['Memory, arousal','#e9e27a',/^(Memory|Arousal)/],['Brainstem, hypothalamus','#ff9f7a',/^(Brainstem|Autonomic)/],['Uncharted','#6d6276',/^Unch/]];
const sysC=r=>SYS.find(s=>s[2].test(r.g.sys))[1];
const hex=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16));

/* ---------- tracts and whole-atlas layers ---------- */
const TX=self.TRACTS,TD=self.ATLAS_TRACTS.t,NP=self.ATLAS_TRACTS.np,TK=Object.keys(TX);
const tkey=(b,h)=>TD[b]?b:TD[b+'_'+h]?b+'_'+h:null;          // midline bundles have no side
for(const k in TD)if(!TX[TD[k].b])console.warn('no text for tract',k);TK.forEach(b=>{if(!tkey(b,'L'))console.warn('no data for tract',b)});
for(const s in self.SYN_TRACTS)if(!self.SYNDROMES.some(x=>x.n===s))console.warn('unmatched syndrome',s);
const tname=k=>TX[TD[k].b].n+(TD[k].h==='B'?'':TD[k].h==='L'?', left':', right');
const trAt=(k,i,j,l)=>{const [f,x,y,z,a,b,c]=TD[k].v;i-=x;j-=y;l-=z;return i<0||j<0||l<0||i>=a||j>=b||l>=c?0:D.tr_maps[f+i+a*(j+b*l)]};
const tractsAt=p=>{const v=p.map((c,k)=>Math.floor((c-ORG[k])/2)),o=[];for(const k in TD){const q=trAt(k,...v);if(q)o.push([k,q])}return o.sort((a,b)=>TD[b[0]].p-TD[a[0]].p||b[1]-a[1])};
const endsIn=(i,h)=>Object.keys(TD).map(k=>[k,TD[k].e.find(e=>e[0]===i&&e[1]===h)?.[2]]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
const LY=self.LAYERS,LN=self.ATLAS_LAYERS={},LD={};let lyWait=null; // loaded after the page has started
const lyLoad=()=>lyWait||=(async()=>{await add('data/layers.js');Object.assign(LN,self.ATLAS_LAYERS);for(const k in LY){await add(`data/ly_${k}.js`);LD[k]=await unpack('ly_'+k,LN[k].length>255?Uint16Array:Uint8Array)}})().catch(e=>{lyWait=null;throw e});
const lyC=i=>{const h=i*137.508%360,s=hsl(h,.6,.6);return hex(s)};
const lyAt=(k,p)=>{const l=LD[k]?.[vox(...p.map((c,j)=>c-ORG[j]))];return l?LN[k][l-1]:null};

/* ---------- state ---------- */
const S={tract:null,ly:'',big:null,sel:by['44'].id,h:'L',syn:null,xyz:[-52,12,18],hemi:'B',view:'lat',mode:'atlas',op:100,ov:55,tab:'area',q:''};
const save=()=>({...S,big:null,hid:[...HID]});
/* hidden structures, as label values; 0 and HB stand for the unlabelled surface of each side */
const HID=new Set(),PAST=[];
const tk=()=>S.tract&&tkey(S.tract,S.h),endSet=()=>{const o={};if(S.tract)TD[tk()].e.forEach(([i,h,q])=>o[i+1+(h==='R'?HB:0)]=q);return o};
const ramp=t=>{t=Math.max(0,Math.min(1,t));const a=[62,44,88],b=[232,68,124],c=[255,232,196],[p,q,u]=t<.55?[a,b,t/.55]:[b,c,(t-.55)/.45];return p.map((v,k)=>v+(q[k]-v)*u)};
/* one colour per label value (index+1 + 256*right); alpha is used on slices */
const LUT=new Uint8Array(HB*8),ACC=[255,96,152],GREY=[122,110,132];
const synSet=()=>{const o=new Set();if(S.syn!=null)self.SYNDROMES[S.syn].r.forEach(m=>{const r=by[m];if(!r)return;o.add(draw(r.id));r.kids.forEach(k=>o.add(draw(k)))});return o};
const colours=()=>{const en=endSet(),ss=synSet(),sh=S.syn!=null?self.SYNDROMES[S.syn].h:null,sd=draw(S.sel),seed=cix[sd+S.h];
  RG.forEach((r,i)=>['L','R'].forEach((h,k)=>{let c=r.c,a=1;const me=i===sd&&h===S.h;
    if(S.tract){const q=en[i+1+HB*k];c=q?ACC.map((v,j)=>GREY[j]+(v-GREY[j])*Math.min(1,.35+q/25)):GREY;a=0}
    else if(S.syn!=null){const on=ss.has(i)&&(sh==='B'||sh===h);c=on?ACC:GREY;a=on?1:0}
    else if(S.mode==='atlas'){c=me?ACC:r.c.map((v,j)=>v*.62+GREY[j]*.38)}
    else if(S.mode==='sys')c=me?[255,255,255]:hex(sysC(r));
    else if(S.mode==='fc'||S.mode==='sc'){const j=cix[i+h];const v=seed==null||j==null?null:S.mode==='fc'?FC(seed,j):SC(seed,j);if(me)c=[255,255,255];else if(v==null){c=GREY;a=0}else c=ramp(S.mode==='fc'?v/.6:Math.log10(1+v)/4)}
    else{const v=recVal(r,S.mode.slice(4));if(v==null){c=[74,64,84];a=0}else c=ramp(v/recMax[S.mode.slice(4)])}
    LUT.set([...c,a*255],(i+1+HB*k)*4)}));LUT.set([...GREY,0],0);HID.forEach(l=>{if(l%HB)LUT[l*4+3]=0})};

/* ---------- 3D ---------- */
const THREE=self.THREE,ren=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});
ren.setClearColor(0x130c1c);const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,2,2000);cam.up.set(0,0,1);
const ctl=new THREE.OrbitControls(cam,$('gl'));ctl.minDistance=35;ctl.maxDistance=900;
/* left drag or one finger turns or moves the brain; right drag and two fingers always move it */
const dragMode=m=>{const mv=m==='move';ctl.mouseButtons.LEFT=mv?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE;ctl.mouseButtons.RIGHT=mv?THREE.MOUSE.ROTATE:THREE.MOUSE.PAN;ctl.touches.ONE=mv?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE;$('gl').style.cursor=mv?'move':'grab';$$('#drag button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===m))};
const light=new THREE.DirectionalLight(0xffffff,.78);cam.add(light);light.position.set(-.5,.7,1);scene.add(cam,new THREE.HemisphereLight(0xffffff,0x9a86a8,.52));
const NV=40962,NF=81920;
const build=k=>{ // one hemisphere, unindexed; triangles crossing a border are cut at edge midpoints so borders look smooth
  const f=D.faces.subarray(k*NF*3,(k+1)*NF*3),g=new THREE.BufferGeometry(),L=v=>D.sur1[v+k*NV],lab=[],C=[]; // C holds corner triples: a corner is the mean of up to 3 vertices
  const tri=(l,...c)=>{lab.push(l?l+HB*k:0);c.forEach(q=>C.push(q[0],q[1]??q[0],q[2]??-1))};
  for(let i=0;i<NF;i++){let a=f[i*3],b=f[i*3+1],c=f[i*3+2],x=L(a),y=L(b),z=L(c);
    if(x===y&&y===z){tri(x,[a],[b],[c]);continue}
    if(x!==y&&y!==z&&x!==z){const m=[a,b,c];tri(x,[a],[a,b],m);tri(x,[a],m,[a,c]);tri(y,[b],[b,c],m);tri(y,[b],m,[a,b]);tri(z,[c],[a,c],m);tri(z,[c],m,[b,c]);continue}
    if(y===z)[a,b,c,x,y,z]=[b,c,a,y,z,x];else if(x===z)[a,b,c,x,y,z]=[c,a,b,z,x,y]; // now c is the odd corner, winding kept
    tri(z,[c],[c,a],[b,c]);tri(x,[a],[b],[b,c]);tri(x,[a],[b,c],[c,a])}
  const n=lab.length,mix=(src,w,out,o)=>{for(let i=0;i<n*3;i++){const p=C[i*3],q=C[i*3+1],r=C[i*3+2];for(let j=0;j<w;j++)out[i*w+j]=o*(r<0?(src[p*w+j]+src[q*w+j])/2:(src[p*w+j]+src[q*w+j]+src[r*w+j])/3)}return out};
  const pos={},nor={};for(const s of ['pial']){const src=D[s].subarray(k*NV*3,(k+1)*NV*3),q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(src,v=>v/100),3));q.setIndex(new THREE.BufferAttribute(f,1));q.computeVertexNormals();
    pos[s]=new THREE.BufferAttribute(mix(q.attributes.position.array,3,new Float32Array(n*9),1),3);nor[s]=new THREE.BufferAttribute(mix(q.attributes.normal.array,3,new Float32Array(n*9),1),3)}
  const sh=mix(D.sulc.subarray(k*NV,(k+1)*NV),1,new Float32Array(n*3),1/127);
  g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(n*12),4,true));
  g.setAttribute('pid',new THREE.BufferAttribute(new Uint8Array(n*9),3,true));
  const mat=new THREE.MeshLambertMaterial({vertexColors:true}),m=new THREE.Mesh(g,mat),d=new THREE.Mesh(g,new THREE.MeshBasicMaterial({colorWrite:false,transparent:true}));d.renderOrder=1;m.renderOrder=2;scene.add(d,m);g.setAttribute('position',pos.pial);g.setAttribute('normal',nor.pial);return{g,m,d,lab,pos,nor,sh,mat,k,n}};
const HS=[build(0),build(1)];
const holes=()=>HS.forEach(o=>{const no=HB*o.k,ix=[];let cut=false;if(HID.size)for(let i=0;i<o.n;i++){if(HID.has(o.lab[i]||no))cut=true;else ix.push(i*3,i*3+1,i*3+2)}
  o.g.setIndex(cut?new THREE.BufferAttribute(Uint32Array.from(ix),1):null);const s=cut?THREE.DoubleSide:THREE.FrontSide;for(const m of [o.mat,o.d.material])if(m.side!==s){m.side=s;m.needsUpdate=true}});
HS.forEach(o=>{const a=o.g.attributes.pid.array;for(let i=0;i<o.n;i++)for(let j=0;j<9;j+=3){const l=o.lab[i]%HB;a[i*9+j]=l&255;a[i*9+j+1]=l>>8;a[i*9+j+2]=1+o.k}});
const NU=[];{for(const key in meshes){const [vo,vn,fo,fn]=meshes[key],i=+key.slice(0,-1),h=key.slice(-1),g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(D.meshv.subarray(vo*3,(vo+vn)*3),v=>v/100),3));g.setIndex(new THREE.BufferAttribute(D.meshf.slice(fo*3,(fo+fn)*3),1));g.computeVertexNormals();
  const id=new Uint8Array(vn*3);for(let v=0;v<vn;v++){id[v*3]=i+1&255;id[v*3+1]=i+1>>8;id[v*3+2]=h==='L'?1:2}g.setAttribute('pid',new THREE.BufferAttribute(id,3,true));
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial());m.userData={i,h};m.renderOrder=RG[i].cover?.5:0;scene.add(m);NU.push(m)}}
/* a deep structure too small for a mesh becomes a ball of the same volume */
RG.forEach((r,i)=>{if(r.src!=='jul'&&r.src!=='hoc'&&r.parent==null)for(const h of 'LR')if(!meshes[i+h]&&r[h].vol){const g=new THREE.SphereGeometry(Math.cbrt(r[h].vol*3/4/Math.PI),12,8),n=g.attributes.position.count,id=new Uint8Array(n*3);g.translate(...r[h].com);for(let v=0;v<n;v++)id.set([i+1&255,i+1>>8,h==='L'?1:2],v*3);g.setAttribute('pid',new THREE.BufferAttribute(id,3,true));const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial());m.userData={i,h};scene.add(m);NU.push(m)}});
const marker=new THREE.Mesh(new THREE.SphereGeometry(1.6,16,12),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true}));marker.renderOrder=5;scene.add(marker);
const pickM=new THREE.ShaderMaterial({vertexShader:'attribute vec3 pid;varying vec3 p;void main(){p=pid;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){gl_FragColor=vec4(p,1.);}'});
const rt=new THREE.WebGLRenderTarget(1,1);
/* streamlines as thin four-sided tubes; colour is the direction of travel */
let TM=null,TMk=null;const tractMesh=()=>{const k=tk();if(k===TMk)return;TMk=k;if(TM){scene.remove(TM);TM.geometry.dispose();TM.material.dispose();TM=null}if(!k)return;
  const [f0,n]=TD[k].s,pos=new Float32Array(n*NP*12),nor=new Float32Array(n*NP*12),col=new Float32Array(n*NP*12),ix=new Uint32Array(n*(NP-1)*24),A=new THREE.Vector3(),T=new THREE.Vector3(),U=new THREE.Vector3(),W=new THREE.Vector3(),R=.42;let q=0;
  for(let s=0;s<n;s++){const p=[];let x=0,y=0,z=0;for(let j=0;j<NP;j++){const o=((f0+s)*NP+j)*3;x+=D.tr_lines[o];y+=D.tr_lines[o+1];z+=D.tr_lines[o+2];p.push([x/20,y/20,z/20])}
    for(let j=0;j<NP;j++){const a=p[Math.max(0,j-1)],b=p[Math.min(NP-1,j+1)];T.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();A.set(0,0,1);if(Math.abs(T.z)>.9)A.set(0,1,0);U.crossVectors(T,A).normalize();W.crossVectors(T,U);const v=(s*NP+j)*12;
      for(let e=0;e<4;e++){const c=[1,0,-1,0][e],d=[0,1,0,-1][e];for(let m=0;m<3;m++){const w=c*U.getComponent(m)+d*W.getComponent(m);nor[v+e*3+m]=w;pos[v+e*3+m]=p[j][m]+w*R;col[v+e*3+m]=.18+.82*Math.abs(T.getComponent(m))}}
      if(j<NP-1){const g=(s*NP+j)*4;for(let e=0;e<4;e++){const f=(e+1)%4;ix.set([g+e,g+f,g+4+e,g+f,g+4+f,g+4+e],q);q+=6}}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(new THREE.BufferAttribute(ix,1));
  TM=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));TM.frustumCulled=false;scene.add(TM)};
let dirty=true;const need=()=>{dirty=true};ctl.addEventListener('change',()=>{const o=new THREE.Vector3(0,-18,8),v=ctl.target.clone().sub(o),n=v.length();if(n>120){v.multiplyScalar(120/n-1);ctl.target.add(v);cam.position.add(v)}need()});
const show=h=>S.hemi==='B'||S.hemi===h;
/* highlighted areas stay solid while the rest of the cortex fades */
const paint3=()=>{const op=S.op/100,hot={},ss=synSet();if(S.syn!=null){const h=self.SYNDROMES[S.syn].h;ss.forEach(i=>{if(h!=='R')hot[i+1]=1;if(h!=='L')hot[i+1+HB]=1})}else if(S.tract)Object.assign(hot,endSet());else hot[draw(S.sel)+1+(S.h==='R'?HB:0)]=1;const top=S.tract?.4:.92;HS.forEach(o=>{const a=o.g.attributes.color.array;for(let i=0;i<o.n;i++){const l=o.lab[i]*4,r=LUT[l],g=LUT[l+1],b=LUT[l+2];for(let j=0;j<3;j++){const q=i*3+j,s=1-.3*Math.max(0,Math.min(1,o.sh[q]*.9));a[q*4]=r*s;a[q*4+1]=g*s;a[q*4+2]=b*s;a[q*4+3]=hot[o.lab[i]]?Math.max(op,top)*255:op*255}}o.g.attributes.color.needsUpdate=true});
  NU.forEach(m=>{const q=m.userData.i+1+(m.userData.h==='R'?HB:0),l=q*4;if(RG[m.userData.i].cover){const M=m.material,fade=op<1&&!hot[q];if(M.transparent!==fade)M.needsUpdate=true;M.transparent=fade;M.depthWrite=!fade;M.opacity=fade?op*.7:1}m.material.color.setRGB(LUT[l]/255,LUT[l+1]/255,LUT[l+2]/255)});need()};
const shape3=()=>{tractMesh();if(TM)TM.visible=(TD[TMk].h==='B'||show(TD[TMk].h));const en=S.tract?endSet():null;HS.forEach((o,k)=>{const v=show('LR'[k]),t=S.op/100;o.m.visible=v&&t>0;o.d.visible=v&&t>0&&t<1;o.mat.transparent=t<1;o.mat.depthWrite=t>=1;o.mat.needsUpdate=true});
  NU.forEach(m=>m.visible=show(m.userData.h)&&!HID.has(m.userData.i+1+(m.userData.h==='R'?HB:0))&&(!en||!!en[m.userData.i+1+(m.userData.h==='R'?HB:0)]));need()};
const camTo=()=>{const c=new THREE.Vector3(0,-18,8),s=(S.hemi==='B'?S.h:S.hemi)==='R'?1:-1,a=cam.aspect,f=Math.max(1,1.15/a),d={lat:[s*375,0,0],med:[-s*375,0,0],top:[0,-1,420],bot:[0,-1,-420],ant:[0,375,25]}[S.view];if(S.hemi!=='B')c.x=S.view==='lat'||S.view==='med'?s*34:s*30;if(focus){c.copy(focus.c);d.forEach((v,k)=>d[k]=v*focus.d/375);if(a<1.15)d.forEach((v,k)=>d[k]=v*Math.max(1,1/a)/f)}ctl.target.copy(c);cam.position.set(c.x+d[0]*f,c.y+d[1]*f,c.z+d[2]*f);ctl.update();need()};
const pick=(x,y)=>{const w=$('gl').clientWidth,h=$('gl').clientHeight;cam.setViewOffset(w,h,x,y,1,1);const vis=scene.children.filter(o=>o.visible&&o!==TM&&o!==marker),aux=[TM,marker].filter(o=>o?.visible);aux.forEach(o=>o.visible=false);const go=l=>{vis.forEach(o=>{if(o.isMesh)o.visible=l.includes(o)});scene.overrideMaterial=pickM;ren.setRenderTarget(rt);const cc=ren.getClearColor(new THREE.Color()).getHex();ren.setClearColor(0);ren.clear();ren.render(scene,cam);const p=new Uint8Array(4);ren.readRenderTargetPixels(rt,0,0,1,1,p);ren.setRenderTarget(null);ren.setClearColor(cc);scene.overrideMaterial=null;vis.forEach(o=>o.visible=true);return p};
  const all=NU.filter(m=>vis.includes(m)),cv=S.op<60?all.filter(m=>m.material.transparent):[],nu=all.filter(m=>!cv.includes(m)),cx=HS.map(o=>o.m).filter(m=>vis.includes(m));let p=S.op<60&&nu.length?go(nu):[0,0,0];if(!p[2])p=go(S.op<60?(S.op>0?[...cx,...cv]:cv):[...cx,...nu]);cam.clearViewOffset();aux.forEach(o=>o.visible=true);return p[2]?{i:p[0]+256*p[1]-1,h:p[2]===1?'L':'R'}:null};
const ray=new THREE.Raycaster();
const hit=(x,y)=>{const c=$('gl');ray.setFromCamera({x:x/c.clientWidth*2-1,y:1-y/c.clientHeight*2},cam);const r=ray.intersectObjects(HS.map(o=>o.m).filter(m=>m.visible),false)[0];if(!r)return null;const o=HS.find(o=>o.m===r.object),P=o.pos.pial.array,f=r.face.a*3;return[0,1,2].map(j=>Math.round((P[f+j]+P[f+3+j]+P[f+6+j])/3))};
{let dn=null,busy=0;const c=$('gl'),xy=e=>{const b=c.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
c.addEventListener('pointerdown',e=>{dn=e.isPrimary&&e.button===0?xy(e):null;$('tip').style.display='none'});
c.addEventListener('pointerup',e=>{const p=xy(e);if(!dn||Math.hypot(p[0]-dn[0],p[1]-dn[1])>5){dn=null;return}dn=null;const r=pick(...p);if(!r)return;if(hideOn){$('tip').style.display='none';setHid([r.i+1+(r.h==='R'?HB:0)],true);return}if(r.i<0)return;const at=RG[r.i].surf?hit(...p):null;S.syn=S.tract=null;select(r.i,r.h,at)});
c.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType!=='mouse'||busy)return;busy=1;requestAnimationFrame(()=>{busy=0;const p=xy(e),r=pick(...p),t=$('tip');need();if(!r||r.i<0&&!hideOn){t.style.display='none';return}t.textContent=r.i<0?'Hide unlabelled surface':`${hideOn?'Hide ':''}${RG[r.i].s} ${r.h==='L'?'left':'right'} · ${RG[r.i].g.t}${tag(RG[r.i],' · ')}`;t.style.display='block';t.style.left=Math.min(p[0]+14,Math.max(0,c.clientWidth-t.offsetWidth-6))+'px';t.style.top=Math.max(4,p[1]-30)+'px'})});
c.addEventListener('pointerleave',()=>$('tip').style.display='none')}
const loop=()=>{if(dirty){dirty=false;marker.visible=!HID.has(draw(S.sel)+1+(S.h==='R'?HB:0));marker.position.set(...S.xyz);ren.render(scene,cam)}requestAnimationFrame(loop)};

/* ---------- hiding ---------- */
let hideOn=false,ONLY='';const drawn=i=>RG[i].parent==null&&!RG[i].name.includes('GapMap');
/* the category tree: ONT[k] is {n:name, ids:drawn structures, kids, own, up} */
const ONT=[];{const node=(a,up)=>{const k=ONT.length,o={k,n:a[0],up,kids:[],own:[],ids:null};ONT.push(o);const s=new Set();a.slice(1).forEach(c=>{if(Array.isArray(c)){const q=node(c,k);o.kids.push(q.k);q.ids.forEach(i=>s.add(i))}else c.split('|').forEach(m=>{const r=by[m];if(!r||!drawn(r.id)){console.warn('ontology: unknown structure',m);return}o.own.push(r.id);s.add(r.id)})});o.ids=[...s];return o};
  self.ONTOLOGY.forEach(a=>node(a,null))}
const upOf=k=>{const o=[];for(;k!=null;k=ONT[k].up)o.unshift(k);return o};
const SYSN=ONT.findIndex((o,k)=>k&&o.up==null),home={};ONT.forEach(o=>{if(upOf(o.k)[0]===0)o.own.forEach(i=>{if(home[i]!=null)console.warn('ontology: twice under Anatomy',RG[i].s);home[i]=o.k})});
RG.forEach((r,i)=>{if(drawn(i)&&home[i]==null)console.warn('ontology: not placed',r.s)});
/* the camera turns around what is shown alone, close enough to fill the view */
let focus=null;const unFocus=()=>{ONLY='';if(focus){focus=null;camTo()}};
const focusOn=keep=>{const B=new THREE.Box3(),v=new THREE.Vector3();NU.forEach(m=>{if(keep.has(m.userData.i+1+(m.userData.h==='R'?HB:0)))B.expandByObject(m)});HS.forEach(o=>{const P=o.pos.pial.array;for(let i=0;i<o.n;i++)if(o.lab[i]&&keep.has(o.lab[i]))for(let j=0;j<9;j+=3)B.expandByPoint(v.set(P[i*9+j],P[i*9+j+1],P[i*9+j+2]))});if(B.isEmpty())return;
  const c=B.getCenter(new THREE.Vector3()),r=B.getSize(v).length()/2;focus={c,d:Math.max(45,Math.min(400,.85*r/Math.sin(Math.PI*14/180)))};const dir=cam.position.clone().sub(ctl.target).normalize();ctl.target.copy(c);cam.position.copy(c).addScaledVector(dir,focus.d*Math.max(1,1/cam.aspect));ctl.update();need()};
const IN3=new Set(NU.map(m=>m.userData.i));
/* ids: 'cx' all cortex, 'dp' all deep structures, or region ids joined by commas */
const labs=(ids,h)=>{const o=[];for(const k of h==='B'?['L','R']:[h]){const b=k==='R'?HB:0;
  if(ids==='cx'||ids==='dp'){RG.forEach((r,i)=>{if(drawn(i)&&IN3.has(i)===(ids==='dp'))o.push(i+1+b)});if(ids==='cx')o.push(b)}
  else if(ids[0]==='n')ONT[ids.slice(1)].ids.forEach(i=>o.push(i+1+b));else String(ids).split(',').forEach(i=>o.push(draw(+i)+1+b))}return[...new Set(o)]};
const visOf=l=>{const n=l.filter(x=>HID.has(x)).length;return n===0?'true':n===l.length?'false':'mixed'};
const visUi=()=>{$('hid').hidden=!HID.size&&!PAST.length;$('hidn').textContent=ONLY?ONLY+' only':`${HID.size} hidden`;$('undo').disabled=!PAST.length;$('showall').disabled=!HID.size;$('hidem').setAttribute('aria-pressed',hideOn);
  $$('[data-vis]').forEach(b=>{const v=visOf(labs(b.dataset.vis,b.dataset.vh));if(b.dataset.nm)b.textContent=(v==='false'?'Show ':'Hide ')+b.dataset.nm;else b.setAttribute('aria-pressed',v)})};
const reHide=()=>{holes();paint();shape3();visUi()};
const past=()=>{PAST.push([...HID]);if(PAST.length>100)PAST.shift()};
const setHid=(l,v)=>{past();ONLY='';l.forEach(x=>v?HID.add(x):HID.delete(x));reHide()};
const only=(ids,h)=>{const keep=new Set(labs(ids,h));past();HID.clear();[...labs('cx','B'),...labs('dp','B')].forEach(x=>keep.has(x)||HID.add(x));S.hemi='B';ONLY=ids[0]==='n'?ONT[ids.slice(1)].n:RG[draw(+ids)].s;focusOn(keep);ui();reHide()};
const eyes=(ids,n)=>`<span class="eyes">${['L','R'].map(h=>`<button data-vis="${ids}" data-vh="${h}" aria-pressed="${visOf(labs(ids,h))}" aria-label="Show ${esc(n)}, ${h==='L'?'left':'right'}">${h}</button>`).join('')}</span>`;
const hideB=(ids,h,n)=>`<button data-vis="${ids}" data-vh="${h}" data-nm="${esc(n)}">${visOf(labs(ids,h))==='false'?'Show':'Hide'} ${esc(n)}</button><button data-only="${ids}" data-oh="${h}">Show only ${esc(n)}</button>`;

const tag=(r,a='')=>r.src==='jul'?'':a+SRC[r.src].n;

/* ---------- slices ---------- */
const PL=$$('.pl canvas').map(c=>({c,ax:+c.dataset.p,off:document.createElement('canvas')}));
const UV={2:[0,1],1:[0,2],0:[1,2]};
const flip=ax=>ax!==0;
const zoom={k:1,at:null,free:false};
const slices=()=>{const v=S.xyz.map((c,k)=>Math.max(0,Math.min(DIM[k]-1,Math.round(c-ORG[k]))));const LB=S.ly&&!S.tract?LD[S.ly]:null,LC=LB?[0,...LN[S.ly].map((_,i)=>lyC(i))]:null,tr=tk();let pmK=null;if(RG[S.sel].parent!=null&&S.syn==null&&!S.tract&&!LB){const r=RG[S.sel];pmK=(r.kids.length?r.kids:[r.id]).map(i=>pmeta[i+S.h]).filter(Boolean);if(!pmK.length)pmK=null}
  const sd=draw(S.sel)+1+(S.h==='R'?HB:0),ov=S.ov/100;
  PL.forEach(o=>{const [a,b]=UV[o.ax],W=DIM[a],H=DIM[b],im=new ImageData(W,H),d=im.data,p=[0,0,0];p[o.ax]=v[o.ax];const fl=flip(o.ax);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){p[a]=fl?W-1-x:x;p[b]=H-1-y;const i=vox(p[0],p[1],p[2]),t=D.t1[i];let r=t,g=t,bl=t;
      if(tr){const q=trAt(tr,p[0]>>1,p[1]>>1,p[2]>>1);if(q>2){const c=ramp(q/90),w=.35+.65*ov;r+=(c[0]-r)*w;g+=(c[1]-g)*w;bl+=(c[2]-bl)*w}}
      else if(LB){const l=LB[i];if(l){const c=LC[l],s=.55+t/460;r+=(c[0]*s-r)*ov;g+=(c[1]*s-g)*ov;bl+=(c[2]*s-bl)*ov}}
      else if(pmK){let q=0;for(const [f,x0,y0,z0,A,B,C] of pmK){const i0=(p[0]>>1)-x0,j0=(p[1]>>1)-y0,k0=(p[2]>>1)-z0;if(i0>=0&&j0>=0&&k0>=0&&i0<A&&j0<B&&k0<C)q=Math.max(q,D.pmaps[f+i0+A*(j0+B*k0)])}
        if(q>2){const c=ramp(q/90),w=.35+.65*ov;r+=(c[0]-r)*w;g+=(c[1]-g)*w;bl+=(c[2]-bl)*w}}
      else{const l=D.labels[i];if(l&&LUT[l*4+3]){const w=l===sd&&S.syn==null?Math.max(ov,.6*(ov>0)):ov;const s=.55+t/460;r+=(LUT[l*4]*s-r)*w;g+=(LUT[l*4+1]*s-g)*w;bl+=(LUT[l*4+2]*s-bl)*w}}
      const k=(y*W+x)*4;d[k]=r;d[k+1]=g;d[k+2]=bl;d[k+3]=255}
    o.off.width=W;o.off.height=H;o.off.getContext('2d').putImageData(im,0,0);
    const c=o.c,q=Math.min(2,devicePixelRatio||1),cw=c.clientWidth,ch=c.clientHeight;if(!cw)return;c.width=cw*q;c.height=ch*q;const g=c.getContext('2d');g.scale(q,q);const big=S.big===o.ax,room=big?$('bar').offsetHeight:0,Z=big?zoom.k:1,s=Math.min(cw/W,(ch-room)/H)*.98*Z;let ox=(cw-W*s)/2,oy=(ch-room-H*s)/2;if(big&&zoom.at){const u=zoom.at[a]-ORG[a];ox=cw/2-((fl?W-1-u:u)+.5)*s;oy=(ch-room)/2-(H-1-(zoom.at[b]-ORG[b])+.5)*s}o.t={s,ox,oy,W,H,a,b,fl};
    g.imageSmoothingQuality='high';g.drawImage(o.off,ox,oy,W*s,H*s);const X=ox+((fl?W-1-v[a]:v[a])+.5)*s,Y=oy+(H-1-v[b]+.5)*s;g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=1;g.beginPath();for(const [x1,y1,x2,y2] of [[X,oy,X,Y-6],[X,Y+6,X,oy+H*s],[ox,Y,X-6,Y],[X+6,Y,ox+W*s,Y]]){g.moveTo(x1,y1);g.lineTo(x2,y2)}g.stroke();
    const e=c.parentNode;e.querySelector('.n').textContent=`${['Sagittal x','Coronal y','Axial z'][o.ax]} ${S.xyz[o.ax]}`;if(o.ax){e.querySelector('.a').textContent=fl?'R':'L';e.querySelector('.b').textContent=fl?'L':'R'}});if(S.big!=null)bigUi()};
const goTo=p=>{S.xyz=p.map((c,k)=>Math.max(ORG[k],Math.min(ORG[k]+DIM[k]-1,Math.round(c))));slices();here();need()};
let raf=0;PL.forEach(o=>{const at=e=>{const b=o.c.getBoundingClientRect(),t=o.t;let x=Math.floor((e.clientX-b.left-t.ox)/t.s),y=Math.floor((e.clientY-b.top-t.oy)/t.s);if(t.fl)x=t.W-1-x;const p=[...S.xyz];p[t.a]=x+ORG[t.a];p[t.b]=t.H-1-y+ORG[t.b];return p},mv=e=>{const p=at(e);cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>goTo(p))},big=()=>S.big===o.ax,pts=new Map();let moved=0;
  /* small slices: drag the crosshair. Full screen: drag the picture, click for the crosshair, pinch to zoom */
  o.c.addEventListener('pointerdown',e=>{o.c.setPointerCapture(e.pointerId);if(!big()){mv(e);return}if(!pts.size)moved=0;else moved=99;pts.set(e.pointerId,[e.clientX,e.clientY])});
  o.c.addEventListener('pointermove',e=>{if(!big()){if(e.buttons)mv(e);return}const p=pts.get(e.pointerId);if(!p)return;const n=[e.clientX,e.clientY],q=[...pts].find(([id])=>id!==e.pointerId)?.[1];moved=Math.max(moved,Math.hypot(n[0]-p[0],n[1]-p[1]));if(moved<5)return;
    const f=q?2:1;panBy(o,(n[0]-p[0])/f,(n[1]-p[1])/f);if(q){const d0=Math.hypot(p[0]-q[0],p[1]-q[1]),d1=Math.hypot(n[0]-q[0],n[1]-q[1]);if(d0>0)zoomTo(o,zoom.k*d1/d0,(n[0]+q[0])/2,(n[1]+q[1])/2)}pts.set(e.pointerId,n);o.c.style.cursor='grabbing';redraw()});
  for(const t of ['pointerup','pointercancel'])o.c.addEventListener(t,e=>{const had=pts.delete(e.pointerId);if(!pts.size)o.c.style.cursor='';if(had&&t==='pointerup'&&!pts.size&&moved<5&&e.button===0){zoom.free=false;mv(e)}});
  o.c.addEventListener('wheel',e=>{e.preventDefault();if(e.ctrlKey){if(big()){zoomTo(o,zoom.k*Math.exp(-Math.max(-60,Math.min(60,e.deltaY))/150),e.clientX,e.clientY);redraw()}return}step(o.ax,e.deltaY<0?1:-1)},{passive:false});
  o.c.addEventListener('dblclick',()=>S.big==null&&setBig(o.ax));
  o.c.addEventListener('pointermove',e=>{const t2=$('tip2');if(e.buttons||e.pointerType!=='mouse'||S.big==null){t2.style.display='none';return}const n=nameAt(at(e));t2.style.display=n?'block':'none';t2.textContent=n;t2.style.left=Math.min(e.clientX+16,innerWidth-t2.offsetWidth-8)+'px';t2.style.top=Math.max(4,e.clientY-34)+'px'});o.c.addEventListener('pointerleave',()=>$('tip2').style.display='none')});
/* one slice over the whole screen */
const step=(ax,n)=>{const p=[...S.xyz];p[ax]+=n;goTo(p)};
const nameAt=p=>{if(p.some((c,k)=>c<ORG[k]||c>=ORG[k]+DIM[k]))return'';if(S.ly&&!S.tract)return lyAt(S.ly,p)||'';const l=D.labels[vox(...p.map((c,k)=>c-ORG[k]))],q=S.tract?trAt(tk(),...p.map((c,k)=>(c-ORG[k])>>1)):0;return[l?`${RG[l%HB-1].s} ${l>=HB?'right':'left'}`:'',q?`${TX[S.tract].n}${TD[tk()].p?' '+q+'%':''}`:''].filter(Boolean).join(' · ')};
const bigUi=()=>{const ax=S.big,i=$('pos');$$('#plane button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===ax));i.min=ORG[ax];i.max=ORG[ax]+DIM[ax]-1;i.value=S.xyz[ax];$('under').textContent=nameAt(S.xyz)||'No area here';$('under').disabled=!!(S.ly&&!S.tract)||!D.labels[vox(...S.xyz.map((c,k)=>c-ORG[k]))];$('zoom').children[0].disabled=zoom.k===1;$('zoom').children[1].disabled=zoom.k>=8;$('zoom').children[2].disabled=zoom.k===1&&!zoom.at};
const setZoom=n=>{if(!n){zoom.k=1;zoom.at=null;zoom.free=false}else{zoom.k=Math.max(1,Math.min(8,zoom.k*(n>0?1.5:1/1.5)));if(zoom.k<1.05){zoom.k=1;zoom.at=null;zoom.free=false}else if(!zoom.free)zoom.at=[...S.xyz]}slices()};
let raf2=0;const redraw=()=>{cancelAnimationFrame(raf2);raf2=requestAnimationFrame(slices)};
/* o.t can be a frame old while dragging, so its scale is rebuilt from the zoom it was drawn at */
const mid3=()=>zoom.at||(zoom.at=ORG.map((g,k)=>g+(DIM[k]-1)/2)),scaleOf=o=>Math.min(o.c.clientWidth/o.t.W,(o.c.clientHeight-$('bar').offsetHeight)/o.t.H)*.98*zoom.k;
const keep=()=>{zoom.at=zoom.at.map((c,k)=>Math.max(ORG[k],Math.min(ORG[k]+DIM[k]-1,c)));zoom.free=true};
const panBy=(o,dx,dy)=>{const m=mid3(),s=scaleOf(o),{a,b,fl}=o.t;m[a]-=(fl?-1:1)*dx/s;m[b]+=dy/s;keep()};
const zoomTo=(o,k,x,y)=>{const m=mid3(),r=o.c.getBoundingClientRect(),{a,b,fl}=o.t,X=(x-r.left-o.c.clientWidth/2)*(fl?-1:1),Y=y-r.top-(o.c.clientHeight-$('bar').offsetHeight)/2,s0=scaleOf(o);zoom.k=Math.max(1,Math.min(8,k));const s1=scaleOf(o);m[a]+=X/s0-X/s1;m[b]-=Y/s0-Y/s1;keep()};
let back=null;const setBig=ax=>{const was=S.big;S.big=ax;if(was==null&&ax!=null)back=document.activeElement;$('bar').hidden=ax==null;$('tip2').style.display='none';PL.forEach(o=>o.c.parentNode.classList.toggle('big',o.ax===ax));document.body.style.overflow=ax==null?'':'hidden';zoom.free=false;zoom.at=zoom.k>1&&ax!=null?[...S.xyz]:null;
  if(ax==null){zoom.k=1;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});back?.focus?.()}else if(was==null){document.documentElement.requestFullscreen?.().catch(()=>{});$('shut').focus()}slices()};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&S.big!=null)setBig(null)});
$('plane').onclick=e=>{const b=e.target.closest('button');if(b)setBig(+b.dataset.v)};$('pos').oninput=e=>step(S.big,e.target.value-S.xyz[S.big]);$('shut').onclick=()=>setBig(null);$('zoom').onclick=e=>{const b=e.target.closest('button');if(b)setZoom(+b.dataset.z)};
$('under').onclick=()=>{const l=D.labels[vox(...S.xyz.map((c,k)=>c-ORG[k]))];if(!l)return;setBig(null);S.syn=S.tract=null;select(l%HB-1,l>=HB?'R':'L',S.xyz)};
document.addEventListener('keydown',e=>{if(S.big==null)return;const n={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:5,PageDown:-5}[e.key];if(e.key==='Escape')setBig(null);else if(e.key==='+'||e.key==='=')setZoom(1);else if(e.key==='-')setZoom(-1);else if(n&&e.target.id!=='pos')step(S.big,n);else return;e.preventDefault()});
addEventListener('resize',()=>S.big!=null&&slices());
const here=()=>{['mx','my','mz'].forEach((i,k)=>$(i).value=S.xyz[k]);const v=S.xyz.map((c,k)=>c-ORG[k]),l=D.labels[vox(...v)],P=probAt(S.xyz);
  $('prob').innerHTML=(l?`<p>Combined map: <strong>${esc(RG[l%HB-1].s)} ${l>=HB?'right':'left'}</strong>${tag(RG[l%HB-1],'<br>From ')}</p>`:'<p>No area labelled at this voxel.</p>')+(P.slice(0,7).map(([i,h,q])=>`<button class="p" data-r="${i}" data-h="${h}"><span>${esc(RG[i].s)} ${h}${i>=NJ?' *':''}</span><em>${q}%</em><i><b style="width:${q}%"></b></i></button>`).join('')||'<p>No area with a probability map reaches 1% here.</p>')+(P.slice(0,7).some(x=>x[0]>=NJ)?'<p>* Not Julich-Brain: probabilities come from another atlas and sample.</p>':'')
  +(T=>T.length?`<div class="o"><p><b>Tracts here</b></p>${T.slice(0,8).map(([k,q])=>`<button class="p" data-t="${k}"><span>${esc(tname(k))}</span><em>${TD[k].p?q+'%':'yes'}</em></button>`).join('')}</div>`:'')(tractsAt(S.xyz))
  +(O=>O.length?`<div class="o"><p><b>In other atlases</b></p>${O.map(([k,n])=>`<p>${esc(LY[k].n)}: ${esc(n)}</p>`).join('')}</div>`:'')(Object.keys(LD).map(k=>[k,lyAt(k,S.xyz)]).filter(x=>x[1]))};

/* ---------- text ---------- */
const ref=(p)=>{const r=self.REFS[p];return`<li>${esc(r[0])}${r[1]>1?' et al.':'.'} ${esc(r[3])} <em>${esc(r[4])}</em> ${r[2]}. <a href="${r[5]?'https://doi.org/'+esc(encodeURI(r[5])):'https://pubmed.ncbi.nlm.nih.gov/'+p+'/'}">${r[5]?'doi':'PubMed'}</a></li>`};
const bar=(n,w,v,at='')=>`<${at?'button '+at:'div'}><span title="${esc(n)}">${esc(n)}</span><i><b style="width:${Math.max(0,Math.min(100,w))}%"></b></i><em>${v}</em></${at?'button':'div'}>`;
const top=(seed,fn)=>conn.map(([i,h],k)=>[i,h,fn(seed,k),k]).filter(x=>x[3]!==seed&&x[2]!=null&&x[2]>0&&!/GapMap/.test(RG[x[0]].name)).sort((a,b)=>b[2]-a[2]).slice(0,10);
const chip=(i,h)=>`<button data-r="${i}" data-h="${h}">${esc(RG[i].s)}</button>`;
const areaT=()=>{const r=RG[S.sel],g=r.g,q=r[S.h],o=S.h==='L'?'R':'L',par=r.parent!=null?RG[r.parent]:null,seed=cix[draw(r.id)+S.h],side=S.h==='L'?'left':'right';
  const note=self.NOTES[r.s]||(par&&self.NOTES[par.s])||'',syn=self.SYNDROMES.map((s,i)=>[s,i]).filter(([s])=>s.r.some(m=>by[m]===r||by[m]===par||r.kids.includes(by[m]?.id)));
  const ext=r.src!=='jul',V=x=>x.full??x.vol??x.evol,vol=V(q),ov=V(r[o]),as=(V(r.L)-V(r.R))/(V(r.L)+V(r.R))*200;
  const fc=seed!=null?top(seed,FC):[],sc=seed!=null?top(seed,SC):[],pt=q.com||q.peak;
  let t=`<h2>${esc(r.s)}</h2><p class="sub">${esc(r.name)}, ${side}</p><p class="crumb">${upOf(home[draw(r.id)]).slice(1).map(k=>`<button data-node="${k}">${esc(ONT[k].n)}</button>`).join('<span>›</span>')}</p><div class="chips"><button data-side="L" aria-pressed="${S.h==='L'}">Left</button><button data-side="R" aria-pressed="${S.h==='R'}">Right</button><button data-go="${q.at||q.peak}">Centre slices</button>${r.surf||r.parent!=null&&RG[r.parent].surf?'':'<button data-glass="1">See through cortex</button>'}${drawn(draw(r.id))?hideB(draw(r.id),S.h,par?par.s:'this'):''}</div>`;
  if(ext)t+=`<p class="src"><strong>Not from Julich-Brain.</strong> ${esc(SRC[r.src].d)}${q.vol<q.full*.9?` Julich-Brain labels take precedence, so only ${q.vol} of its ${q.full} mm³ are drawn here.`:''}</p>`;
  t+=`<p><span class="key">${esc(g.sys)}.</span> ${esc(note)}</p>`;
  if(par)t+=`<p class="sub">Subdivision with its own probability map. The combined map draws it as ${esc(par.s)}, which is what the 3D view highlights; the slices show the probability map of this part.</p>`;
  if(r.kids.length)t+=`<p class="sub">Subdivisions with their own probability maps:</p><div class="chips">${r.kids.map(i=>chip(i,S.h)).join('')}</div>`;
  t+=`<div class="facts"><div><b>${vol.toLocaleString('en')} mm³</b><span>${ext?(r.src==='hoc'?'inside the gap maps':'in the source atlas'):q.vol!=null?'in the combined map':'sum of probabilities'}, ${side}</span></div><div><b>${pt.map(Math.round).join(', ')}</b><span>MNI ${q.com?'centre of mass':'peak'}</span></div><div>${q.pmax?`<b>${Math.round(q.pmax*100)}%</b><span>peak overlap at ${q.peak.join(', ')}</span>`:ext?'<b>None</b><span>probability map: the source gives labels only</span>':`<b>${r.kids.length}</b><span>mapped parts</span>`}</div></div><p class="sub">Volume asymmetry (L−R)/mean: ${as>0?'+':''}${as.toFixed(0)}%; ${o==='L'?'left':'right'} ${ov.toLocaleString('en')} mm³.</p>`;
  const ck=Object.entries(EXT.check).find(([k])=>k.split(',').includes(r.s));if(ck){const c=ck[1][S.h],n=ck[0].split(',').join(' and ');t+=`<h3>Position in other atlases</h3><p>Centre of ${esc(n)} here: ${c.j.join(', ')}.</p><table><tr><th>Atlas</th><th>Centre (MNI)</th><th>Distance</th></tr>${c.alt.map(([a,x,d])=>`<tr><td>${esc(a)}</td><td>${x.join(', ')}</td><td>${d} mm</td></tr>`).join('')}</table><p class="sub">Julich-Brain, NextBrain and the Allen atlases come from post mortem brains, the others from MRI of living people. Definitions of the borders differ as well.</p>`}
  if(r.nb?.length)t+=`<h3>Neighbours in the map</h3><div class="chips">${r.nb.filter(i=>!RG[i].name.includes('GapMap')).map(i=>chip(i,S.h)).join('')}</div>`;
  t+=`<div class="clin"><h3>Clinical picture</h3><p>${esc(g.c)}</p><h3>Pathology</h3><p>${esc(g.x)}</p><h3>Examination and tests</h3><p>${esc(g.e)}</p>${syn.length?`<h3>Syndromes that include it</h3><div class="chips">${syn.map(([s,i])=>`<button data-syn="${i}">${esc(s.n)}</button>`).join('')}</div>`:''}</div>`;
  t+=`<h3>Anatomy and microstructure</h3><p>${esc(g.a)}</p><h3>Arterial supply</h3><p>${esc(g.v)}</p><h3>Connections</h3><p>${esc(g.k)}</p><h3>Physiology</h3><p>${esc(g.p)}</p><h3>Stimulation and surgery</h3><p>${esc(g.s)}</p><p class="sub">Text is written for the group “${esc(g.t)}” (${g.m.length} ${g.m.length>1?'maps':'map'}). Measurements are specific to this area.</p>`;
  {const ti=endsIn(draw(r.id),S.h);if(ti.length)t+=`<h3>Tracts that end here</h3><p class="sub">Share of the bundle's streamline ends${par?`, for ${esc(par.s)}`:''}, HCP-1065 atlas.</p><div class="bars">${ti.slice(0,8).map(([k,q])=>bar(TD[k].b.replace('_',' ')+(TD[k].h==='B'?'':' '+TD[k].h)+' · '+TX[TD[k].b].n,q,q+'%',`data-t="${k}"`)).join('')}</div>`}
  if(r.rec)for(const e of r.rec)t+=`<h3>Receptor fingerprint${r.rec.length>1?`: ${esc(e.w)}`:''}</h3><p class="sub">fmol/mg protein, mean ± SD, autoradiography. Bar length is the share of the highest value among measured areas.</p><div class="bars">${e.r.map((n,k)=>bar(RN[n]||n,e.m[k]/Math.max(recMax[n],e.m[k])*100,`${Math.round(e.m[k])}${e.s?.[k]!=null?` ± ${Math.round(e.s[k])}`:''}`)).join('')}</div><p class="sub"><a href="${esc(e.u)}">EBRAINS dataset</a></p>`;
  if(r.cell){const c=r.cell,m=Math.max(...c.m);t+=`<h3>Cell density by layer</h3><p class="sub">Segmented cell bodies per 0.1 mm³, mean ± SD over ${c.n} cortical patches in BigBrain sections.</p><div class="bars">${c.l.map((l,k)=>bar('Layer '+l,c.m[k]/m*100,`${c.m[k].toFixed(0)} ± ${c.s[k].toFixed(0)}`)).join('')}</div>${c.u?`<p class="sub"><a href="${esc(c.u)}">EBRAINS dataset</a></p>`:''}`}
  if(ext)t+='<h3>Measured connectivity</h3><p>None. The connectivity, receptor and cell density data exist only for Julich-Brain areas.</p>';else{t+=`<h3>Strongest functional connections</h3><p class="sub">Resting-state correlation, mean of 200 Human Connectome Project subjects${par?`, for ${esc(par.s)}`:''}. Gap maps are left out.</p>`+(fc.length?`<div class="bars">${fc.map(([i,h,v])=>bar(`${RG[i].s} ${h}`,v/.8*100,'r '+v.toFixed(2),`data-r="${i}" data-h="${h}"`)).join('')}</div>`:'<p>No data for this structure.</p>');
  t+=`<h3>Strongest structural connections</h3><p class="sub">Streamline count, same subjects. Bars are logarithmic.</p>`+(sc.length?`<div class="bars">${sc.map(([i,h,v])=>bar(`${RG[i].s} ${h}`,Math.log10(1+v)/5*100,v>=100?Math.round(v).toLocaleString('en'):v.toFixed(1),`data-r="${i}" data-h="${h}"`)).join('')}</div>`:'<p>No streamlines were reconstructed for this small nucleus. That reflects tractography resolution, not absent wiring.</p>')}
  return t+`<h3>References</h3><ol>${[...new Set([...g.r,...SRC[r.src].r])].map(ref).join('')}</ol>`};
const hay=r=>r._h||(r._h=[r.name,r.s,SRC[r.src].n,ALIAS[r.s],self.NOTES[r.s],r.g.t,r.g.sys,...'akpxcevs'.split('').map(k=>r.g[k]),...self.SYNDROMES.filter(s=>s.r.some(m=>by[m]===r)).map(s=>s.n)].join(' ').toLowerCase());
const rowR=r=>`<div class="rw"><button class="row" data-r="${r.id}" aria-pressed="${r.id===S.sel}"><i style="background:${r.rgb}"></i><span><strong>${esc(r.s)}</strong><small>${esc(r.g.t)}${tag(r,' · ')}</small></span></button>${drawn(r.id)?eyes(r.id,r.s):''}</div>`;
const words=()=>S.q.toLowerCase().split(/\s+/).filter(Boolean);
const find=()=>{const w=words();if(!w.length)return[];const sc=r=>{const s=r.s.toLowerCase(),n=(r.name+' '+(ALIAS[r.s]||'')).toLowerCase(),q=w.join(' ');return s===q?0:s.startsWith(q)?1:w.every(x=>n.includes(x))?2:w.every(x=>r.g.t.toLowerCase().includes(x))?3:4};return RG.filter(r=>!r.name.includes('GapMap')&&w.every(x=>hay(r).includes(x))).sort((a,b)=>sc(a)-sc(b))};
const findS=()=>{const w=words();return self.SYNDROMES.map((s,i)=>[s,i]).filter(([s])=>w.every(x=>(s.n+' '+s.d+' '+s.g+' '+s.r.join(' ')).toLowerCase().includes(x)))};
const listT=()=>{const f=find(),w=words(),cats=S.q?ONT.filter(o=>w.every(x=>o.n.toLowerCase().includes(x))):[];if(S.q){const s=findS(),tt=findT();return(cats.length?`<h3 style="margin-top:0">Categories</h3><p class="sub">Double-click one to see only its structures.</p>${cats.map(o=>nodeT(o.k)).join('')}`:'')+(tt.length?`<h3 style="margin-top:0">Tracts</h3>${tt.map(rowT).join('')}`:'')+(s.length?`<h3 style="margin-top:0">Syndromes and targets</h3>${s.map(([x,i])=>rowS(x,i)).join('')}`:'')+`<h3>${f.length} area${f.length===1?'':'s'} match “${esc(S.q)}”</h3>`+f.map(rowR).join('')}
  return`<h3 style="margin-top:0">Structures</h3><p class="sub">Click a category to open it. <strong>Double-click to see only its structures.</strong> L and R switch a category or structure off and on, on that side.</p>${ONT[0].kids.map(nodeT).join('')}<h3>${esc(ONT[SYSN].n)}</h3><p class="sub">The same structures, grouped by clinical system. One structure can appear in several.</p>${ONT[SYSN].kids.map(nodeT).join('')}`};
const OPEN=new Set();
const nodeT=k=>{const o=ONT[k];return`<div class="grp"><details data-k="${k}" ${OPEN.has(k)?'open':''}><summary data-n="${k}">${esc(o.n)} (${o.ids.length})</summary><div class="in">${o.kids.map(nodeT).join('')}${o.own.map(i=>rowR(RG[i])+RG[i].kids.map(j=>rowR(RG[j])).join('')).join('')}</div></details>${eyes('n'+k,o.n)}</div>`};
const rowS=(s,i)=>`<button class="row" data-syn="${i}" aria-pressed="${S.syn===i}"><span><strong>${esc(s.n)}</strong><small>${esc(s.d)}</small></span></button>`;
const rowT=b=>`<button class="row" data-t="${b}" aria-pressed="${S.tract===b}"><span><strong>${esc(TX[b].n)}</strong><small>${esc(TX[b].f)}</small></span></button>`;
const findT=()=>{const w=words();return TK.filter(b=>w.every(x=>(b.replace('_',' ')+' tract '+Object.values(TX[b]).join(' ')).toLowerCase().includes(x)))};
const tractT=()=>{let t='';if(S.tract){const b=S.tract,x=TX[b],k=tk(),d=TD[k],sy=self.SYNDROMES.map((s,i)=>[s,i]).filter(([s])=>self.SYN_TRACTS[s.n]?.includes(b));
    t=`<h2>${esc(x.n)}</h2><p class="sub">${esc(x.g)}${d.h==='B'?', midline':d.h==='L'?', left':', right'} · ${esc(b.replace('_',' '))}</p><div class="chips">${d.h==='B'?'':`<button data-side="L" aria-pressed="${S.h==='L'}">Left</button><button data-side="R" aria-pressed="${S.h==='R'}">Right</button>`}<button data-go="${mid(k)}">Centre slices</button><button data-clear="1">Hide tract</button></div>
    <p>${esc(x.f)}</p><div class="facts"><div><b>${d.len} mm</b><span>median streamline length</span></div><div><b>${(d.vol/1000).toFixed(1)} cm³</b><span>${d.p?'in at least half of the subjects':'outline of the average bundle'}</span></div><div><b>${d.n.toLocaleString('en')}</b><span>streamlines in the source, ${d.s[1]} drawn</span></div></div>
    <div class="clin"><h3>Lesion</h3><p>${esc(x.c)}</p><h3>Examination and imaging</h3><p>${esc(x.e)}</p><h3>Surgery and stimulation</h3><p>${esc(x.s)}</p>${sy.length?`<h3>Syndromes that involve it</h3><div class="chips">${sy.map(([s,i])=>`<button data-syn="${i}">${esc(s.n)}</button>`).join('')}</div>`:''}</div>
    <h3>Course</h3><p>${esc(x.a)}</p><h3>Where its streamlines end</h3><p class="sub">Share of streamlines with an end within 4 mm of the area, calculated for this page. Tracking stops at the grey–white border, so read this as a neighbourhood, not as proof of a synapse.</p>${d.e.length?`<div class="bars">${d.e.map(([i,h,q])=>bar(`${RG[i].s} ${h}`,q,q+'%',`data-r="${i}" data-h="${h}"`)).join('')}</div>`:'<p>No area receives 2% or more of the ends.</p>'}
    <p class="sub">${d.p?'Slices show the share of 1,065 people in whom the tract passes through each point.':'The source gives no population probability for this bundle, so slices show the outline of the average bundle.'}</p><h3>References</h3><ol>${[...new Set([...x.r,35995773,29116093])].map(ref).join('')}</ol><h3>All tracts</h3>`}
  else t='<p>Pick a tract to draw its streamlines, light up the areas where it ends and map it on the slices. Bundles come from diffusion MRI of 1,065 young adults (HCP-1065 atlas).</p>';
  let g='';(S.q?findT():TK).forEach(b=>{if(TX[b].g!==g){g=TX[b].g;t+=`<h3>${esc(g)}</h3>`}t+=rowT(b)});return t};
const mid=k=>{const [f0,n]=TD[k].s,P=[];for(let s=0;s<n;s++){let v=[0,0,0];for(let j=0;j<=NP/2;j++)for(let m=0;m<3;m++)v[m]+=D.tr_lines[((f0+s)*NP+j)*3+m];P.push(v.map(x=>x/20))}const c=[0,1,2].map(m=>P.reduce((a,p)=>a+p[m],0)/n);return P.sort((a,b)=>a.reduce((s,x,m)=>s+(x-c[m])**2,0)-b.reduce((s,x,m)=>s+(x-c[m])**2,0))[0].map(Math.round)};
const synT=()=>{let t='';if(S.syn!=null){const s=self.SYNDROMES[S.syn];t=`<h2>${esc(s.n)}</h2><p class="sub">${{L:'Dominant (left) hemisphere',R:'Usually right hemisphere',B:'Either or both sides'}[s.h]}</p><p>${esc(s.d)}</p><div class="chips">${s.r.map(m=>by[m]).filter(Boolean).map(r=>chip(r.id,s.h==='R'?'R':'L')).join('')}<button data-clear="1">Clear highlight</button></div>${(T=>T?`<h3>Tracts involved</h3><div class="chips">${T.map(b=>`<button data-t="${b}">${esc(TX[b].n)}</button>`).join('')}</div>`:'')(self.SYN_TRACTS[s.n])}<ol>${s.p.map(ref).join('')}</ol><h3>All syndromes and targets</h3>`}else t='<p>Pick a syndrome, stage or stimulation target to light up the areas involved. Sites are approximate and drawn on a group map.</p>';
  let g='';findS().forEach(([s,i])=>{if(s.g!==g){g=s.g;t+=`<h3>${esc(g)}</h3>`}t+=rowS(s,i)});return t};
const csv=()=>['id,area,full_name,source,group,system,hemisphere,drawn_volume_mm3,source_volume_mm3,com_x,com_y,com_z,peak_prob,peak_x,peak_y,peak_z',...RG.flatMap(r=>['L','R'].map(h=>{const q=r[h];return[r.id,r.s,r.name,SRC[r.src].n,r.g.t,r.g.sys,h,q.vol??'',q.full??'',...(q.com||['','','']),q.pmax??'',...(q.peak||['','',''])].map(v=>/[",]/.test(v)?`"${String(v).replace(/"/g,'""')}"`:v).join(',')}))].join('\n');
const csvT=()=>['tract,name,class,side,median_length_mm,volume_mm3,volume_type,n_streamlines,end_area,end_area_side,end_share_percent',...Object.entries(TD).flatMap(([k,d])=>(d.e.length?d.e:[['','','']]).map(e=>[k,TX[d.b].n,TX[d.b].g,d.h,d.len,d.vol,d.p?'p>=0.5':'average bundle outline',d.n,e[0]===''?'':RG[e[0]].s,e[1],e[2]].map(v=>/[",]/.test(v)?`"${String(v).replace(/"/g,'""')}"`:v).join(',')))].join('\n');
const aboutT=()=>`<h2>Sources and limits</h2>
<h3>Not for clinical decisions</h3><p>This is a reference and teaching tool. The maps are averages of ten post mortem brains in template space. The structures added from other atlases are group maps from MRI or from the histology of one to five brains. None of them locate an area in an individual patient, and they must not guide surgery or electrode placement.</p>
<h3>What is measured</h3><p>Maps: Julich-Brain Cytoarchitectonic Atlas v3.1, the newest version listed by EBRAINS on 22 December 2026 (<a href="https://doi.org/10.25493/KNSN-XB4">10.25493/KNSN-XB4</a>). Probability maps are shown at 2 mm in whole percent; labels and the MNI 152 ICBM 2009c asymmetric T1 at 1 mm. Volumes, centres, peaks and neighbours are calculated from those files.</p>
<p>Connectivity: 200 Human Connectome Project subjects parcellated with v3.1 (<a href="https://doi.org/10.25493/3PMM-FPW">10.25493/3PMM-FPW</a>). Receptors: autoradiography for ${RG.filter(r=>r.rec).length} areas. Cell density: BigBrain patches for ${RG.filter(r=>r.cell).length} areas. Areas without measurements show none.</p>
<h3>What fills the gaps</h3><p>Where Julich-Brain has no map, structures come from the atlases below. They rest on different methods, people and definitions, so they are tagged everywhere. Julich-Brain labels are never overwritten, only its gap maps and empty voxels.</p><table><tr><th>Atlas</th><th>Used for</th><th>Licence</th></tr>${Object.entries(SRC).filter(([k])=>k!=='jul').map(([k,s])=>`<tr><td><a href="${s.u}">${esc(s.n)}</a></td><td>${esc(s.w)} (${EXT.regions.filter(r=>r.src===k).length})</td><td>${s.lic}</td></tr>`).join('')}</table>
<p>SUIT, Harvard AAN and Harvard-Oxford cortex were moved from the FSL template (MNI152NLin6Asym) to the Julich-Brain template with the TemplateFlow transform; without it they would sit about 2 mm off. The FreeSurfer brainstem and NextBrain files are already in the template of Julich-Brain. The Allen maps were registered to FSL space by the Allen Institute and moved here in the same way.</p>
<p>NextBrain maps one side only. The other side is its mirror image, so left–right differences of these nuclei mean nothing. Nuclei of a few cubic millimetres sit on a 1 mm grid: trust their neighbourhood, not their outline. SuVe is too small for a 3D shape and is drawn as a ball of its volume. Two leftover pieces of cortex (Supracalcarine left, Pars triangularis right) appear only on the slices. The brain surface of NextBrain lies a few millimetres outside that of the template; pontine nuclei, middle peduncle and reticular formation were trimmed to brain tissue.</p>
<h3>Whole atlases you can switch to</h3><p>“Slice atlas” replaces the combined map on the slices with one complete atlas, for comparison. The box beside the slices also names the structure each of them gives at the crosshair.</p><table><tr><th>Atlas</th><th>Licence</th></tr>${Object.values(LY).map(l=>`<tr><td><a href="${l.u}">${esc(l.n)}</a></td><td>${l.lic}</td></tr>`).join('')}</table>
<h3>Tracts</h3><p>${Object.keys(TD).length} bundles from the <a href="https://brain.labsolver.org/hcp_trk_atlas.html">HCP-1065 population tract atlas</a> (CC BY-SA 4.0), built from diffusion MRI of the Human Connectome Project. ${Object.values(TD).filter(d=>d.p).length} have a population probability; the others show the outline of the average bundle. A sample of up to ${Math.max(...Object.values(TD).map(d=>d.s[1]))} streamlines per bundle is drawn. The atlas is in the older ICBM 2009a version of the template, which differs slightly from the 2009c version used here.</p><p>Tractography shows likely paths of water diffusion. It cannot show direction or synapses, misses sharply curving fibres and invents some false ones where bundles cross. It must not replace tractography of the individual patient.</p>
<h3>Midbrain positions disagree</h3><p>The subthalamic nucleus of Julich-Brain lies 1–2 mm from its position in two other histology atlases (NextBrain, Allen v2), but 2–3 mm from three MRI atlases and 3–4 mm from the Allen basal ganglia atlas. All of them place it higher. For the red nucleus every atlas differs from Julich-Brain, by 3–5 mm. This is more than half the width of either nucleus, so do not take electrode coordinates from here. Some midbrain nuclei are partly covered by Julich-Brain labels. The pages of these nuclei list the positions side by side.</p>
<h3>What is written</h3><p>Anatomical, physiological, pathological and clinical text was drafted by Claude, an AI model, for ${self.GROUPS.length} groups of areas and ${TK.length} tract types and has not been reviewed by a clinician. All ${Object.keys(self.REFS).length} references exist in PubMed; they support key statements, not every sentence. Check any statement against its source before teaching or citing it.</p>
<h3>Known gaps</h3><p>Too small or too uncertain to draw: oculomotor, trochlear and Edinger-Westphal nuclei, nucleus ambiguus, mesencephalic trigeminal nucleus, area postrema and the respiratory nuclei. The NextBrain layer marks the position of some of them. The spinal cord and the trochlear, abducens and lower cranial nerves are not included. Cortex added from Harvard-Oxford is gyral, not cytoarchitectonic. Connectivity, receptors and cell density exist for Julich-Brain areas only. Colours of structures without an official colour are assigned here.</p>
<p>The cortical surface is FreeSurfer fsaverage6 moved to MNI space with an affine transform, so surface and slice positions can differ by several millimetres. Deep nuclei are smoothed for display. Left is treated as the language-dominant side.</p>
<h3>Licence and citation</h3><p>Julich-Brain maps are licensed CC BY-NC-SA 4.0: non-commercial use, with attribution, under the same terms. The added atlases keep their own licences, listed above. The FreeSurfer files are redistributed under the <a href="vendor/FREESURFER_LICENSE.txt">FreeSurfer licence</a>. Tract data were provided in part by the Human Connectome Project, WU-Minn Consortium (Principal Investigators: David Van Essen and Kamil Ugurbil; 1U54MH091657), funded by the 16 NIH Institutes and Centers that support the NIH Blueprint for Neuroscience Research and by the McDonnell Center for Systems Neuroscience at Washington University. Please cite the atlases you use:</p><ol>${[32732281,...new Set([...Object.values(SRC).flatMap(s=>s.r),...Object.values(LY).flatMap(l=>l.r),35995773])].map(ref).join('')}</ol>
<h3>Data tables for R</h3><p>All areas with volumes, centres and peaks, and all tracts with the areas where they end.</p><button class="act" id="copy">Copy areas as CSV</button> <button class="act" id="copyt">Copy tracts and their end areas as CSV</button> <span class="sub" id="copied" role="status"></span>`;
const text=(keep)=>{const b=$('body'),st=b.scrollTop;b.innerHTML={area:areaT,list:listT,tract:tractT,syn:synT,about:aboutT}[S.tab]();b.scrollTop=keep?st:0;if(!keep&&S.tab!=='list'&&$('tabs').getBoundingClientRect().top<0)$('tabs').scrollIntoView();$$('#tabs button').forEach(t=>t.setAttribute('aria-selected',t.dataset.v===S.tab))};
const seedT=()=>cix[draw(S.sel)+S.h]==null?`<span>No connectivity data for ${esc(RG[S.sel].s)}. Pick a Julich-Brain area.</span>`:`<span>From ${esc(RG[draw(S.sel)].s)} ${S.h} (white)</span>`;
const legend=()=>{let t='';const R=(a,b)=>`<span>${a} <i class="ramp" style="background:linear-gradient(90deg,${[0,.28,.55,.78,1].map(x=>`rgb(${ramp(x).map(Math.round)})`)})"></i> ${b}</span>`;
  if(S.tract)t=`<span>${esc(tname(tk()))}</span><span><i style="background:#ff5a5a"></i>left–right</span><span><i style="background:#5aff5a"></i>front–back</span><span><i style="background:#5a5aff"></i>up–down</span><span><i style="background:rgb(${ACC})"></i>areas where it ends</span>`;
  else if(S.syn!=null)t=`<span><i style="background:rgb(${ACC})"></i>${esc(self.SYNDROMES[S.syn].n)}</span>`;
  else if(S.mode==='atlas')t=`<span><i style="background:rgb(${ACC})"></i>${esc(RG[draw(S.sel)].s)} ${S.h==='L'?'left':'right'}</span>`;
  else if(S.mode==='sys')t=SYS.map(s=>`<span><i style="background:${s[1]}"></i>${s[0]}</span>`).join('');
  else if(S.mode==='fc')t=seedT()+R('r 0','0.6');
  else if(S.mode==='sc')t=seedT()+R('0','10,000 streamlines');
  else{const n=S.mode.slice(4);t=`<span>${esc(RN[n]||n)}</span>`+R('0',Math.round(recMax[n])+' fmol/mg')+'<span>Dark grey: not measured</span>'}$('legend').innerHTML=t};
const paint=()=>{colours();paint3();slices();legend()};
const hash=()=>{try{history.replaceState(null,'',S.tract?'#t'+S.tract+'-'+S.h:'#r'+S.sel+S.h)}catch{}};
const select=(i,h,at,tab=true)=>{if(RG[i].name.includes('GapMap'))return;const lb=draw(i)+1+(h==='R'?HB:0);if(HID.has(lb)){past();HID.delete(lb);unFocus();holes();shape3();visUi()}S.sel=i;S.h=h;const q=RG[i][h];S.xyz=[...(at||q.at||q.peak)];if(!at&&S.hemi!=='B'&&S.hemi!==h){S.hemi=h;shape3();camTo()}if(tab)S.tab='area';ui();paint();here();text();hash()};
const pickTract=(k,h)=>{const d=TD[k],b=d?d.b:k;S.h=d&&d.h!=='B'?d.h:h||S.h;S.tract=b;S.syn=null;if(S.op>30||S.op<8)S.op=18;S.xyz=mid(tk());if(S.hemi!=='B'&&S.hemi!==S.h&&TD[tk()].h!=='B'){S.hemi=S.h;camTo()}S.tab='tract';ui();paint();shape3();here();text();hash()};
const pickSyn=i=>{S.tract=null;S.syn=i;const s=self.SYNDROMES[i],ss=[...synSet()].flatMap(i=>[i+1,i+1+HB]);if(ss.some(x=>HID.has(x))){past();ss.forEach(x=>HID.delete(x));unFocus();holes()}const h=s.h==='R'?'R':'L',r=by[s.r[0]];S.xyz=[...(r[h].at||r[h].peak)];if(s.r.some(m=>by[m]&&!by[m].surf&&!(by[m].parent!=null&&RG[by[m].parent].surf))){if(S.op>40)S.op=25}else S.op=100;S.tab='syn';ui();paint();shape3();here();text()};
const ui=()=>{for(const k of ['hemi','view'])$$(`#${k} button`).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S[k]));$('mode').value=S.mode;$('op').value=S.op;$('ov').value=S.ov;$('ly').value=S.ly};

$('mode').innerHTML=`<option value="atlas">Atlas colours</option><option value="sys">Functional system</option><optgroup label="From selected area"><option value="fc">Functional connectivity</option><option value="sc">Streamlines</option></optgroup><optgroup label="Receptor density">${REC.map(n=>`<option value="rec:${n}">${RN[n]||n}</option>`).join('')}</optgroup>`;
$('ly').innerHTML='<option value="">Combined map</option>'+Object.entries(LY).map(([k,l])=>`<option value="${k}">${esc(l.n)}</option>`).join('');
$('ly').onchange=async e=>{const k=e.target.value;if(k&&!LD[k]){try{await lyLoad()}catch(x){console.error(x);e.target.value=S.ly;$('legend').textContent='This atlas could not be loaded. Check the connection and try again.';return}}
  if(S.tract){S.tract=null;S.op=100;text()}S.ly=k;ui();if(k&&!lyAt(k,S.xyz))S.xyz=[...LY[k].at];paint();shape3();here()};
$('mode').onchange=e=>{if(S.tract){S.tract=null;S.op=100;ui();shape3();text()}S.mode=e.target.value;if(S.syn!=null){S.syn=null;text()}paint()};
for(const k of ['hemi','view'])$(k).onclick=e=>{const b=e.target.closest('button');if(!b)return;S[k]=b.dataset.v;if(k==='view'&&S.view==='med'&&S.hemi==='B')S.hemi=S.h;ui();shape3();camTo()};
$('op').oninput=e=>{S.op=+e.target.value;paint3();shape3()};$('ov').oninput=e=>{S.ov=+e.target.value;slices()};
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){S.tab=b.dataset.v;if(S.tab!=='list'&&S.q){S.q='';$('q').value=''}text()}};
const cursor3=()=>{$('gl').style.cursor=hideOn?'crosshair':ctl.mouseButtons.LEFT===THREE.MOUSE.PAN?'move':'grab'};
$('hidem').onclick=()=>{hideOn=!hideOn;cursor3();visUi()};
$('undo').onclick=()=>{const p=PAST.pop();if(!p)return;HID.clear();p.forEach(x=>HID.add(x));unFocus();reHide()};
$('showall').onclick=()=>{past();HID.clear();unFocus();reHide()};
$('hidn').onclick=()=>{$('tabs').querySelector('[data-v=list]').click();toTabs()};
/* a category: one click opens or closes it, two show only its structures */
{let last={};$('body').addEventListener('click',e=>{const s=e.target.closest('summary[data-n]');if(!s)return;const n=s.dataset.n;if(last.n===n&&e.timeStamp-last.t<450){e.preventDefault();s.parentNode.open=true;last={};only('n'+n,'B')}else last={n,t:e.timeStamp}});
$('body').addEventListener('toggle',e=>{const n=e.target.dataset?.k;if(n!=null)e.target.open?OPEN.add(+n):OPEN.delete(+n)},true)}
$('drag').onclick=e=>{const b=e.target.closest('button');if(b){dragMode(b.dataset.v);cursor3()}};dragMode('turn');
const toTabs=()=>{const r=$('tabs').getBoundingClientRect();if(r.top<0||r.top>innerHeight*.6)$('tabs').scrollIntoView({behavior:'smooth'})};
$('mni').onsubmit=e=>{e.preventDefault();const p=['mx','my','mz'].map(i=>parseFloat($(i).value));if(p.every(isFinite))goTo(p)};
$('q').oninput=e=>{S.q=e.target.value.trim();S.tab='list';text()};
$('q').onkeydown=e=>{if(e.key!=='Enter')return;const m=S.q.match(/^(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)$/);if(m){goTo(m.slice(1).map(Number));return}const f=find();if(S.q&&f.length){S.syn=S.tract=null;select(f[0].id,S.h)}};
const leave=()=>{if(S.tract){S.tract=null;S.op=RG[S.sel].surf?100:25}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.vis!=null){const l=labs(d.vis,d.vh);setHid(l,visOf(l)!=='false')}else if(d.node!=null){upOf(+d.node).forEach(k=>OPEN.add(k));S.q='';$('q').value='';S.tab='list';text();$('body').querySelector(`[data-n="${d.node}"]`)?.scrollIntoView({block:'center'})}else if(d.only!=null)only(d.only,d.oh);else if(d.big!=null)setBig(+d.big);else if(d.step)step(S.big,+d.step);else if(d.t!=null)pickTract(d.t);
  else if(d.r!=null){leave();S.syn=null;select(+d.r,d.h||S.h)}else if(d.syn!=null)pickSyn(+d.syn);else if(d.side&&S.tract)pickTract(S.tract,d.side);else if(d.side){S.syn=null;select(S.sel,d.side)}else if(d.go)goTo(d.go.split(',').map(Number));
  else if(d.glass){S.op=20;ui();paint3();shape3()}else if(d.clear){S.syn=S.tract=null;S.op=100;ui();paint();shape3();text()}
  else if(b.id==='copy')navigator.clipboard.writeText(csv()).then(()=>$('copied').textContent='Copied.',()=>$('copied').textContent='Copying was blocked by the browser.');
  else if(b.id==='copyt')navigator.clipboard.writeText(csvT()).then(()=>$('copied').textContent='Copied.',()=>$('copied').textContent='Copying was blocked by the browser.')});
addEventListener('claude:export',e=>e.detail.setRows('#body',RG.map(r=>({Area:r.s,Name:r.name,Group:r.g.t,'Left centre':(r.L.com||r.L.peak).join(', '),'Right centre':(r.R.com||r.R.peak).join(', '),Clinical:r.g.c}))));
const fromHash=()=>{const m=location.hash.match(/^#r(\d+)([LR])$/);if(m&&RG[m[1]]&&!RG[m[1]].name.includes('GapMap'))return[+m[1],m[2]]};
addEventListener('hashchange',()=>{const m=fromHash();if(m&&(m[0]!==S.sel||m[1]!==S.h)){S.syn=S.tract=null;select(...m)}});
addEventListener('hashchange',()=>{const m=tHash();if(m&&(m[0]!==S.tract||m[1]!==S.h))pickTract(...m)});const tHash=()=>{const m=location.hash.match(/^#t(\w+)-([LR])$/);if(m&&TX[m[1]])return[m[1],m[2]]};
const hot=self.claude?.hot;hot?.snapshot?.(save);
const start=d=>{if(d&&d.xyz&&RG[d.sel]){Object.assign(S,{tract:null},d,{big:null,ly:''});(S.hid||[]).forEach(x=>HID.add(x));holes()}else{const m=fromHash();if(m){[S.sel,S.h]=m;S.xyz=[...(RG[m[0]][m[1]].at||RG[m[0]][m[1]].peak)];}}
  $('q').value=S.q;ui();colours();paint3();shape3();const size=()=>{const e=$('v3'),w=e.clientWidth,h=e.clientHeight;if(!w||!h)return;ren.setPixelRatio(Math.min(2,devicePixelRatio||1));ren.setSize(w,h,false);const a=cam.aspect;cam.aspect=w/h;cam.updateProjectionMatrix();if(!size.f||Math.abs(a-cam.aspect)>.3)camTo();size.f=1;need();slices()};
  size();const ro=new ResizeObserver(size);ro.observe($('v3'));ro.observe($('sl'));legend();here();text();visUi();loop();{const m=tHash();if(m&&!d?.xyz)pickTract(...m)}$('load').remove();self.READY=true;setTimeout(()=>lyLoad().then(here,e=>console.warn(e.message)),400)};
hot?.ready?hot.ready(start):start(hot?.data)};
main().catch(e=>{console.error(e);const l=$('load');if(l){$('lt').textContent='The atlas could not start: '+e.message;$('lp').remove()}});
}
