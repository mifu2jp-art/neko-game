/* 猫トイレの掃除。ボタンを1回押すと、最後まで自動で進むムービーとして見せる。
   前半はフンと猫砂（ふだんから使う）、後半は掃除の場面。猫砂は1枚ずつ、押されて積もり、落ちる動きを計算する。 */
/* ---- フン ---- */
const MESS={max:40, wait:[80,170], hour:2.2, dirty:12};              // たまる上限、起きている間の間隔（秒）、留守中に増える数（1時間）、汚れたとみなす数
const mergeGeo=list=>{const P=[],N=[],K=[],I=[];let o=0;for(const [g,c] of list){const p=g.attributes.position,n=g.attributes.normal,q=lin(c),ix=g.index;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));K.push(q.r,q.g,q.b)}for(let i=0;i<ix.count;i++)I.push(ix.getX(i)+o);o+=p.count}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);return g};
const DROP=(()=>{const cu=new THREE.CatmullRomCurve3([V(-.15,.04,.01),V(-.05,.045,-.02),V(.06,.042,.015),V(.15,.038,-.01)]),t=new THREE.TubeGeometry(cu,30,1,9),q=t.attributes.position;
  for(let i=0;i<=30;i++){const c=cu.getPointAt(i/30),k=.047*Math.sqrt(Math.max(.02,1-Math.pow(Math.abs(i/15-1),5)))*(1-.16*Math.pow(Math.abs(Math.sin(i*.52)),6));for(let j=0;j<=9;j++){const n=i*10+j;q.setXYZ(n,c.x+(q.getX(n)-c.x)*k,c.y+(q.getY(n)-c.y)*k,c.z+(q.getZ(n)-c.z)*k)}}t.computeVertexNormals();
  const m=new THREE.InstancedMesh(mergeGeo([[t,'#5b3b22']]),new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.7}),MESS.max+4);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;C.tray.add(m);m.material.userData.e=1;mats.add(m.material);return m})();
const falls=[];                                                     // 落ちている途中のフン
function drawMess(){let n=0;const put=(x,y,z,r)=>{O.position.set(x,y,z);O.rotation.set(0,r,0);O.scale.setScalar(1+.15*Math.sin(r*7));O.updateMatrix();DROP.setMatrixAt(n++,O.matrix)};
  for(const [x,z,r] of S.mess)put(x/100,.082,z/100,r/10);for(const f of falls)put(f.x,f.y,f.z,f.r);DROP.count=n;DROP.instanceMatrix.needsUpdate=true}
function addMess(x,z){if(S.mess.length>=MESS.max)return;S.mess.push([Math.round(clamp(x,-1.6,1.6)*100),Math.round(clamp(z,-1.1,1.1)*100),Math.floor(Math.random()*62)])}
// 留守の間のフンは、砂箱の中に散らす
function awayMess(h){const e=h*MESS.hour;let n=Math.floor(e)+(Math.random()<e%1?1:0);while(n-->0&&S.mess.length<MESS.max)addMess(rnd(-1.4,1.4),rnd(-.9,.9))}
// 部屋の座標から、猫トイレの中の座標へ
const inLit=p=>V((p.x-LIT.x)/LIT.k,(p.y-LIT.y)/LIT.k,(p.z-LIT.z)/LIT.k);
LIFE.poop=async(a,w)=>{const b=a.b,o=ACT2.find(q=>q!==a);if(o.spot?.on==='l')return;   // 先客がいるときは待つ
  const side=rnd(-.18,.18),s={id:'l',on:'l',x:LIT.x+side,y:LIT.y+.02,z:LIT.z+.1,yaw:rnd(-.25,.25)};await a.leap(w,s);
  a.set({yaw:s.yaw,tilt:.42,hp:.5});b.stride=0;for(let i=0;i<4;i++){a.set({paw:i%2?1:.2});sfx('scratch',a.k);await w(.32)}
  a.set({paw:0,tilt:.4,crouch:.45,tail:.7,hp:-.1});await w(1);const y=b.p.yaw,p=inLit(V(b.pos.x-Math.sin(y)*.2,b.pos.y+.12,b.pos.z-Math.cos(y)*.2));falls.push({x:clamp(p.x,-1.6,1.6),y:p.y,z:clamp(p.z,-1.1,1.1),v:0,r:rnd(0,6)});sfx('drop',a.k);
  await w(.7);a.set({yaw:s.yaw+.4,tilt:.42,hp:.55,crouch:0,tail:.2});for(let i=0;i<4;i++){a.set({paw:i%2?1:.2});sfx('scratch',a.k);await w(.3)}
  a.calm();murmur(`${nm(a.k)}がトイレを使いました`);await a.leap(w,spot(pick(['f1','f2'])))};
function messTick(dt){if(!falls.length)return;for(let i=falls.length-1;i>=0;i--){const f=falls[i];f.v+=9*dt;f.y-=f.v*dt;if(f.y<=.09){falls.splice(i,1);addMess(f.x,f.z);save();sfx('plop')}}drawMess()}
const messText=()=>S.mess.length>=MESS.dirty?'フンがたまっています。掃除をしましょう':S.mess.length?'まだきれいです':'掃除したてで、ぴかぴかです';

/* ---- 掃除の道具と舞台（初めて掃除するときに一度だけ作る） ---- */
let cl=null,CS=null;const OUT=2.5;                                  // OUT: トレーを手前に引き出す距離
const FW=768,FH=542;                                                // 床の絵の細かさ
function buildCleanup(){
  const g=new THREE.Group();g.visible=false;C.litter.add(g);const T=C.tray,phys=(c,o={})=>new THREE.MeshPhysicalMaterial({color:lin(c),roughness:.5,...o});
  const mesh=(geo,m,to=g,x=0,y=0,z=0,cast=true)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=cast;q.receiveShadow=true;to.add(q);return q};
  const uvXZ=(geo,k)=>{const p=geo.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){u[i*2]=p.getX(i)*k;u[i*2+1]=(p.getZ(i)+p.getY(i)*.6)*k}geo.setAttribute('uv',new THREE.BufferAttribute(u,2));return geo};
  const grain=(n,a,b,s,rep)=>canvasTex(256,256,(c,w,h)=>{c.fillStyle='#808080';c.fillRect(0,0,w,h);for(let i=0;i<n;i++){const v=a+Math.random()*(b-a)|0;c.fillStyle=`rgba(${v},${v},${v},.5)`;const r=s*(.5+Math.random());c.beginPath();c.arc(Math.random()*w,Math.random()*h,r,0,7);c.fill()}},rep);
  // 砂箱の底。汚れ（色）と、ぬれ具合（つや）を別々の絵で持つ
  const cv=()=>{const c=document.createElement('canvas');c.width=FW;c.height=FH;return c},base=cv(),stain=cv(),map=cv(),wet=cv();
  {const c=base.getContext('2d');c.fillStyle='#71897f';c.fillRect(0,0,FW,FH);for(let i=0;i<260;i++){const x=Math.random()*FW,y=Math.random()*FH,a=Math.random()*6.3,l=10+Math.random()*70;c.strokeStyle=Math.random()<.5?'rgba(255,255,255,.16)':'rgba(120,105,85,.09)';c.lineWidth=.8;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*l*.5+4,y+Math.sin(a)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()}}
  const tm=new THREE.CanvasTexture(map),tw=new THREE.CanvasTexture(wet);tm.encoding=THREE.sRGBEncoding;tm.anisotropy=8;for(const t of [tm,tw])t.generateMipmaps=false,t.minFilter=THREE.LinearFilter;
  const floor=mesh(new THREE.PlaneGeometry(CAGE.W,CAGE.D),new THREE.MeshPhysicalMaterial({map:tm,roughness:1,roughnessMap:tw,envMapIntensity:1.6}),T,0,.016,0,false);floor.rotation.x=-Math.PI/2;floor.visible=false;
  // ぬれた床への映り込み。床の下から見上げた絵を小さく描き、つやのある所にだけ重ねる
  const rt=new THREE.WebGLRenderTarget(512,512),mir={rt,cam:new THREE.PerspectiveCamera(),m:new THREE.Matrix4()};
  floor.material.onBeforeCompile=s=>{s.uniforms.tRef={value:rt.texture};s.uniforms.mRef={value:mir.m};
    s.vertexShader='uniform mat4 mRef;varying vec4 vRef;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvRef=mRef*modelMatrix*vec4(transformed,1.);');
    s.fragmentShader='uniform sampler2D tRef;varying vec4 vRef;\n'+s.fragmentShader.replace('#include <output_fragment>',`float wt=1.-smoothstep(.12,.5,roughnessFactor);float fr=.05+.95*pow(1.-clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.),4.);vec2 ru=vRef.xy/vRef.w;float bl=.004+.02*roughnessFactor;
      vec3 rc=texture2D(tRef,ru).rgb*.28+(texture2D(tRef,ru+vec2(bl,0.)).rgb+texture2D(tRef,ru-vec2(bl,0.)).rgb+texture2D(tRef,ru+vec2(0.,bl*2.)).rgb+texture2D(tRef,ru-vec2(0.,bl*2.)).rgb)*.18;
      outgoingLight=mix(outgoingLight*mix(1.,.72,wt),rc,clamp(fr*1.5*wt,0.,.8));
      #include <output_fragment>`)};
  // 手ぼうき：木の台、しなる毛
  const brush=new THREE.Group();g.add(brush);const rb=(x,y,z,c,h,r)=>{const a=Math.max(Math.abs(x-c[0])-h[0]+r,0),b=Math.max(Math.abs(y-c[1])-h[1]+r,0),d=Math.max(Math.abs(z-c[2])-h[2]+r,0);return Math.hypot(a,b,d)-r};
  const wood=new THREE.MeshPhysicalMaterial({map:WOOD('#b9824e','#4a2810',[1,1]),roughness:.42,clearcoat:.55,clearcoatRoughness:.28});
  mesh(uvXZ(sculpt((x,y,z)=>smin(rb(x,y,z,[0,.33,0],[.55,.055,.13],.05),smin(cap(x,y,z,[0,.35,.05],[0,.45,.42],.075,.05),cap(x,y,z,[0,.45,.42],[0,.56,.98],.05,.068),.05),.1),[-.62,.2,-.2],[.62,.7,1.12],.024),.9),wood,brush);
  const bend={value:new THREE.Vector2()},bm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7});
  const hook=m=>{m.onBeforeCompile=s=>{s.uniforms.uBend=bend;s.vertexShader='uniform vec2 uBend;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;float hh=clamp(-position.y/.27,0.,1.);transformed.xz+=uBend*hh*hh;transformed.y+=dot(uBend,uBend)*1.3*hh*hh;')};return m};
  const bg=new THREE.CylinderGeometry(.0085,.0045,.27,5,4);bg.translate(0,-.135,0);const NB=44*9,br=new THREE.InstancedMesh(bg,hook(bm),NB);br.customDepthMaterial=hook(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}));
  {const cs=['#2b2320','#3a2f29','#6b5646','#1f1a18'].map(lin);for(let i=0;i<NB;i++){const u=(i%44)/43*2-1,v=Math.floor(i/44)/8*2-1;O.position.set(u*.51+rnd(-.01,.01),.29,v*.1+rnd(-.008,.008));O.rotation.set(v*-.2+rnd(-.09,.09),0,u*.17+rnd(-.09,.09));O.scale.set(1,1+rnd(-.05,.04),1);O.updateMatrix();br.setMatrixAt(i,O.matrix);br.setColorAt(i,cs[i*7%4])}}br.castShadow=true;br.receiveShadow=true;brush.add(br);
  // 手。にぎる手と、布に添える手
  const skinB=grain(5200,70,190,1.1,[3,3]),skin=new THREE.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.56,bumpMap:skinB,bumpScale:.0035,sheen:.35,sheenColor:new THREE.Color(.5,.17,.1),emissive:lin('#5a1a0c'),emissiveIntensity:.1});
  const paint=(geo,red)=>{const p=geo.attributes.position,k=new Float32Array(p.count*3),a=lin('#e3ab8a'),b=lin('#d5806a'),q=new THREE.Color();for(let i=0;i<p.count;i++){let m=0;for(const [x,y,z,r] of red)m=Math.max(m,1-Math.hypot(p.getX(i)-x,p.getY(i)-y,p.getZ(i)-z)/r);q.copy(a).lerp(b,clamp(m)*.62);k[i*3]=q.r;k[i*3+1]=q.g;k[i*3+2]=q.b}geo.setAttribute('color',new THREE.BufferAttribute(k,3));return uvXZ(geo,1)};
  const nailM=phys('#f0bfae',{roughness:.22,clearcoat:.6}),sleeveT=canvasTex(256,256,(c,w,h)=>{c.fillStyle='#5d7089';c.fillRect(0,0,w,h);for(let i=0;i<w;i+=4)for(let j=0;j<h;j+=4){const v=(i+j)/4%4<2;c.fillStyle=v?'rgba(255,255,255,.1)':'rgba(10,20,40,.13)';c.fillRect(i,j,3,3)}},[12,5]);
  const sleeve=(to,a,b)=>{const cu=new THREE.CatmullRomCurve3([a,a.clone().lerp(b,.5).add(V(0,.02,0)),b]),n=90,geo=new THREE.TubeGeometry(cu,n,.19,28),p=geo.attributes.position;for(let i=0;i<=n;i++){const c=cu.getPointAt(i/n),l=i/n,k0=1+.3*l+(i<5?.045:0);for(let j=0;j<=28;j++){const q=i*29+j,a=j/28*Math.PI*2,k=k0+(i<6?0:.05*(1-Math.abs(Math.sin(i*.42+Math.sin(a*2+i*.13)*1.3)))*(.6+.4*Math.sin(a+i*.2))+.02*Math.sin(i*.9-a*3)),o=V(p.getX(q),p.getY(q),p.getZ(q)).sub(c).multiplyScalar(k).add(c);p.setXYZ(q,o.x,o.y,o.z)}}geo.computeVertexNormals();mesh(geo,new THREE.MeshStandardMaterial({map:sleeveT,bumpMap:sleeveT,bumpScale:.004,roughness:.92,side:THREE.DoubleSide}),to)};
  const chain=(x,y,z,p,r)=>{let d=9;for(let i=1;i<p.length;i++)d=smin(d,cap(x,y,z,p[i-1],p[i],r[i-1],r[i]),.022);return d};
  const grip=new THREE.Group();brush.add(grip);grip.position.set(0,.5,.72);grip.rotation.x=-.19;
  {const F=[-.235,-.085,.06,.19].map((z,i)=>[[.1,.155-.012*i,z+.02],[.235,.1-.012*i,z-.005],[.2,-.055,z-.012],[.045,-.105,z]]);
   const f=(x,y,z)=>{let d=ell(x,y,z,[.035,.115,.12],[.175,.085,.33]);d=smin(d,ell(x,y,z,[.1,.13,-.02],[.09,.065,.27]),.08);d=smin(d,cap(x,y,z,[.02,.1,.32],[.03,.12,.75],.135,.125),.14);
     for(let i=0;i<4;i++)d=smin(d,chain(x,y,z,F[i],[.072,.07,.066,.058].map(r=>r*(i===3?.86:1))),.035);
     return smin(d,chain(x,y,z,[[-.09,.09,.24],[-.165,.06,.04],[-.125,.045,-.17],[-.075,.04,-.3]],[.085,.074,.066,.052]),.05)};
   mesh(paint(sculpt(f,[-.32,-.24,-.42],[.38,.32,.82],.021),[...F.map(q=>[...q[0],.13]),...F.map(q=>[...q[1],.1]),[-.165,.06,.04,.13],[-.075,.04,-.3,.12]]),skin,grip);const n=mesh(new THREE.SphereGeometry(1,20,14),nailM,grip,-.083,.082,-.288);n.scale.set(.034,.016,.045);n.rotation.set(.12,.2,.25);sleeve(grip,V(.03,.115,.58),V(1.5,.6,7.5))}
  const flat=new THREE.Group();g.add(flat);
  {const X=[-.215,-.075,.07,.205],L=[.47,.54,.5,.38],F=X.map((x,i)=>[[x*.86,.125,-.1],[x*1.05,.128,-.1-L[i]*.45],[x*1.13,.085,-.1-L[i]*.76],[x*1.16,.045,-.1-L[i]]]);
   const f=(x,y,z)=>{let d=ell(x,y,z,[0,.095,.13],[.3,.082,.3]);d=smin(d,cap(x,y,z,[.01,.1,.34],[.03,.16,.8],.14,.125),.16);for(let i=0;i<4;i++)d=smin(d,chain(x,y,z,F[i],[.074,.066,.061,.05].map(r=>r*(i===3?.86:1))),.03);
     return smin(d,chain(x,y,z,[[-.2,.09,.22],[-.36,.075,.04],[-.44,.06,-.12],[-.46,.045,-.22]],[.09,.074,.064,.052]),.055)};
   mesh(paint(sculpt(f,[-.6,-.04,-.74],[.4,.3,.86],.021),[...F.map(q=>[...q[0],.12]),...F.map(q=>[...q[1],.09]),...F.map(q=>[...q[3],.1]),[-.36,.075,.04,.12],[-.46,.045,-.22,.1]]),skin,flat);
   F.forEach((q,i)=>{const n=mesh(new THREE.SphereGeometry(1,18,12),nailM,flat,q[3][0],q[3][1]+.036,q[3][2]+.0);n.scale.set(.033,.017,.044);n.rotation.x=-.42});const n=mesh(new THREE.SphereGeometry(1,18,12),nailM,flat,-.467,.083,-.215);n.scale.set(.034,.017,.044);n.rotation.set(-.2,.1,.15);sleeve(flat,V(.02,.13,.64),V(.95,1.5,4.4))}
  // 折りたたんだ布。動きに遅れてしわが寄る
  const NX=34,NZ=26,cg=new THREE.PlaneGeometry(1.08,.86,NX,NZ);cg.rotateX(-Math.PI/2);const clothB=grain(7000,60,200,1.3,[7,6]),cloth=mesh(cg,new THREE.MeshPhysicalMaterial({color:lin('#5fa9c4'),roughness:.93,bumpMap:clothB,bumpScale:.012,sheen:.7,sheenColor:new THREE.Color(.35,.6,.7),side:THREE.DoubleSide}),g);const rest=Float32Array.from(cg.attributes.position.array);
  // 金属のちりとり
  const pan=new THREE.Group();g.add(pan);const steelT=canvasTex(256,256,(c,w,h)=>{c.fillStyle='#b9bcc0';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){const v=150+Math.random()*90|0;c.fillStyle=`rgba(${v},${v},${v+4},.3)`;c.fillRect(0,Math.random()*h,w,.6+Math.random())}}),steel=new THREE.MeshPhysicalMaterial({map:steelT,metalness:.9,roughness:.34,envMapIntensity:1.15,side:THREE.DoubleSide});
  {const q=mesh(new THREE.BoxGeometry(3.5,.02,1.02),steel,pan,0,-.262,.5);mesh(new THREE.BoxGeometry(3.5,.34,.025),steel,pan,0,-.1,1.02).rotation.x=.2;for(const s of [1,-1]){const sh=new THREE.Shape();sh.moveTo(0,-.27);sh.lineTo(1.04,-.27);sh.lineTo(1.08,.07);sh.closePath();const e=new THREE.ExtrudeGeometry(sh,{depth:.024,bevelEnabled:false});const m=mesh(e,steel,pan,s*1.75+.012,0,0);m.rotation.y=-Math.PI/2}
   const rim=mesh(new THREE.CylinderGeometry(.022,.022,3.52,10),steel,pan,0,.07,1.055);rim.rotation.z=Math.PI/2}
  // 猫砂の紙袋
  const bag=new THREE.Group();g.add(bag);{const kraft=canvasTex(256,256,(c,w,h)=>{c.fillStyle='#b58a5b';c.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const v=Math.random();c.fillStyle=v<.5?'rgba(90,60,30,.12)':'rgba(255,225,180,.13)';c.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*9,.8)}}),geo=new THREE.CylinderGeometry(.5,.52,1.5,96,60,true),p=geo.attributes.position;
     for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),k=Math.pow(Math.pow(Math.abs(Math.cos(a)),5)+Math.pow(Math.abs(Math.sin(a)),5),-.2),tr=q=>Math.abs(((q%1)+1)%1-.5)*2,c=.03*tr(y*.9+a*.35)+.024*tr(y*1.7-a*.62+.3)+.016*tr(a*1.3+y*.5)+.012*tr(y*3.1+a*.9)-.04;p.setXYZ(i,Math.cos(a)*(.52*k+c),y+(y>.6?.03*Math.sin(a*5):0),Math.sin(a)*(.3*k+c))}geo.computeVertexNormals();mesh(geo,new THREE.MeshStandardMaterial({map:kraft,bumpMap:kraft,bumpScale:.01,roughness:.9,side:THREE.DoubleSide}),bag);const fill=mesh(new THREE.PlaneGeometry(.96,.54),C.chips.material,bag,0,.32,0,false);fill.rotation.x=-Math.PI/2}
  // 霧吹きの水
  const mist=new THREE.InstancedMesh(new THREE.SphereGeometry(.011,6,5),phys('#e9f7fb',{roughness:.05,envMapIntensity:2,transparent:true,opacity:.75}),160);mist.frustumCulled=false;mist.count=0;g.add(mist);
  g.traverse(o=>{const m=o.material;if(m&&'envMapIntensity'in m&&!mats.has(m)){m.userData.e=m.envMapIntensity;mats.add(m)}});floor.material.userData.e=1.6;mats.add(floor.material);envNow=-1;
  return{g,floor,base,stain,map,wet,tm,tw,brush,bend,flat,cloth,rest,NX,NZ,pan,bag,mist,mir}}

function mirror(){const M=CS.mir,m=M.cam,h=LIT.y+.016*LIT.k;m.projectionMatrix.copy(cam.projectionMatrix);m.position.set(cam.position.x,2*h-cam.position.y,cam.position.z);const d=cam.getWorldDirection(V(0,0,0));m.up.set(0,-1,0);{const u=V(0,1,0).applyQuaternion(cam.quaternion);m.up.set(u.x,-u.y,u.z)}m.lookAt(m.position.x+d.x,m.position.y-d.y,m.position.z+d.z);m.updateMatrixWorld();m.matrixWorldInverse.copy(m.matrixWorld).invert();
  M.m.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
  const was=R.shadowMap.autoUpdate;C.tray.visible=CS.pan.visible=CS.mist.visible=false;R.shadowMap.autoUpdate=false;R.setRenderTarget(M.rt);R.clear();R.render(scene,m);R.setRenderTarget(null);R.shadowMap.autoUpdate=was;C.tray.visible=CS.mist.visible=true}
/* ---- 猫砂の動き ---- */
const GX=40,GZ=28,H1=new Float32Array(GX*GZ),H2=new Float32Array(GX*12);
const gi=(x,z)=>clamp(Math.floor((x/CAGE.W+.5)*GX),0,GX-1)+GX*clamp(Math.floor((z/CAGE.D+.5)*GZ),0,GZ-1),pi2=(x,z)=>clamp(Math.floor((x/3.5+.5)*GX),0,GX-1)+GX*clamp(Math.floor((z-1.25)*12),0,11);
function chipSim(c,dt){                                              // c.b: ほうき {x,z,vx,vz,on}
  const F=C.chipF,b=c.b;H1.fill(0);H2.fill(0);for(const f of F){if(f.st===0)H1[gi(f.x,f.z)]++;else if(f.st===2)H2[pi2(f.x,f.z)]++}
  for(const f of F){
    if(f.st===3)continue;
    if(f.st===0){
      if(b.on){const dx=f.x-b.x,dz=f.z-b.z;if(Math.abs(dx)<.54&&dz<.17&&dz>-.2-Math.max(0,b.vz)*dt){const to=.17+f.r*.16;if(f.k||Math.random()>.012){f.z=b.z+to*(b.vz>=0?1:-1);f.x+=dx*.02+rnd(-.012,.012);f.ry+=rnd(-.5,.5);f.rx=rnd(-.7,.7);f.rz=rnd(-.7,.7)}}}
      const i=gi(f.x,f.z),h=H1[i],ix=i%GX,iz=i/GX|0;                   // 積もりすぎた所からは、低い隣へ崩れる
      if(h>3&&f.r>.4){let best=h-2.5,mx=0,mz=0;for(const [a,d] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=ix+a,Z=iz+d;if(X<0||X>=GX||Z<0||Z>=GZ)continue;const q=H1[X+Z*GX];if(q<best){best=q;mx=a;mz=d}}if(mx||mz){f.x+=mx*rnd(.01,.05);f.z+=mz*rnd(.01,.05)}}
      f.x=clamp(f.x,-1.65,1.65);f.z=Math.max(-1.15,f.z);
      if(f.z>1.19&&c.open){f.st=1;f.vx=rnd(-.15,.15);f.vy=rnd(-.1,.5);f.vz=rnd(.5,1.5)}else f.z=Math.min(f.z,c.open?1.25:1.15);
      const ty=.022+f.r*Math.min(h,26)*.0125;f.y+=(ty-f.y)*(1-Math.exp(-22*dt));f.dk=.5+.5*Math.min(1,(f.r+.12)*(h>2?1:2))}
    else if(f.st===2){f.y+=(-.235+f.r*Math.min(H2[pi2(f.x,f.z)],40)*.011-f.y)*(1-Math.exp(-14*dt));f.dk=.5+.5*Math.min(1,f.r+.15)}
    else{f.vy-=8*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;f.rx+=f.sp*dt;f.rz+=f.sp*.7*dt;f.dk=1;
      if(f.st===1&&f.y<-.16){f.st=2;f.z=clamp(f.z,1.32,2.2);f.x=clamp(f.x,-1.68,1.68);f.rx=rnd(-.6,.6);f.rz=rnd(-.6,.6)}
      if(f.st===4&&f.y<.03){f.st=0;f.x=clamp(f.x+rnd(-.1,.1),-1.64,1.64);f.z=clamp(f.z+rnd(-.1,.1),-1.13,1.13);f.y=.03;f.rx=rnd(-.35,.35);f.rz=rnd(-.35,.35)}}}
  C.chipDraw()}

/* ---- ムービーの進行 ---- */
const ease=(t,a,b)=>sstep(a,b,t),CLEN=28.5;
// カメラ割り。[始まり, 終わり, 始めの構図, 終わりの構図]。構図=[見る点x,y,z, 写す幅, 写す高さ, 見下ろす角度, 回り込み]
const CUTS=[[0,3.3,[0,1.75,.4,4.1,4.6,.12,0],[0,.1,2.75,4,3.3,.86,0]],
  [3.3,6.1,[-.35,0,2.75,3.5,2.7,.8,-.32],[-.1,0,2.8,3.2,2.5,.72,-.2]],
  [6.1,8.2,[.35,.1,3.1,1.75,1.5,.36,.62],[.45,.05,3.4,1.95,1.6,.42,.5]],
  [8.2,11.3,[.35,-.05,3.9,2.9,2,.62,-.35],[.1,-.05,3.8,3.5,2.3,.7,-.12]],
  [11.3,13.2,[-.35,0,2.5,2.5,1.7,.5,.35],[-.25,0,2.6,2.3,1.6,.46,.25]],
  [13.2,15.6,[-.2,.05,2.75,2.5,1.8,.55,-.4],[.1,.05,2.8,2.4,1.7,.5,-.25]],
  [15.6,17.6,[.3,.05,2.8,2.1,1.5,.36,-.5],[.2,0,2.7,2.6,1.7,.36,-.3]],
  [17.6,19,[0,0,2.6,3.6,2.2,.44,-.3],[0,0,2.6,3.6,2.2,.5,-.12]],
  [19,22.6,[-.4,.32,2.6,2.7,1.9,.34,.42],[.35,.25,2.6,2.7,1.9,.4,.2]],
  [22.6,25.2,[0,0,2.7,3.9,2.9,.95,0],[0,0,2.7,3.9,3,.85,0]],
  [25.2,28.5,[0,.4,2.2,4.1,3.6,.6,0],[0,1.98,.2,3.75,5.05,.05,0]]];
// 構図は猫トイレの中の寸法で書き、ここで部屋の寸法に直す（最初と最後の部屋全体の構図だけは、部屋の寸法のまま）
const litP=p=>[p[0]*LIT.k+LIT.x,p[1]*LIT.k+LIT.y,p[2]*LIT.k+LIT.z,p[3]*LIT.k,p[4]*LIT.k,p[5],p[6]];
function cutCam(t){const q=CUTS.find(c=>t<c[1])||CUTS[CUTS.length-1],k=sstep(q[0],q[1],t)*.6+clamp((t-q[0])/(q[1]-q[0]))*.4,A0=q===CUTS[0]?q[2]:litP(q[2]),B0=q===CUTS[CUTS.length-1]?q[3]:litP(q[3]),p=A0.map((v,i)=>mixN(v,B0[i],k)),tn=Math.tan(cam.fov*Math.PI/360),d=Math.max(p[3]/2/(tn*cam.aspect),p[4]/2/tn)+.12;
  cam.position.set(p[0]+Math.sin(p[6])*Math.cos(p[5])*d,p[1]+Math.sin(p[5])*d,p[2]+Math.cos(p[6])*Math.cos(p[5])*d);cam.lookAt(p[0],p[1],p[2])}
function stainSpot(c,x,y,r){const q=c.createRadialGradient(x,y,r*.15,x,y,r);q.addColorStop(0,'rgba(74,48,26,.9)');q.addColorStop(.45,'rgba(84,76,40,.75)');q.addColorStop(.8,'rgba(120,106,66,.45)');q.addColorStop(1,'rgba(120,106,66,0)');c.fillStyle=q;c.beginPath();c.ellipse(x,y,r,r*.82,x,0,7);c.fill();}
const fx=x=>(x/CAGE.W+.5)*FW,fz=z=>(z/CAGE.D+.5)*FH;
function startCleanup(){if(!CS)CS=buildCleanup();const D=CS,s=D.stain.getContext('2d');s.clearRect(0,0,FW,FH);
  for(let i=0;i<46;i++){const x=Math.random()*FW,y=Math.random()*FH,r=20+Math.random()*70,q=s.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(112,90,52,.26)');q.addColorStop(1,'rgba(112,90,52,0)');s.fillStyle=q;s.fillRect(x-r,y-r,r*2,r*2)}
  for(let i=0;i<900;i++){s.fillStyle=`rgba(${150+Math.random()*50|0},${112+Math.random()*40|0},70,.5)`;s.fillRect(Math.random()*FW,Math.random()*FH,1+Math.random()*2.4,1+Math.random()*1.6)}
  for(const [x,z] of S.mess)stainSpot(s,fx(x/100),fz(z/100),9+Math.random()*8);
  const w=D.wet.getContext('2d');w.fillStyle='rgb(0,150,0)';w.fillRect(0,0,FW,FH);
  C.ball.visible=false;D.g.visible=D.floor.visible=true;C.chips.castShadow=true;for(const k of ['brush','flat','cloth','pan','bag'])D[k].visible=false;
  const F=C.chipF;for(const f of F){f.st=0;f.k=0}for(let i=0;i<S.mess.length;i++)cl.poop.push({x:S.mess[i][0]/100,z:S.mess[i][1]/100,y:.082,r:S.mess[i][2]/10,st:0,vy:0});
  const q=sun.shadow.camera;Object.assign(q,{left:-1.5,right:1.5,top:1.5,bottom:-1.5});q.updateProjectionMatrix();sun.target.position.set(LIT.x,.2,LIT.z+.75);sun.position.set(LIT.x-3.2,5.4,LIT.z+5.2);cam.near=.12;cam.updateProjectionMatrix();
  if(!D.warm){D.warm=true;for(const k of ['brush','flat','cloth','pan','bag'])D[k].visible=true;D.mist.count=1;mirror();R.render(scene,cam);for(const k of ['brush','flat','cloth','pan','bag'])D[k].visible=false;D.mist.count=0}}
function endCleanup(){const D=CS;C.ball.visible=true;D.g.visible=D.floor.visible=false;C.chips.castShadow=false;C.chipReset();C.tray.position.z=0;C.flap.rotation.x=0;const q=sun.shadow.camera;Object.assign(q,{left:-3,right:3,top:3.4,bottom:-3.2});q.updateProjectionMatrix();sun.target.position.set(0,1.9,0);sun.position.set(-3.4,6.2,5);cam.near=.5;cam.updateProjectionMatrix()}
// ほうきの5回のひと掃き、布の道すじ、袋の動き
const SW0=3.35,SWT=1.5,LANE=[-1.24,-.6,.04,.68,1.26];
const WIPE=new THREE.CatmullRomCurve3([[-1.5,-.8],[-.2,-.86],[1.12,-.78],[1.2,-.42],[0,-.3],[-1.1,-.26],[-1.16,.1],[0,.18],[1.1,.2],[1.16,.62],[0,.72],[-1.1,.76]].map(([x,z])=>V(x,0,z)));
function cleanTick(dt){
  const c=cl,D=CS;c.t+=dt;const t=c.t,T=C.tray;
  T.position.z=OUT*(ease(t,.6,2.4)-ease(t,25.3,27));C.flap.rotation.x=1.75*(ease(t,2.4,3)-ease(t,24.4,25.1));c.open=t>2.9&&t<11.3;const z0=T.position.z;
  // 1. 掃き出す
  D.pan.visible=t>2.2&&t<11.9;D.pan.position.set(0,0,z0+1.27+1.6*(1-ease(t,2.4,3.1)));
  const n=Math.floor((t-SW0)/SWT),u=((t-SW0)/SWT)%1,on=t>2.7&&t<11.3;D.brush.visible=on;
  if(on){const i=clamp(n,0,4),down=n>=0&&n<5&&u<.68,L=LANE[i],nx=LANE[Math.min(4,i+1)];let x,z,y;
    if(n<0){const k=ease(t,2.7,SW0);x=L;z=mixN(1.2,-.98,k);y=mixN(1.2,.03,k*k)}else if(n>4){const k=(t-SW0-5*SWT);x=1.26;z=1.38+k;y=k*1.6}else if(down){const k=u/.68;x=L+.03*Math.sin(k*5);z=mixN(-.98,1.36,k*k*(3-2*k)*.75+k*.25);y=.012}else{const k=(u-.68)/.32;x=mixN(L,nx,sstep(0,1,k));z=mixN(1.36,i<4?-.98:1.5,sstep(0,1,k));y=.012+Math.sin(k*Math.PI)*.42}
    const vz=(z-c.b.z)/dt,vx=(x-c.b.x)/dt;c.b={x,z,vx,vz,on:down&&vz>0};D.brush.position.set(x,y,z+z0);D.brush.rotation.set(down?.05:-.1,.05*Math.sin(t*2),.02*Math.sin(t*5));const bx=down?-clamp(vx*.03,-.05,.05):0,bz=down?-clamp(.05+vz*.035,0,.15):0;D.bend.value.lerp(c.v2.set(bx,bz),1-Math.exp(-16*dt))}else c.b.on=false;
  c.sweep=c.b.on?1:0;
  if(t<11.4||t>19)chipSim(c,Math.min(dt,.04));
  for(const p of c.poop){if(p.st===0){const dx=p.x-c.b.x,dz=p.z-c.b.z;if(c.b.on&&Math.abs(dx)<.54&&dz<.2&&dz>-.3){p.z=c.b.z+.22;p.y=.09;p.r+=dt*3}if(p.z>1.2)p.st=1}else{p.vy-=8*dt;p.y=Math.max(-.2,p.y+p.vy*dt);p.z=Math.min(1.75,p.z+dt*.9)}}
  if(!c.swept&&t<11.3){let k=0;for(const p of c.poop){O.position.set(p.x,p.y,p.z);O.rotation.set(0,p.r,0);O.scale.setScalar(1);O.updateMatrix();DROP.setMatrixAt(k++,O.matrix)}DROP.count=k;DROP.instanceMatrix.needsUpdate=true}
  if(t>=11.3&&!c.swept){c.swept=true;for(const f of C.chipF)f.st=3;C.chipDraw();DROP.count=0;D.pan.visible=false}
  // 2. 霧吹きと拭き上げ
  const sp=t>11.5&&t<13.1;if(sp){const w=D.wet.getContext('2d'),k=(t-11.5)/1.6;for(let i=0;i<(calm.matches?6:16);i++){const x=fx(mixN(-1.3,1.2,k)+rnd(-.5,.5)),y=fz(rnd(-.95,.95)),r=.9+Math.random()*Math.random()*4.6;w.fillStyle='rgb(0,12,0)';w.beginPath();w.arc(x,y,r,0,7);w.fill();const s=D.stain.getContext('2d');s.fillStyle='rgba(90,80,60,.07)';s.beginPath();s.arc(x,y,r,0,7);s.fill()}c.wetUp=true;
    for(let i=0;i<5&&c.mist.length<160;i++)c.mist.push({x:mixN(-1,1.2,k)+rnd(-.1,.1)+1.1,y:1.3+rnd(-.1,.1),z:z0+rnd(-.2,.2)+.6,vx:rnd(-2.9,-1.6),vy:rnd(-2.7,-1.9),vz:rnd(-1.6,.5)})}
  D.mist.count=0;for(const m of c.mist){m.vy-=2*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;m.z+=m.vz*dt;if(m.y>.03){O.position.set(m.x,m.y,m.z);O.rotation.set(0,0,0);O.scale.setScalar(1);O.updateMatrix();D.mist.setMatrixAt(D.mist.count++,O.matrix)}}c.mist=c.mist.filter(m=>m.y>.03);D.mist.instanceMatrix.needsUpdate=true;
  const wp=t>12.9&&t<18.1;D.flat.visible=D.cloth.visible=wp;c.wipe=0;
  if(wp){const k=clamp((t-13.4)/4.1),p=WIPE.getPointAt(k<1?k*k*(3-2*k)*.35+k*.65:1),up=(1-ease(t,12.9,13.4))*1.1+ease(t,17.55,18.1)*1.5,vx=(p.x-c.w.x)/dt,vz=(p.z-c.w.z)/dt;c.lag.x+=(clamp(vx,-3,3)-c.lag.x)*(1-Math.exp(-9*dt));c.lag.z+=(clamp(vz,-3,3)-c.lag.z)*(1-Math.exp(-9*dt));
    if(up<.03){c.wipe=Math.min(1,Math.hypot(vx,vz)/2);const s=D.stain.getContext('2d'),w=D.wet.getContext('2d'),m=Math.max(1,Math.ceil(Math.hypot(p.x-c.w.x,p.z-c.w.z)/.05));
      for(let i=1;i<=m;i++){const x=fx(mixN(c.w.x,p.x,i/m)),y=fz(mixN(c.w.z,p.z,i/m)),bw=.98/CAGE.W*FW,bh=.78/CAGE.D*FH;s.globalCompositeOperation='destination-out';s.fillStyle='rgba(0,0,0,.34)';s.fillRect(x-bw/2,y-bh/2,bw,bh);s.globalCompositeOperation='source-over';
        w.fillStyle='rgba(0,34,0,.5)';w.fillRect(x-bw/2,y-bh/2,bw,bh);w.fillStyle='rgba(0,75,0,.35)';for(let j=0;j<5;j++)w.fillRect(x-bw/2+Math.random()*bw,y-bh/2+Math.random()*bh,1+Math.random()*2,2+Math.random()*12)}c.wetUp=true}
    c.w={x:p.x,z:p.z};const P=D.cloth.geometry.attributes.position,R0=D.rest,lx=c.lag.x*.035,lz=c.lag.z*.035,ph=c.ph+=Math.hypot(vx,vz)*dt*1.4;
    for(let i=0;i<P.count;i++){const x=R0[i*3],z=R0[i*3+2],e=Math.min((.54-Math.abs(x))/.09,(.43-Math.abs(z))/.09,1),hd=Math.exp(-((x+.03)*(x+.03)*7+(z+.12)*(z+.12)*9)),wr=.017*Math.sin(x*15+z*7+ph*2)+.013*Math.sin(z*21-x*6-ph*3)+.009*Math.sin(x*31+ph);
      const h=.012+.055*Math.sqrt(Math.max(0,e))+(wr+.014)*(1-hd)*Math.max(0,e)-.012*hd+up*.12*Math.sin(x*3)*Math.sin(z*4);P.setXYZ(i,x-lx*(1-hd)*(.4+Math.abs(z)*2),Math.max(.006,h),z-lz*(1-hd)*(.4+Math.abs(x)*2))}
    P.needsUpdate=true;D.cloth.geometry.computeVertexNormals();D.cloth.position.set(p.x,.018+up,p.z+z0);D.cloth.rotation.y=.09*Math.sin(t*1.7);D.flat.position.set(p.x+.02,.052+up,p.z+z0+.06);D.flat.rotation.set(up*-.15,D.cloth.rotation.y*.8-.06,0)}
  // ぬれた所は、少しずつ乾く
  c.dry+=dt;if(t>13.4&&t<24&&c.dry>.12){c.dry=0;const w=D.wet.getContext('2d');w.fillStyle='rgba(0,120,0,.035)';w.fillRect(0,0,FW,FH);c.wetUp=true}
  if(!c.up||c.wetUp&&(c.fr=!c.fr)){c.up=true;const m=D.map.getContext('2d');m.drawImage(D.base,0,0);m.drawImage(D.stain,0,0);D.tm.needsUpdate=D.tw.needsUpdate=true;c.wetUp=false}
  // 3. 新しい猫砂
  const po=t>18.7&&t<23.1;D.bag.visible=po;c.pour=0;
  if(po){const k=clamp((t-19.4)/3),up=(1-ease(t,18.7,19.4))+ease(t,22.5,23.1),x=mixN(-1.05,1.1,k),zz=.16*Math.sin(k*12);D.bag.position.set(x-.72,1.62+up*1.1,z0+zz-.12);D.bag.rotation.set(.12,.1,-2.05+up*.7+.05*Math.sin(t*13));
    if(k>0&&k<1){c.pour=1;const F=C.chipF,goal=Math.floor(F.length*k);while(c.n<goal){const f=F[c.n++];f.st=4;f.x=x+rnd(-.13,.13);f.y=1.22+rnd(-.12,.1);f.z=zz-.1+rnd(-.24,.24);f.vx=rnd(-.35,.85);f.vy=rnd(-.9,-.1);f.vz=rnd(-1,1);f.sp=rnd(-13,13);f.rx=rnd(0,6);f.rz=rnd(0,6)}}
    if(k>=1)for(;c.n<C.chipF.length;c.n++)Object.assign(C.chipF[c.n],{st:4,x,z:zz,y:.6,vx:rnd(-1,1),vz:rnd(-1,1),vy:0})}
  if(t>22.9&&t<25.4){const k=1-Math.exp(-3.6*dt*ease(t,22.9,23.6));for(const f of C.chipF){if(f.st===4&&t>23.4){f.st=0;f.y=.04}if(f.st===0){f.x+=(f.hx-f.x)*k;f.z+=(f.hz-f.z)*k;f.ry+=(f.hz-f.z)*k*3}}}
  for(const [at,name,k] of CUE)if(c.last<at&&t>=at){if(name[0]==='「')say(name.slice(1));else sfx(name,k)}c.last=t;
  $('#cBar').style.width=Math.min(100,t/CLEN*100)+'%';
  if(t>=CLEN&&!c.end){c.end=true;c.done()}}
const CUE=[[.1,'「2匹にはタワーの上で待っていてもらいます'],[.6,'slide'],[2.3,'clank'],[3.3,'「古い猫砂とフンを掃き出しています'],[11.3,'clank'],[11.5,'spray'],[11.5,'「水を吹きかけて、汚れをゆるめます'],[12.1,'spray'],[12.7,'spray'],[13.4,'「すみずみまで拭いています'],[17.7,'shine'],[17.7,'「底がぴかぴかになりました'],[19,'「新しい猫砂を敷いています'],[25.3,'slide'],[25.4,'「トレーを戻します'],[27,'land']];
// 掃除の筋書き。2匹は高い所から見守る
const CLEAN=async(w,w2)=>{
  const night=isNight(),was=ACT2.map(a=>a.spot),W={cha:w,kuro:w2};for(const a of ACT2)a.on=a.on||'a';
  const first=today().clean!==true;cl={t:0,b:{x:0,z:9,vx:0,vz:0,on:false},v2:new THREE.Vector2(),poop:[],mist:[],lag:{x:0,z:0},w:{x:-1.5,z:-.8},ph:0,n:0,dry:0,last:-1,night};
  fade();document.body.classList.add('cleaning');$('#acts').hidden=true;size();startCleanup();
  try{const end=new Promise(ok=>cl.done=ok),watch=async(a,q,s,d)=>{if(night){a.set({fluff:1,shut:1});return}await q(d);await a.leap(q,a.spot=spot(s),true);a.set({yaw:0});for(;;){a.set({hp:rnd(.25,.6),hy:rnd(-.5,.5),hr:rnd(-.3,.3)});await q(rnd(.7,1.8));if(Math.random()<.18)voice(a.k,pick(['mi','nyaon']))}};
    for(const [a,s,d] of [[A.cha,'b1',.05],[A.kuro,'s0',.25]])watch(a,W[a.k],s,d).catch(e=>{if(e!==STOP)console.error(e)});
    await end;
    const pay=first||S.mess.length>=5?COIN.clean+S.mess.length*COIN.mess:COIN.little;S.mess=[];if(first){today().clean=true;for(const k in B){give(k,{clean:15,mood:20});grow(k,1)}}S.cleaned=Date.now();S.coin=Math.min(COIN.max,S.coin+pay);save();cl.pay=pay}
  finally{const sk=cl.t<CLEN,pay=cl.pay;if(sk)fade();endCleanup();cl=null;document.body.classList.remove('cleaning');$('#acts').hidden=false;drawMess();size();if(pay){S.coin-=pay;coin(pay)}
    for(const a of ACT2){a.tools();a.calm();a.on=a.spot.on||'a'}}
  say(night?'掃除が終わりました。2匹はぐっすり眠っています':first?'トイレがぴかぴかになりました。2匹もうれしそうです':'トイレがぴかぴかになりました')};
