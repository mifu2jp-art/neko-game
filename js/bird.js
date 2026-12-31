/* 文鳥の立体モデル。体は距離関数で粘土のように造形し、表面に羽毛の層を重ねる。
   高さ1を文鳥1羽の背丈とし、足もとが原点、正面が +z。 */
const lin=h=>new THREE.Color(h).convertSRGBToLinear();
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), mixN=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};

/* ---- 造形の道具 ---- */
const ell=(x,y,z,c,r)=>{const a=(x-c[0]),b=(y-c[1]),d=(z-c[2]),k0=Math.hypot(a/r[0],b/r[1],d/r[2]),k1=Math.hypot(a/r[0]**2,b/r[1]**2,d/r[2]**2);return k1?k0*(k0-1)/k1:-Math.min(...r)};
const cap=(x,y,z,a,b,ra,rb)=>{const px=x-a[0],py=y-a[1],pz=z-a[2],bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],h=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz));return Math.hypot(px-bx*h,py-by*h,pz-bz*h)-mixN(ra,rb,h)};
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k/4};
// 距離関数 f から表面のメッシュを作る（surface nets法）
function sculpt(f,lo,hi,st){
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/st)+1),[nx,ny,nz]=n,id=(i,j,k)=>i+nx*(j+ny*k),g=new Float32Array(nx*ny*nz),vi=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[];
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)g[id(i,j,k)]=f(lo[0]+i*st,lo[1]+j*st,lo[2]+k*st);
  const E=[];for(let a=0;a<8;a++)for(let b=a+1;b<8;b++){const d=a^b;if(d===1||d===2||d===4)E.push([a,b])}
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    let c=0,x=0,y=0,z=0;const v=q=>g[id(i+(q&1),j+(q>>1&1),k+(q>>2&1))];
    for(const [a,b] of E){const A=v(a),B=v(b);if(A<0!==B<0){const t=A/(A-B);c++;x+=mixN(a&1,b&1,t);y+=mixN(a>>1&1,b>>1&1,t);z+=mixN(a>>2&1,b>>2&1,t)}}
    if(c){vi[id(i,j,k)]=P.length/3;P.push(lo[0]+(i+x/c)*st,lo[1]+(j+y/c)*st,lo[2]+(k+z/c)*st)}}
  const quad=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=g[id(i,j,k)]<0;
    if(s!==g[id(i+1,j,k)]<0)quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],!s);
    if(s!==g[id(i,j+1,k)]<0)quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],!s);
    if(s!==g[id(i,j,k+1)]<0)quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],!s)}
  const N=new Float32Array(P.length),e=.004;
  for(let q=0;q<P.length;q+=3){for(let r=0;r<3;r++){let [x,y,z]=[P[q],P[q+1],P[q+2]],a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=Math.hypot(a,b,c)||1;a/=l;b/=l;c/=l;
      if(r<2){const d=f(x,y,z);P[q]-=a*d;P[q+1]-=b*d;P[q+2]-=c*d}else{N[q]=a;N[q+1]=b;N[q+2]=c}}}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(N,3));G.setIndex(I);return G;
}

/* ---- 体の形 ---- */
const bodyF=(x,y,z)=>{const ax=Math.abs(x);
  let d=ell(x,y,z,[0,.335,.01],[.288,.272,.265]);
  d=smin(d,ell(x,y,z,[0,.47,.05],[.25,.235,.23]),.12);
  d=smin(d,ell(x,y,z,[0,.42,-.09],[.205,.29,.19]),.12);
  d=smin(d,ell(x,y,z,[0,.225,-.23],[.105,.095,.15]),.12);
  d=smin(d,ell(ax,y,z,[.105,.13,.06],[.085,.085,.085]),.07);
  d=smin(d,ell(x,y,z,[0,.785,.06],[.192,.178,.2]),.13);
  return smin(d,ell(ax,y,z,[.075,.735,.115],[.108,.1,.11]),.07)};
const HEADC=[0,.785,.06],PIVOT=V(0,.6,.02);
function onHead(dx,dy,dz){const l=Math.hypot(dx,dy,dz);let t=.05;for(let i=0;i<40;i++)t-=bodyF(HEADC[0]+dx/l*t,HEADC[1]+dy/l*t,HEADC[2]+dz/l*t)*.9;return V(HEADC[0]+dx/l*t,HEADC[1]+dy/l*t,HEADC[2]+dz/l*t)}
const EYE=onHead(.8,.17,.6),BEAK=onHead(0,-.13,1);

/* ---- 羽毛の材質：同じ形を薄く何層も重ね、層ごとに羽の先だけを残す ---- */
const NOISE=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function plume(mat,U,part){
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader=`attribute float aH;attribute float aL;uniform vec3 uTurn;uniform float uFluff,uWet,uBreath;varying vec3 vR;varying float vH;
    mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0,-s,c,0,0,0,1);}
    mat3 bend(float y){float w=${part==='body'?'smoothstep(.5,.72,y)':'0.'};return ry(uTurn.y*w)*rx(uTurn.x*w)*rz(uTurn.z*w);}\n`+s.vertexShader
    .replace('#include <beginnormal_vertex>','vec3 objectNormal=bend(position.y)*normal;')
    .replace('#include <begin_vertex>',`vR=position;vH=aH;vec3 fl=vec3(0.,-1.,-.5);fl=normalize(fl-normal*dot(fl,normal)+1e-4);
    float low=1.-smoothstep(.55,.7,position.y);float ln=aL*(1.+uFluff*.7)*(1.-uWet*.55);
    vec3 q=position+normal*(uFluff*.03*low+uBreath*.006*low+aH*ln)+fl*aH*aH*ln*1.5;
    vec3 pv=vec3(0.,.6,.02);vec3 transformed=${part==='body'?'bend(position.y)*(q-pv)+pv':'q'};`);
    if(!s.fragmentShader.includes('#include <color_fragment>'))return;
    s.fragmentShader=`varying vec3 vR;varying float vH;uniform float uWet;uniform vec3 cCap,cCheek,cBreast,cBelly,cBack,cVent;${NOISE}\n`+s.fragmentShader
    .replace('#include <color_fragment>',`vec3 p=vR;float n=n3(p*22.)-.5,m=n3(p*vec3(70.,34.,70.))-.5;
    ${part==='body'?`vec3 c=mix(cBelly,cBreast,smoothstep(.3,.52,p.y+n*.09));c=mix(c,cVent,smoothstep(.2,.1,p.y+n*.04)*smoothstep(.02,-.12,p.z));
    c=mix(c,cBack,smoothstep(.03,-.1,p.z+n*.05+max(0.,.3-p.y)*.35));
    float hd=smoothstep(.6,.69,p.y+n*.05);
    float ln=p.y-mix(.66,.822,smoothstep(-.1,.17,p.z))+n*.018;
    vec3 hc=mix(cCheek,cCap,smoothstep(-.014,.014,ln));hc=mix(hc,cCap,smoothstep(.0,-.07,p.z+n*.03)*.9);c=mix(c,hc,hd);`
    :`vec3 c=cBack*(1.+.25*n);`}
    float sc=n3(vec3(p.x*15.,p.y*11.+abs(fract(p.x*7.)-.5)*1.2,p.z*15.));c*=.93+.14*sc;c*=1.+m*.22;
    vec3 q=p*vec3(66.,30.,66.)+vec3(0.,p.z*12.,0.);vec3 ce=floor(q),f=fract(q)-.5;float r=h3(ce);
    float d=length(f-(vec3(h3(ce+3.),h3(ce+7.),h3(ce+11.))-.5)*.35);
    if(vH>.01&&d>.74*(1.-vH*vH)*(.55+.45*r))discard;
    c*=mix(.8,1.04,vH)*(.95+.1*r);c*=1.-uWet*.42;diffuseColor.rgb=c;`)};
  mat.customProgramCacheKey=()=>'plume-'+part+mat.type;return mat;
}
const LAYERS=14;
function furGeo(g,len){
  const n=g.attributes.position.count,L=new Float32Array(n),p=g.attributes.position;
  for(let i=0;i<n;i++)L[i]=len(p.getX(i),p.getY(i),p.getZ(i));
  g.setAttribute('aL',new THREE.BufferAttribute(L,1));
  const base=g.clone();base.setAttribute('aH',new THREE.BufferAttribute(new Float32Array(n),1));
  const sh=g.clone();sh.setAttribute('aH',new THREE.InstancedBufferAttribute(Float32Array.from({length:LAYERS},(_,i)=>(i+1)/LAYERS),1));
  return {base,sh};
}
const EYEM=V(-EYE.x,EYE.y,EYE.z);
const BODYG=furGeo(sculpt(bodyF,[-.36,-.02,-.46],[.36,1.04,.36],.021),(x,y,z)=>{const p=V(x,y,z),e=Math.min(p.distanceTo(EYE),p.distanceTo(EYEM)),b=p.distanceTo(BEAK);
  return mixN(.03,.015,sstep(.5,.72,y))*sstep(.03,.075,e)*mixN(.25,1,sstep(.09,.16,b))});
// 翼の付け根をおおう羽
const covF=(x,y,z)=>smin(ell(x,y,z,[.004,-.13,-.005],[.034,.185,.105]),ell(x,y,z,[0,-.05,.0],[.036,.09,.085]),.05);
const COVG=furGeo(sculpt(covF,[-.08,-.36,-.16],[.08,.1,.16],.018),()=>.02);

/* ---- 風切羽・尾羽（1枚の羽） ---- */
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep)}return t}
const FEATHER=canvasTex(128,512,(g,w,h)=>{g.fillStyle='#d9d9d9';g.fillRect(0,0,w,h);
  for(let y=-60;y<h+60;y+=3){const v=150+Math.random()*95|0;g.strokeStyle=`rgba(${v},${v},${v},.55)`;g.lineWidth=2;g.beginPath();g.moveTo(w/2,y);g.quadraticCurveTo(w*.75,y+14,w,y+42);g.moveTo(w/2,y);g.quadraticCurveTo(w*.25,y+14,0,y+42);g.stroke()}
  const e=g.createLinearGradient(0,0,w,0);e.addColorStop(0,'rgba(255,255,255,.75)');e.addColorStop(.16,'rgba(255,255,255,0)');e.addColorStop(.84,'rgba(0,0,0,0)');e.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=e;g.fillRect(0,0,w,h);
  g.fillStyle='rgba(70,60,55,.8)';g.fillRect(w/2-2,0,4,h)});
function blade(){ // 長さ1、幅1。根元が原点で -y へ伸びる
  const P=[],uv=[],I=[],n=14,m=4;
  for(let i=0;i<=n;i++){const t=i/n,w=.5*Math.pow(Math.sin(Math.PI*Math.min(1,.16+t*.84)),.42)*(t>.97?.55:1);
    for(let j=0;j<=m;j++){const u=j/m*2-1;P.push(-.05*u*u-.05*t*t,-t-(1-u*u)*.02*t,u*w);uv.push(j/m,t)}}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j;I.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(I);g.computeVertexNormals();return g}
const BLADE=blade();
// くちばし。up=上くちばし
function beakGeo(up){const P=[],C=[],I=[],n=16,m=20,L=up?.188:.15;
  for(let i=0;i<=n;i++){const t=i/n,w=(up?.092:.078)*Math.pow(1-t,.78),h=(up?.116:.06)*Math.pow(1-t,up?.74:.85),yc=up?-.03*t*t:.004*t;
    for(let j=0;j<=m;j++){const a=j/m*Math.PI*2,s=Math.sin(a),flat=up?(s<0?.16:1):(s>0?.12:1);P.push(Math.cos(a)*w,yc+s*h*flat,L*t);const k=.86+.2*t+(up&&s>0?.06*s:0)-(i===0?.12:0);C.push(k,k*(1+.05*t),k*(1+.04*t))}}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j;I.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g}
const BEAKU=beakGeo(true),BEAKL=beakGeo(false);

/* ---- 羽色（換羽と成鳥の姿は、この表の差し替えで作る） ---- */
const PLUMAGE={
  cha:{cap:'#cdbca6',cheek:'#e4d4c0',breast:'#d2bfa8',belly:'#e3d2bd',back:'#bcaa95',vent:'#ece0d0',flight:'#c3b5a5',tail:'#b9ac9e',beak:'#d08a8c',ring:'#d6aaa0',leg:'#dd9c96'},
  kuro:{cap:'#403a38',cheek:'#dcc7b1',breast:'#94806e',belly:'#b69a80',back:'#726963',vent:'#d9ccbd',flight:'#5d5652',tail:'#221f20',beak:'#ea6f84',ring:'#dd8f8c',leg:'#e08f8c'},
  // ここから下は「文鳥レース」のあいての子（桜、白、シナモン、クリーム）
  sakura:{cap:'#232021',cheek:'#efe8df',breast:'#80868d',belly:'#b8998b',back:'#6d757d',vent:'#ece6df',flight:'#555b62',tail:'#1d1c1e',beak:'#e0506a',ring:'#d8485f',leg:'#e2908c'},
  white:{cap:'#ebe7df',cheek:'#efebe4',breast:'#e9e5dd',belly:'#ece8e0',back:'#e4e0d8',vent:'#efece6',flight:'#e6e2da',tail:'#e6e2da',beak:'#e4566e',ring:'#dc5268',leg:'#e59a95'},
  cinnamon:{cap:'#7d4a2f',cheek:'#f0e2d3',breast:'#b98c6a',belly:'#d8b292',back:'#a67856',vent:'#efe2d4',flight:'#946646',tail:'#6c3f28',beak:'#ee8090',ring:'#e0808a',leg:'#e6a09a'},
  cream:{cap:'#d3a368',cheek:'#f7eddb',breast:'#e9cfa4',belly:'#f0dabb',back:'#e0be8c',vent:'#f6ecdc',flight:'#d6b27e',tail:'#c8975c',beak:'#f08c9a',ring:'#e58d94',leg:'#e8a8a0'}};

class Bird{
  constructor(key,scene){
    this.key=key;const C=PLUMAGE[key],root=this.root=new THREE.Group(),lean=this.lean=new THREE.Group();root.add(lean);scene.add(root);
    const U=this.U={uTurn:{value:V(0,0,0)},uFluff:{value:0},uWet:{value:0},uBreath:{value:0},cCap:{value:lin(C.cap)},cCheek:{value:lin(C.cheek)},cBreast:{value:lin(C.breast)},cBelly:{value:lin(C.belly)},cBack:{value:lin(C.back)},cVent:{value:lin(C.vent)}};
    this.shells=[];
    const fur=(G,part,to)=>{const mk=()=>plume(new THREE.MeshStandardMaterial({roughness:.92,envMapIntensity:.75}),U,part);
      const a=new THREE.Mesh(G.base,mk());a.castShadow=a.receiveShadow=true;a.frustumCulled=false;a.customDepthMaterial=plume(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}),U,part);
      const b=new THREE.InstancedMesh(G.sh,mk(),LAYERS);for(let i=0;i<LAYERS;i++)b.setMatrixAt(i,new THREE.Matrix4());b.receiveShadow=true;b.frustumCulled=false;to.add(a,b);this.shells.push(b)};
    fur(BODYG,'body',lean);
    const std=(col,o={})=>new THREE.MeshStandardMaterial({color:lin(col),roughness:.6,...o}), mesh=(g,m,to,sh=true)=>{const q=new THREE.Mesh(g,m);q.castShadow=sh;q.receiveShadow=sh;to.add(q);return q};
    // 頭につく部品
    const head=this.head=new THREE.Group();head.position.copy(PIVOT);head.rotation.order='YXZ';lean.add(head);
    const bm=new THREE.MeshPhysicalMaterial({color:lin(C.beak),vertexColors:true,roughness:.36,clearcoat:.5,clearcoatRoughness:.35,side:THREE.DoubleSide});
    const bk=new THREE.Group();bk.position.copy(BEAK).sub(PIVOT);bk.position.z-=.022;bk.position.y+=.004;head.add(bk);mesh(BEAKU,bm,bk).rotation.x=.13;
    const bl=bm.clone();bl.color.multiplyScalar(.82);this.jaw=mesh(BEAKL,bl,bk);this.jaw.position.y=-.012;this.jaw.position.z=.004;
    this.lids=[];this.glints=[];
    for(const s of [1,-1]){const e=new THREE.Group();e.position.set(s*EYE.x,EYE.y,EYE.z).sub(PIVOT);e.lookAt(e.position.clone().add(V(s*.86,.1,.5)));e.position.addScaledVector(V(s*.8,.12,.58),-.012);head.add(e);
      mesh(new THREE.SphereGeometry(.034,24,18),new THREE.MeshPhysicalMaterial({color:lin('#120a08'),roughness:.08,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.6}),e,false);
      const r=mesh(new THREE.TorusGeometry(.034,.0068,10,28),std(C.ring,{roughness:.7}),e,false);r.position.z=.009;
      const gl=mesh(new THREE.SphereGeometry(.0075,10,8),new THREE.MeshBasicMaterial({color:0xffffff}),e,false);gl.position.set(-s*.009,.014,.03);this.glints.push(gl);
      const lid=[1,-1].map(d=>{const q=mesh(new THREE.SphereGeometry(.0365,22,10,0,Math.PI*2,0,Math.PI/2),std(key==='kuro'?'#7a6a60':C.cap,{roughness:.9}),e,false);q.userData.d=d;return q});this.lids.push(...lid)}
    // 翼（右側を作り、左は鏡写し）
    const fm=new THREE.MeshStandardMaterial({color:lin(C.flight),map:FEATHER,roughness:.75,side:THREE.DoubleSide}),basis=(n,l)=>{n.normalize();const y=l.normalize().clone().negate(),z=V().crossVectors(n,y).normalize();n.crossVectors(y,z);return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(n,y,z))};
    this.qFold=basis(V(.93,.1,-.12),V(-.1,-.78,-.6));this.qOpen=basis(V(0,1,0),V(1,.12,-.1));
    this.wings=[1,-1].map(s=>{const side=new THREE.Group();side.scale.x=s;lean.add(side);const w=new THREE.Group();w.position.set(.228,.55,-.03);side.add(w);fur(COVG,'wing',w);
      const f=[];for(let i=0;i<11;i++){const t=i/10,q=mesh(BLADE,fm,w);q.scale.set(.12,mixN(.36,.22,t),mixN(.075,.1,t));q.userData.t=t;f.push(q)}return{w,f}});
    // 尾
    this.tail=new THREE.Group();this.tail.position.set(0,.235,-.29);lean.add(this.tail);
    const tm=fm.clone();tm.color=lin(C.tail);this.tailF=[];
    for(let i=0;i<8;i++){const u=i/7*2-1,q=mesh(BLADE,tm,this.tail);q.scale.set(.1,.36-.03*Math.abs(u),.075);q.rotation.order='ZYX';q.userData.u=u;q.position.z=-.006*Math.abs(u);this.tailF.push(q)}
    // 足
    const lm=std(C.leg,{roughness:.55});this.legs=[-1,1].map(s=>{const l=new THREE.Group();l.position.set(s*.085,0,.035);root.add(l);
      const t=mesh(new THREE.CylinderGeometry(.013,.015,.13,10),lm,l);t.position.set(0,.07,-.012);t.rotation.x=.15;
      for(const [a,len] of [[-.42,.09],[0,.105],[.42,.09],[Math.PI,.07]]){const c=new THREE.CatmullRomCurve3([V(0,.012,0),V(0,.016,len*.45),V(0,.002,len*.85),V(0,-.028,len)]);const q=mesh(new THREE.TubeGeometry(c,10,.0115,7),lm,l);q.rotation.y=a;
        const k=mesh(new THREE.ConeGeometry(.007,.026,6),std('#b98f86'),q);k.position.set(0,-.036,len+.001);k.rotation.x=Math.PI}
      return l});
    // 姿勢の目標値(want)と今の値(p)。毎フレーム、今の値を目標へ近づける
    this.want={yaw:0,tilt:0,roll:0,crouch:0,hy:0,hp:0,hr:0,open:0,fluff:0,wet:0,shut:0,gape:0,tail:0};this.p={...this.want};
    this.pos=V(0,0,0);this.flap=0;this.air=0;this.shake=0;this.nib=0;this.run=0;this.stride=0;this.t=Math.random()*9;this.blink=2;
  }
  headPoint(){return this.root.localToWorld(V(0,.95,.05))}
  update(dt){
    const p=this.p,w=this.want;this.t+=dt;
    const rate={yaw:9,tilt:9,roll:9,crouch:16,hy:17,hp:12,hr:12,open:15,fluff:3,wet:3,shut:12,gape:22,tail:9};
    let dy=(w.yaw-p.yaw)%(Math.PI*2);if(dy>Math.PI)dy-=Math.PI*2;if(dy<-Math.PI)dy+=Math.PI*2;p.yaw+=dy*(1-Math.exp(-rate.yaw*dt));
    for(const k in w)if(k!=='yaw')p[k]+=(w[k]-p[k])*(1-Math.exp(-rate[k]*dt));
    this.blink-=dt;if(this.blink<-.13)this.blink=1.5+Math.random()*4;
    const shut=Math.max(p.shut,this.blink<0?1:0),nib=this.nib?Math.sin(this.t*17)*this.nib:0,sh=this.shake?Math.sin(this.t*62)*this.shake:0;
    this.root.position.copy(this.pos);this.root.position.y-=p.crouch*.05;this.root.rotation.set(0,p.yaw+sh*.12,0);
    this.lean.rotation.set(p.tilt,0,p.roll+sh*.1);this.root.updateMatrixWorld();
    const U=this.U,slow=p.shut>.5?1.5:2.5;U.uBreath.value=Math.sin(this.t*slow);U.uFluff.value=p.fluff+(this.shake?.4:0);U.uWet.value=p.wet;
    U.uTurn.value.set(p.hp+nib*.16,p.hy+sh*.3,p.hr);this.head.rotation.set(p.hp+nib*.16,p.hy+sh*.3,p.hr);
    this.jaw.rotation.x=.06+p.gape*.42+(this.nib?Math.max(0,nib)*.16:0);
    for(const l of this.lids){const d=l.userData.d;l.rotation.x=d>0?mixN(-1.25,.75,shut):mixN(Math.PI+1.05,Math.PI-.35,shut)}
    for(const g of this.glints)g.visible=shut<.5;
    const fl=Math.sin(this.flap),o=p.open;
    for(const {w:g,f} of this.wings){g.quaternion.copy(this.qFold).slerp(this.qOpen,o);
      if(o>.02)g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),(fl*.95+.25)*o));
      g.position.set(mixN(.228,.18,o),.55,-.03);
      for(const q of f){const t=q.userData.t,a=mixN(mixN(-.02,.2,t),mixN(.15,1.72,t),o);q.rotation.x=a;q.position.set(mixN(.012+.018*(1-t)-.02,-.002*t*10,o),-mixN(mixN(.17,.06,t),mixN(.27,.02,t),o),mixN(mixN(.02,-.05,t),-.02,o));q.scale.y=mixN(mixN(.36,.22,t),mixN(.4,.3,t),o)}}
    this.tail.rotation.set(.98+p.tail*.5-o*.5+(this.shake?sh*.1:0),0,0);
    for(const q of this.tailF){q.rotation.set(0,Math.PI/2,q.userData.u*(.06+.3*o))}
    for(const l of this.legs){l.rotation.x=this.air*1.1+(this.run?Math.sin(this.stride+(l===this.legs[0]?0:Math.PI))*.95*this.run:0);l.position.y=this.air*.05+p.crouch*.05}
  }
}
