/* 猫の立体モデル。造形の道具（sculpt、smin など）と毛の描き方の考え方は bird.js と同じ。
   体は1枚の皮で作り、21本の骨で動かす。骨の角度は毎フレーム、姿勢（座る、4本足、寝そべる…）を混ぜて決める。
   高さ1を座った猫1匹の背丈とし、足もとが原点、正面が +z。基本の形は4本足で立った姿。 */

/* ---- 毛色 ---- base=地の色 dark=しま back=背中 light=おなかと口元 ruff=首まわり
   kind: 0=しま 1=三毛 2=ハチワレ 3=無地。long=長毛。str=しまの濃さ */
const COAT={
  cha:{base:'#c67d3f',dark:'#934814',back:'#b2612a',light:'#eac79a',ruff:'#cf8a4c',nose:'#d98a78',eye:['#c3c25a','#7f9636'],rim:'#8a4a26',ear:'#c0793c',lid:'#bb7236',str:.72,kind:0,long:0,collar:1},
  kuro:{base:'#6d5b44',dark:'#120f0d',back:'#171311',light:'#d6c7a8',ruff:'#ab946c',nose:'#a2604c',eye:['#cfc98a','#8d9152'],rim:'#14100d',ear:'#4a3d30',lid:'#5d4c39',str:1,kind:0,long:1},
  // ここから下は「ねこレース」のあいての子（白、三毛、サバトラ、ハチワレ）
  shiro:{base:'#efebe3',dark:'#e6e0d6',back:'#ebe6dd',light:'#f6f3ed',ruff:'#f1ede5',nose:'#e79a96',eye:['#9cc9e6','#4c86b4'],rim:'#c79a90',ear:'#ece7de',lid:'#e6dfd4',str:0,kind:3,long:0},
  mike:{base:'#f1ece2',dark:'#2a2422',back:'#cf8038',light:'#f7f3eb',ruff:'#f1ece2',nose:'#e08f86',eye:['#d9b64a','#a87a22'],rim:'#6b4030',ear:'#c87a36',lid:'#d9b08a',str:1,kind:1,long:0},
  saba:{base:'#a2a3a2',dark:'#3a3b40',back:'#6b6c70',light:'#e9e7e1',ruff:'#b0b0ac',nose:'#c07d72',eye:['#b9cf6a','#6f9240'],rim:'#2c2c30',ear:'#8b8c8d',lid:'#8f908f',str:.95,kind:0,long:0},
  hachi:{base:'#25232a',dark:'#1a181d',back:'#1d1b21',light:'#f4f1ea',ruff:'#25232a',nose:'#d58a84',eye:['#d8c552','#9a8a28'],rim:'#121015',ear:'#25232a',lid:'#25232a',str:.2,kind:2,long:0}};

/* ---- 形 ---- */
const HC=V(0,.66,.37),J=[V(0,.4,-.28),V(0,.42,-.1),V(0,.43,.08),V(0,.5,.22)];           // 頭の中心と、背骨の関節（腰、胴、胸、首）
const LEG=[[1,.085,.13],[-1,.085,.13],[1,.1,-.3],[-1,.1,-.3]].map(([s,x,z])=>({s,x:s*x,z,top:.36,mid:z>0?.19:.2}));   // 前足2本、後ろ足2本
const headF=(x,y,z)=>{const ax=Math.abs(x);x-=HC.x;y-=HC.y;z-=HC.z;
  let d=ell(x,y,z,[0,.005,0],[.212,.182,.188]);d=smin(d,ell(ax,y,z,[.1,-.055,.045],[.112,.096,.12]),.06);
  d=smin(d,ell(ax,y,z,[.034,-.07,.166],[.05,.04,.045]),.045);d=smin(d,ell(x,y,z,[0,-.03,.165],[.036,.05,.045]),.05);return smin(d,ell(x,y,z,[0,-.112,.13],[.05,.036,.055]),.04)};
const TAIL0=V(0,.44,-.42),TSEG=.115;
const catF=(x,y,z)=>{const ax=Math.abs(x);
  let d=ell(x,y,z,[0,.375,-.25],[.158,.165,.2]);d=smin(d,ell(x,y,z,[0,.365,-.08],[.15,.15,.22]),.1);d=smin(d,ell(x,y,z,[0,.385,.09],[.145,.165,.17]),.1);
  d=smin(d,cap(x,y,z,[0,.45,.13],[0,.58,.28],.125,.125),.09);
  d=smin(d,ell(ax,y,z,[.092,.31,-.29],[.078,.13,.125]),.05);                             // もも
  d=smin(d,cap(ax,y,z,[.09,.3,-.3],[.1,.05,-.3],.064,.046),.045);d=smin(d,cap(ax,y,z,[.085,.34,.13],[.085,.05,.13],.064,.045),.05);
  for(const q of [LEG[0],LEG[2]])d=smin(d,ell(ax,y,z,[Math.abs(q.x),.042,q.z+.024],[.054,.043,.07]),.025);
  d=smin(d,cap(x,y,z,[0,.44,-.4],[0,.44,-.98],.043,.034),.05);
  return smin(d,headF(x,y,z),.05)};
const onCat=(dx,dy,dz)=>{const l=Math.hypot(dx,dy,dz);let t=.05;for(let i=0;i<50;i++)t-=headF(HC.x+dx/l*t,HC.y+dy/l*t,HC.z+dz/l*t)*.85;return V(dx/l*t,dy/l*t,dz/l*t)};   // 頭の中心から見た、頭の表面
const CEYE=onCat(.47,.1,.86),NOSE=onCat(0,-.13,1);

/* ---- 骨 ---- 0〜2=腰、胴、胸  3=頭  4〜15=足（1本に もも、すね、足先）  16〜20=しっぽ */
const SEG=(()=>{const L=[[J[0].clone().add(V(0,0,-.08)),J[1],.15],[J[1],J[2],.15],[J[2],J[3],.14],[HC.clone().add(V(0,-.03,-.03)),HC,.19]];
  for(const q of LEG)L.push([V(q.x,q.top-.06,q.z),V(q.x,q.mid,q.z),.06],[V(q.x,q.mid,q.z),V(q.x,.07,q.z),.05],[V(q.x,.03,q.z),V(q.x,.03,q.z+.05),.045]);
  for(let i=0;i<5;i++)L.push([V(0,TAIL0.y,TAIL0.z-i*TSEG),V(0,TAIL0.y,TAIL0.z-(i+1)*TSEG),.036]);return L})(),BONES=SEG.length;
function skinCat(g){const p=g.attributes.position,n=p.count,I=new Float32Array(n*4),W=new Float32Array(n*4);
  for(let i=0;i<n;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=SEG.map(([a,b,r],k)=>{let d=Math.max(0,cap(x,y,z,[a.x,a.y,a.z],[b.x,b.y,b.z],r,r));if(k>3&&k<16&&(LEG[(k-4)/3|0].x*x<0||y>.4))d+=1;if(k>15&&z>-.4)d+=1;return[Math.exp(-d/.028),k]}).sort((a,b)=>b[0]-a[0]).slice(0,4),s=l.reduce((a,q)=>a+q[0],0);
    l.forEach(([w,k],j)=>{I[i*4+j]=k;W[i*4+j]=w/s})}
  g.setAttribute('sI',new THREE.BufferAttribute(I,4));g.setAttribute('sW',new THREE.BufferAttribute(W,4));return g}
const CATG=(()=>{const g=skinCat(sculpt(catF,[-.36,-.03,-1.1],[.36,.92,.66],.0215)),eye=[CEYE,V(-CEYE.x,CEYE.y,CEYE.z)].map(e=>e.clone().add(HC)),nose=NOSE.clone().add(HC);
  // 毛の長さ。顔と足先は短く、長毛の子は首まわり、もも、しっぽを長くする
  const len=long=>(x,y,z)=>{const p=V(x,y,z),e=Math.min(...eye.map(q=>p.distanceTo(q))),face=sstep(.42,.52,z)*sstep(.5,.58,y),h=p.distanceTo(HC),paw=sstep(.03,.16,y);let l=long?.042:.021;
    if(long){l+=.03*Math.exp(-Math.pow((h-.25)/.08,2))*(1-face);l+=.035*sstep(-.42,-.55,z)}
    l=mixN(l,long?.03:.016,sstep(.24,.17,h));l=mixN(l,.011,face);l*=mixN(.42,1,paw);return l*sstep(.045,.075,e)*mixN(.1,1,sstep(.03,.075,p.distanceTo(nose)))};
  return [furGeo(g.clone(),len(false)),furGeo(g.clone(),len(true))]})();

/* ---- 毛の材質 ---- */
function fur(mat,U){
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader=`attribute float aH;attribute float aL;attribute vec4 sI,sW;uniform mat4 uB[${BONES}];uniform float uFluff,uWet,uBreath,uLong;varying vec3 vR;varying float vH;\n`+s.vertexShader
    .replace('#include <beginnormal_vertex>','mat4 sk=uB[int(sI.x+.5)]*sW.x+uB[int(sI.y+.5)]*sW.y+uB[int(sI.z+.5)]*sW.z+uB[int(sI.w+.5)]*sW.w;vec3 objectNormal=normalize(mat3(sk)*normal);')
    .replace('#include <begin_vertex>',`${mat.isMeshDepthMaterial?`mat4 sk=uB[int(sI.x+.5)]*sW.x+uB[int(sI.y+.5)]*sW.y+uB[int(sI.z+.5)]*sW.z+uB[int(sI.w+.5)]*sW.w;`:''}
    vR=position;vH=aH;vec3 fl=mix(vec3(0.,-1.,-.15),vec3(0.,-.55,-1.),smoothstep(.16,.32,position.y));if(position.z>.4)fl=vec3(position.x*3.,-.1,-.6);float rf=uLong*smoothstep(.36,.27,length(position-vec3(0.,.66,.37)))*smoothstep(.72,.6,position.y)*step(.1,position.z);fl=mix(fl,vec3(position.x*1.2,-1.,.12),rf);fl=normalize(fl-normal*dot(fl,normal)+1e-4);
    float tr=smoothstep(.12,.3,position.y)*(1.-smoothstep(.3,.42,position.z));float ln=aL*(1.+uFluff*.45);
    vec3 q=position+normal*(uFluff*.014*tr+uBreath*.005*tr+aH*ln)+fl*aH*aH*ln*(1.25+rf*.5);vec3 transformed=(sk*vec4(q,1.)).xyz;`);
    if(!s.fragmentShader.includes('#include <color_fragment>'))return;
    s.fragmentShader=`varying vec3 vR;varying float vH;uniform vec3 cBase,cDark,cBack,cLight,cRuff,cCap;uniform float uStr,uKind,uLong,uCap;${NOISE}
    float band(float v,float w){return smoothstep(w,w+.28,sin(v));}\n`+s.fragmentShader
    .replace('#include <color_fragment>',`vec3 p=vR;float n=n3(p*17.)-.5,m=n3(p*vec3(120.,90.,50.))-.5,ax=abs(p.x);vec3 h=p-vec3(0.,.66,.37);
    float hd=smoothstep(.43,.5,p.z+max(0.,p.y-.5)*.9)*smoothstep(.44,.52,p.y),tl=smoothstep(-.42,-.47,p.z),lg=smoothstep(.27,.17,p.y)*(1.-tl);
    vec3 c=cBase;float st;
    // 胴のしま、足としっぽの輪
    float w=n3(p*vec3(9.,7.,9.)+3.)*3.2;st=band(p.z*(uLong>.5?46.:58.)+w+p.y*7.,uLong>.5?-.5:.05)*smoothstep(.2,.32,p.y+n*.06);st*=1.-uLong*smoothstep(.1,.22,p.z)*(1.-hd)*.85;st=mix(st,band(p.y*88.+n*1.5,.15)*smoothstep(.055,.09,p.y),lg);st=mix(st,band(p.z*52.+n,-.05),tl);
    float bk=smoothstep(.47,.56,p.y+n*.05)*(1.-hd)*mix(1.,1.-smoothstep(-.04,.1,p.z),uLong);bk=max(bk,smoothstep(.05,.0,ax+n*.03)*smoothstep(.44,.5,p.y)*(1.-hd)*mix(1.,1.-smoothstep(-.04,.1,p.z),uLong));bk=mix(bk,smoothstep(.44,.475,p.y),tl);if(uLong>.5)bk=max(bk,smoothstep(.4,.52,p.y+n*.1)*(1.-hd)*(1.-smoothstep(-.06,.08,p.z)));
    // 顔。ひたいのM、ほおの線、目のまわりの明るい毛
    float fr=smoothstep(.02,.1,h.y)*smoothstep(-.1,.05,h.z);float M=band(h.x*92.+1.57+sin(h.y*30.)*.25,mix(.1,-.25,uLong))*fr;
    float ck=smoothstep(.02,.0,abs(h.y+.012+(ax-.1)*.42))*smoothstep(.115,.14,ax)+smoothstep(.016,.0,abs(h.y+.065+(ax-.1)*.25))*smoothstep(.12,.15,ax)*.9;float crown=max(band(h.x*80.+1.57,-.2)*smoothstep(.05,-.04,h.z),uLong*smoothstep(.1,.15,h.y+n*.04)*smoothstep(.12,.05,h.z));
    float ex=length((vec2(ax,h.y)-vec2(${CEYE.x.toFixed(3)},${CEYE.y.toFixed(3)}))*vec2(1.,1.15));float around=smoothstep(.085,.055,ex)*smoothstep(.0,.05,h.z);
    st=mix(st,clamp(max(max(M,ck),crown),0.,1.),hd);
    // 明るい所：あご、口元、のど、おなか、足先
    float mz=smoothstep(.078,.05,length((h-vec3(0.,-.085,.18))*vec3(.82,1.25,.7)))*hd;float bl=smoothstep(.27,.2,p.y+n*.04)*(1.-lg)*(1.-tl);
    float ruff=smoothstep(.3,.2,length(h))*(1.-hd*smoothstep(.05,.12,h.z));
    if(uKind<.5){c=mix(c,cRuff,ruff*(.35+.65*uLong));c=mix(c,cBack,bk*.85);c=mix(c,cLight,bl*.75);c=mix(c,cDark,st*uStr*(1.-mz)*(1.-bl*.7)*(1.-ruff*.55*uLong*(1.-hd)));c=mix(c,cLight,max(mz*.95,around*.42*(1.-M)));c=mix(c,cDark,smoothstep(.34,.12,p.y+n*.1)*(1.-tl)*uLong*.62);c=mix(c,cBack,uLong*tl*.45);}
    else if(uKind<1.5){float a=n3(p*vec3(6.5,5.,5.5)+vec3(4.3,1.,8.2)),b=n3(p*vec3(6.,5.,6.)+vec3(12.,7.,2.));float up=smoothstep(.26,.36,p.y+n*.03)*mix(1.-smoothstep(.12,.2,p.z),1.,hd);float o=smoothstep(.53,.56,a+n*.03)*up,k=smoothstep(.57,.6,b+n*.03)*up;
      float hr=smoothstep(.0,.03,h.x+n*.02)*smoothstep(-.0,.05,h.y+.02+n*.03),hl=smoothstep(.0,.03,-h.x+n*.02-.02)*smoothstep(-.0,.05,h.y+n*.03);o=mix(o,hr,hd);k=mix(k,hl,hd);o=max(o,tl*step(-.75,p.z));k=max(k,tl*(1.-step(-.75,p.z)));c=mix(c,cBack,o);c=mix(c,cDark,k);c=mix(c,cLight,mz);}
    else if(uKind<2.5){float bz=smoothstep(.055+max(0.,-h.y)*1.05,.03+max(0.,-h.y)*1.05,ax+n*.012)*smoothstep(.13,.06,h.y)*smoothstep(.02,.08,h.z);bz=max(bz,smoothstep(-.06,-.09,h.y+n*.02)*hd);float ch=smoothstep(.16,.2,p.z-max(0.,p.y-.4)*.3+n*.03)*(1.-hd);c=mix(c,cDark,st*uStr);c=mix(c,cLight,max(max(bz,ch*smoothstep(.62,.55,p.y)),max(bl,smoothstep(.12,.09,p.y+n*.02))));}
    c=mix(c,cCap,uCap*hd*smoothstep(-.02,.05,h.y));
    c*=1.+m*.26+n*.1;
    float lh=uLong>.5?.86:1.;vec3 q=p*vec3(128.,104.,60.)*lh;vec3 ce=floor(q),f=fract(q)-.5;float r=h3(ce);float d=length(f-(vec3(h3(ce+3.),h3(ce+7.),h3(ce+11.))-.5)*.35);
    if(vH>.01&&d>.74*(1.-vH*vH)*(.55+.45*r))discard;
    c*=mix(.72,1.08,vH)*(.92+.16*r);diffuseColor.rgb=c;`)};
  mat.customProgramCacheKey=()=>'cat-fur-'+mat.type;return mat}

/* ---- 顔の部品 ---- */
// 耳。くるりと巻いた三角の皮。side=1 外側、-1 内側
const EARG=(()=>{const n=14,m=14,P=[],C=[],I=[];for(let i=0;i<=n;i++){const t=i/n,w=.092*Math.pow(1-t,.72)+.002;for(let j=0;j<=m;j++){const a=(j/m*2-1)*1.42;P.push(Math.sin(a)*w,t*.165-.02,-Math.cos(a)*w*.72+.03*t*t-.0);const e=Math.pow(Math.abs(j/m*2-1),5),k=(.7+.3*t)*(1-.35*e);C.push(k,k*(1-.08*e),k*(1-.25*e))}}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j;I.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g})();
const EYET={};const eyeTex=([a,b])=>EYET[a+b]||=canvasTex(128,128,(c,w)=>{c.fillStyle='#120d0a';c.fillRect(0,0,w,w);const q=c.createRadialGradient(64,64,6,64,64,56);q.addColorStop(0,b);q.addColorStop(.45,a);q.addColorStop(.86,b);q.addColorStop(1,'#1a140e');c.fillStyle=q;c.beginPath();c.arc(64,64,57,0,7);c.fill();c.globalAlpha=.25;for(let i=0;i<90;i++){const t=i/90*6.283;c.strokeStyle=i%2?'#fff8d0':'#3a3a14';c.beginPath();c.moveTo(64+Math.cos(t)*18,64+Math.sin(t)*18);c.lineTo(64+Math.cos(t)*52,64+Math.sin(t)*52);c.stroke()}c.globalAlpha=1;c.fillStyle='#060403';c.beginPath();c.ellipse(64,64,17,35,0,0,7);c.fill()});
const IRISG=(()=>{const g=new THREE.SphereGeometry(.045,26,18,0,Math.PI*2,0,1.25);g.rotateX(Math.PI/2);const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,.5+p.getX(i)/.094,.5+p.getY(i)/.094);return g})();
const NOSEG=sculpt((x,y,z)=>smin(ell(x,y,z,[0,.006,0],[.026,.012,.014]),ell(x,y,z,[0,-.007,.001],[.012,.013,.012]),.018),[-.04,-.035,-.03],[.04,.035,.03],.006);

class Cat{
  constructor(key,to){
    this.key=key;const C=COAT[key],root=this.root=new THREE.Group(),lean=this.lean=new THREE.Group();root.add(lean);to.add(root);this.long=C.long;
    this.M=Array.from({length:BONES},()=>new THREE.Matrix4());
    const c=k=>({value:lin(C[k])}),v=x=>({value:x}),U=this.U={uB:{value:this.M},uFluff:v(0),uWet:v(0),uBreath:v(0),uStr:v(C.str),uKind:v(C.kind),uLong:v(C.long),uCap:v(0),cCap:v(lin('#ffffff')),cBase:c('base'),cDark:c('dark'),cBack:c('back'),cLight:c('light'),cRuff:c('ruff')};
    const G=CATG[C.long],mk=()=>fur(new THREE.MeshStandardMaterial({roughness:.92,envMapIntensity:.75}),U),a=new THREE.Mesh(G.base,mk());a.castShadow=a.receiveShadow=true;a.frustumCulled=false;a.customDepthMaterial=fur(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}),U);
    const b=new THREE.InstancedMesh(G.sh,mk(),LAYERS);for(let i=0;i<LAYERS;i++)b.setMatrixAt(i,new THREE.Matrix4());b.receiveShadow=true;b.frustumCulled=false;lean.add(a,b);this.shells=[b];
    const std=(col,o={})=>new THREE.MeshStandardMaterial({color:lin(col),roughness:.6,...o}),mesh=(g,m,to,x=0,y=0,z=0,sh=false)=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);q.castShadow=sh;q.receiveShadow=sh;to.add(q);return q};
    const head=this.head=new THREE.Group();head.rotation.order='YXZ';lean.add(head);
    // 目
    this.lids=[];this.iris=[];const im=new THREE.MeshPhysicalMaterial({map:eyeTex(C.eye),roughness:.12,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.1,emissive:0xffffff,emissiveMap:eyeTex(C.eye),emissiveIntensity:.16}),wh=new THREE.MeshBasicMaterial({color:0xffffff}),rimM=std(C.rim,{roughness:.6}),lidM=std(C.lid,{roughness:.95});
    for(const s of [1,-1]){const e=new THREE.Group();e.position.set(s*CEYE.x,CEYE.y,CEYE.z);e.lookAt(e.position.clone().add(V(s*.3,.03,1)));e.position.addScaledVector(V(s*.4,.08,.9),-.029);head.add(e);
      this.iris.push(mesh(IRISG,im,e));const r=mesh(new THREE.TorusGeometry(.0445,.0056,8,30),rimM,e,0,0,.02);r.scale.set(1.04,.97,1);r.rotation.z=s*.35;
      const ls=mesh(new THREE.TorusGeometry(.043,.0062,6,22,Math.PI*.8),std(C.str?'#2b1710':'#6d4a40',{roughness:.8}),e,0,.002,.05);ls.rotation.z=Math.PI*1.1;ls.scale.y=.55;(this.lash||=[]).push(ls);const gl=mesh(new THREE.SphereGeometry(.0085,10,8),wh,e,-s*.012,.018,.043);(this.glints||=[]).push(gl);
      for(const d of [1,-1]){const q=mesh(new THREE.SphereGeometry(.0505,22,10,0,Math.PI*2,0,Math.PI/2),lidM,e);q.userData.d=d;this.lids.push(q)}}
    // 鼻、口、ひげ
    const nz=this.nose=mesh(NOSEG,new THREE.MeshPhysicalMaterial({color:lin(C.nose),roughness:.45,clearcoat:.3}),head,NOSE.x,NOSE.y+.012,NOSE.z+.004);nz.scale.setScalar(1.05);
    const line=std(C.kind===3?'#b98a80':'#4a2a20',{roughness:.9}),mth=new THREE.Group();mth.position.set(0,NOSE.y-.03,NOSE.z+.012);head.add(mth);
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0,.03,-.004),V(0,.016,.002),V(0,.0,0)]),6,.0028,5),line,mth);for(const s of [1,-1])mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0,0,0),V(s*.016,-.011,-.002),V(s*.036,-.006,-.012),V(s*.046,.004,-.024)]),10,.0028,5),line,mth);
    const mo=this.mouth=new THREE.Group();mo.position.set(0,-.004,-.012);mth.add(mo);mesh(new THREE.SphereGeometry(.03,20,14),std('#5a1720',{roughness:.7}),mo,0,-.02,0).scale.set(.85,1,.62);const tg=mesh(new THREE.SphereGeometry(.019,16,10),std('#e88a90',{roughness:.45}),mo,0,-.034,.008);tg.scale.set(.95,.6,.7);for(const s of [1,-1])mesh(new THREE.ConeGeometry(.0042,.014,6),std('#fffdf5',{roughness:.3}),mo,s*.014,-.005,.015).rotation.x=Math.PI;
    const hair=[],wm=std('#fbf8f0',{roughness:.5,emissive:lin('#fbf8f0'),emissiveIntensity:.12});for(const s of [1,-1])for(let i=0;i<4;i++){const y0=-.066-.012*i,l=.21-.015*Math.abs(i-1);hair.push(new THREE.CatmullRomCurve3([V(s*(.052+.004*i),y0,.196-.006*i),V(s*(.052+l*.5),y0+.012-.017*(i-1),.2-.02*i),V(s*(.05+l),y0-.01-.035*(i-1),.15-.02*i)]))}for(const k of hair)mesh(new THREE.TubeGeometry(k,9,.0014,4),wm,head);
    // 耳
    const eo=std(C.ear,{vertexColors:true,roughness:1,side:THREE.BackSide}),ei=std(C.kind===2?'#c99a94':'#dba596',{vertexColors:true,roughness:.9});this.ears=[1,-1].map(s=>{const e=new THREE.Group();e.position.set(s*.115,.122,-.012);e.rotation.set(-.08,s*.42,-s*.36);head.add(e);mesh(EARG,eo,e,0,0,0,true).castShadow=true;mesh(EARG,ei,e);
      const tf=std(C.light);for(let i=0;i<5;i++){const t=mesh(new THREE.ConeGeometry(.006,.075+.02*(i%2)+(C.long?.03:0),4),tf,e,s*(-.03+.012*i),.045,.0);t.rotation.set(.12,0,s*(.1-.16*i))}
      e.userData={s,x:e.rotation.x,y:e.rotation.y,z:e.rotation.z};return e});
    // 首輪（茶色の猫の写真の、赤い首輪と紺のリボン）
    if(C.collar){const k=this.collar=new THREE.Group();lean.add(k);const t=canvasTex(256,32,(c,w,h)=>{c.fillStyle='#d8452b';c.fillRect(0,0,w,h);c.fillStyle='#ffe9cf';for(let i=0;i<32;i++){c.beginPath();c.arc(i*8+4,i%2?9:23,2,0,7);c.fill()}});const q=mesh(new THREE.TorusGeometry(.155,.017,10,48),std('#ffffff',{map:t,roughness:.7}),k,0,0,0,true);q.scale.z=1.6;
      const nv=std('#1f2540',{roughness:.6});for(const s of [1,-1]){const r=mesh(new THREE.SphereGeometry(.026,14,10),nv,k,s*.029,-.172,.034,true);r.scale.set(1.15,.85,.55)}mesh(new THREE.SphereGeometry(.013,12,10),nv,k,0,-.172,.042)}
    this.want={yaw:0,tilt:0,roll:0,crouch:0,hy:0,hp:0,hr:0,open:0,fluff:0,wet:0,shut:0,gape:0,tail:0,lie:0,rear:0,paw:0,str:0};this.p={...this.want};
    this.pos=V(0,0,0);this.flap=0;this.air=0;this.shake=0;this.nib=0;this.run=0;this.gal=0;this.stride=0;this.t=Math.random()*9;this.blink=2;this.rs=this.as=this.vp=0;this.ear=0;this.py=0;this.side=key==='kuro'?-1:1}
  headPoint(){return this.root.localToWorld(V(0,mixN(1.08,.72,this.p.lie),.05))}
  noseTip(o){this.root.updateMatrixWorld();return this.head.localToWorld(o.copy(NOSE).add(V(0,.01,.018)))}
  update(dt){
    const p=this.p,w=this.want;this.t+=dt;const t=this.t,rate={yaw:9,tilt:9,roll:9,crouch:14,hy:11,hp:11,hr:10,open:13,fluff:3,wet:3,shut:12,gape:18,tail:7,lie:4.5,rear:9,paw:9,str:5};
    let dy=(w.yaw-p.yaw)%(Math.PI*2);if(dy>Math.PI)dy-=Math.PI*2;if(dy<-Math.PI)dy+=Math.PI*2;p.yaw+=dy*(1-Math.exp(-rate.yaw*dt));
    for(const k in rate)if(k!=='yaw')p[k]+=((w[k]||0)-p[k])*(1-Math.exp(-rate[k]*dt));
    if(dt){const k=1-Math.exp(-12*dt);this.rs+=(Math.min(1,this.run)-this.rs)*k;this.as+=(Math.min(1,this.air)-this.as)*k;const vy=(this.pos.y-this.py)/dt;this.vp+=((Math.abs(vy)<12?clamp(vy*.14,-.6,.6):0)-this.vp)*(1-Math.exp(-9*dt))}else{this.rs=Math.min(1,this.run);this.as=Math.min(1,this.air);this.vp=0}this.py=this.pos.y;
    this.blink-=dt;if(this.blink<-.15)this.blink=1.8+Math.random()*4.5;
    const shut=Math.max(p.shut,this.blink<0?1:0),nib=this.nib?Math.sin(t*15)*this.nib:0,sh=this.shake?Math.sin(t*55)*this.shake:0;
    /* 姿勢を混ぜる。[腰の高さ, 腰の前後, 腰, 胴, 胸の傾き（負で起き上がる）, 前足x,y,z, 後ろ足x,y,z] */
    const S=POSE.sit.slice(),mix=(b,k)=>{if(k>0)for(let i=0;i<S.length;i++)S[i]+=(b[i]-S[i])*k};
    const quad=Math.max(this.rs,sstep(.06,.34,p.tilt))*(1-p.lie),look=clamp(p.tilt*.85+p.hp,-.8,1.3),fly=clamp(p.open)*this.as,up=Math.max(p.rear,clamp(p.open)*(1-this.as)*(1-quad)*.85);
    mix(POSE.quad,quad);mix(POSE.bow,quad*sstep(.55,1.15,look)*(1-this.rs));mix(POSE.str,p.str);mix(POSE.lie,p.lie);mix(POSE.rear,up*(1-quad));mix(POSE.fly,fly);
    S[0]-=p.crouch*.05*(1-p.lie);S[4]+=p.crouch*.06;
    this.root.position.copy(this.pos);this.root.rotation.set(0,p.yaw+sh*.1,0);const pit=-this.vp*fly;this.lean.rotation.set(pit,0,p.roll+sh*.08);this.lean.position.set(0,.4-.4*Math.cos(pit),-.4*Math.sin(pit));
    // 背骨。足の運びに合わせて、走るときは丸めたり伸ばしたりする
    let fx=this.rs*(1-fly)*.2*Math.cos(this.stride);const g=this.rs*(1-fly),M=this.M,at=(i,pos,q,o,sc)=>{T1.makeRotationFromQuaternion(q);if(sc)T1.multiply(T2.makeScale(1,sc,1));T1.setPosition(pos);M[i].copy(T1).multiply(T2.makeTranslation(-o.x,-o.y,-o.z))};
    // 全力疾走（gal=1）。背中を丸めて後ろ足を前足より前に着き、背中を伸ばしきって跳ぶ。1歩に2回、4本とも宙に浮く
    const G=g*this.gal,gp0=this.stride/6.2832,ph0=gp0-Math.floor(gp0),bend=G*(.17-.5*Math.cos((ph0-.9)*6.2832)),bob=G*.075*(.5+.5*Math.cos((ph0-.4)*12.566));S[0]-=G*.03;fx*=1-G;this.root.position.y+=bob;
    const A=[S[2]+fx+bend,S[2]+S[3]+bend*.15,S[2]+S[3]+S[4]-fx-bend*.8],P=[V(0,S[0],S[1])],Q=A.map((a,i)=>{const q=new THREE.Quaternion().setFromAxisAngle(XA,a);P.push(J[i+1].clone().sub(J[i]).applyQuaternion(q).add(P[i]));return q});
    if(G>0){const dz=(.2-P[3].z)*G,dy=(S[0]+.055-P[3].y)*G*.75;for(const q of P){q.z+=dz;q.y+=dy}}   // 頭の位置は動かさず、腰のほうを前後に振る
    for(let i=0;i<3;i++)at(i,P[i],Q[i],J[i]);
    // 頭は、体の傾きによらず見る向きで決める
    const hq=new THREE.Quaternion().setFromEuler(E1.set(look+nib*.16,clamp(p.hy,-1.2,1.2)+sh*.3,p.hr,'YXZ')),nk=P[3],hc=HC.clone().sub(J[3]).applyQuaternion(hq).add(nk);hc.y-=G*.085;hc.z+=G*.075;at(3,hc,hq,HC);this.head.position.copy(hc);this.head.quaternion.copy(hq);
    // 足。足先の置き場所から、ひざの曲がりを逆算する
    for(let k=0;k<4;k++){const L=LEG[k],front=k<2,bi=front?2:0,a=V(L.x,L.top,L.z).sub(J[bi]).applyQuaternion(Q[bi]).add(P[bi]),o=front?5:8,f=V(L.s*S[o],S[o+1],S[o+2]);let ti=0;
      if(G>0){const [s0,zf,zb]=[[.52,.6,-.14],[.6,.66,-.1],[.0,.2,-.62],[.07,.26,-.56]][k],u=ph0-s0-Math.floor(ph0-s0),D0=.24;let z,y=-bob,t=0;
        if(u<D0)z=mixN(zf,zb,u/D0);else{const s=(u-D0)/(1-D0),e=sstep(0,1,s);z=mixN(zb,zf,e)-Math.sin(s*6.2832)*.13;y+=Math.sin(Math.PI*Math.pow(s,.8))*(front?.17:.2);t=(front?1.5:1.9)*Math.sin(Math.PI*Math.min(1,s*1.25))*(1-s)}
        f.z=mixN(f.z,z,G);f.y+=y*G;ti+=t*G}
      if(g>0&&G<1){const g=this.rs*(1-fly)*(1-G),ph=this.stride+[0,.7,Math.PI+.3,Math.PI+1][k],A2=.2*g;f.z+=Math.cos(ph)*A2+(front?.03:-.02)*g;const l=Math.max(0,-Math.sin(ph));f.y+=l*.15*g;ti=l*1.1*g*(front?1:.9)}
      if(fly>0){f.y+=Math.sin(this.flap*.32+k*1.7)*.055*fly;f.z+=Math.cos(this.flap*.32+k*1.7)*.05*fly;ti+=(front?.5:1.5)*fly}
      if(up>0&&front){f.y+=Math.sin(t*9+k*2)*.03*up;ti+=-.6*up*(1-quad)}
      if(p.paw>0&&k===1){const m=Math.sin(t*(this.nib?9:7));f.lerp(V(-.05,hc.y-.155+m*.03,hc.z+.215),p.paw);ti+=mixN(0,-.9,p.paw)}
      const d=f.clone().sub(a),l1=L.top-L.mid,l2=L.mid-.04;f.y+=.04;d.copy(f).sub(a);let D=d.length();const st=Math.max(1,D/(l1+l2)*1.002),u1=l1*st,u2=l2*st;D=Math.max(D,.03);const ca=clamp((u1*u1+D*D-u2*u2)/(2*u1*D),-1,1),dir=d.clone().normalize(),bn=V(0,0,front?-1:1);bn.addScaledVector(dir,-bn.dot(dir));if(bn.lengthSq()<1e-4)bn.set(0,1,0);bn.normalize();
      const kn=a.clone().addScaledVector(dir,u1*ca).addScaledVector(bn,u1*Math.sqrt(1-ca*ca)),q1=new THREE.Quaternion().setFromUnitVectors(DN,kn.clone().sub(a).normalize()),q2=new THREE.Quaternion().setFromUnitVectors(DN,f.clone().sub(kn).normalize());
      at(4+k*3,a,q1,V(L.x,L.top,L.z),st);at(5+k*3,kn,q2,V(L.x,L.mid,L.z),st);at(6+k*3,f,QT.setFromAxisAngle(XA,ti),V(L.x,.04,L.z))}
    // しっぽ。根元から順に向きを変えていく。座っているときは、床の上で体に巻く
    let tp=V(0,TAIL0.y,TAIL0.z).sub(J[0]).applyQuaternion(Q[0]).add(P[0]);const flr=(1-quad)*(1-fly)*(1-up*.6),lift=mixN(.9,.25,Math.max(this.rs,fly))-p.tail*1.1;
    for(let i=0;i<5;i++){const s=Math.sin(t*1.5-i*.7)*(.1+.05*i),e=mixN(lift*(.35+.3*i)+Math.sin(t*(fly?6:2)-i*.8)*.12+G*.3*Math.sin(this.stride-i*.75)-(1-quad)*up*.6,clamp((.045-tp.y)*4,-.9,.6)-p.tail*.8,flr),y=mixN(s,this.side*(.25+.5*i)+s*(p.shut>.5?.2:1),flr);QT.setFromEuler(E1.set(e,y,0,'YXZ'));at(16+i,tp,QT,V(0,TAIL0.y,TAIL0.z-i*TSEG));tp=tp.clone().add(V(0,0,-TSEG).applyQuaternion(QT))}
    if(this.collar){this.collar.position.copy(nk).lerp(hc,.17);this.collar.quaternion.copy(Q[2]).slerp(hq,.5);this.collar.rotateX(-.45)}
    this.root.updateMatrixWorld();
    const U=this.U;U.uBreath.value=Math.sin(t*(p.shut>.5?1.5:2.4));U.uFluff.value=p.fluff+(this.shake?.4:0);
    // 顔。口、まぶた、耳
    const gp=clamp(p.gape+(this.nib?Math.max(0,nib)*.3:0));this.mouth.visible=gp>.04;this.mouth.scale.set(.8+.25*gp,.15+.95*gp,1);
    for(const l of this.lids){l.parent.scale.z=1-.25*shut;const d=l.userData.d;l.rotation.x=d>0?mixN(this.long?-.56:-.72,.72,shut):mixN(Math.PI+.86,Math.PI-.78,shut)}for(const q of this.glints)q.visible=shut<.5;for(const q of this.lash)q.visible=shut>.6;for(const q of this.iris)q.visible=shut<.92;
    if(Math.random()<dt*.35)this.ear=.22;this.ear=Math.max(0,this.ear-dt);const back=clamp(this.rs*.45+fly*.5+(this.shake?.5:0)+p.crouch*.12);this.ears.forEach((e,i)=>{const u=e.userData,tw=i===(t*.5|0)%2?Math.sin(this.ear*42)*.28*(this.ear>0?1:0):0;e.rotation.set(u.x-back*.55,u.y+u.s*back*.5+tw,u.z-u.s*back*.25)})}
}
const POSE={sit:[.15,-.15,-.82,-.2,-.02,.066,0,.165,.15,0,.06],quad:[.4,-.28,0,0,0,.085,0,.13,.1,0,-.3],bow:[.38,-.28,.3,.12,-.1,.095,0,.18,.11,0,-.3],str:[.44,-.3,.42,.1,-.35,.09,0,.44,.11,0,-.3],
  lie:[.15,-.24,-.02,-.02,-.08,.075,0,.27,.16,0,-.1],rear:[.34,-.1,-1.2,-.1,.1,.1,.86,.24,.11,0,-.04],fly:[.4,-.28,-.02,-.02,-.02,.08,.4,.5,.09,.36,-.66]};
const XA=V(1,0,0),DN=V(0,-1,0),T1=new THREE.Matrix4(),T2=new THREE.Matrix4(),E1=new THREE.Euler(),QT=new THREE.Quaternion();
