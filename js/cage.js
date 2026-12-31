/* 部屋とキャットタワー。幅3.4、奥行2.4。原点は床の中央、手前が +z。
   CAGE の W と D は猫トイレの砂箱の大きさ（C.litter の中の座標）、H はハンモックをつる高さ。 */
const CAGE={W:3.4,D:2.4,H:3.72};
// 猫トイレ。砂箱と掃除の道具は大きい寸法で作り、この縮尺で部屋の右下に置く
const LIT={k:.41,x:.82,y:.135,z:-.04};
// くつろげる場所。a=下の棚 b=左の棚 t=てっぺん s=ハンモック f=床
const SPOTS=[
 {id:'a0',on:'a',x:-1,y:1,z:.02},{id:'a1',on:'a',x:-.38,y:1,z:.02},{id:'a2',on:'a',x:.3,y:1,z:.02},{id:'a3',on:'a',x:.98,y:1,z:.02},
 {id:'b0',on:'b',x:-1.22,y:2.15,z:-.42},{id:'b1',on:'b',x:-.62,y:2.15,z:-.42},{id:'t0',on:'t',x:-.95,y:3.33,z:-.5},
 {id:'s0',on:'s',x:.46,y:2.42,z:.1},{id:'s1',on:'s',x:1.02,y:2.42,z:.1},
 {id:'f0',on:'f',x:-.75,y:.02,z:.8},{id:'f1',on:'f',x:.05,y:.02,z:.9},{id:'f2',on:'f',x:.85,y:.02,z:.8}];
const LEVEL={a:0,b:-.92,t:-.95,s:.74,f:0};                           // それぞれの場所の、左右の中心
const rand=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();   // 小物の配置は毎回同じにする
const rr=(a,b)=>a+rand()*(b-a);

const WOOD=(base,line,rep)=>canvasTex(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<230;i++){const y=rand()*h,a=rr(2,14),k=rr(.004,.012),q=rand()*9;g.strokeStyle=line;g.globalAlpha=rr(.03,.2);g.lineWidth=rr(.6,3);g.beginPath();for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x*k+q)*a);g.stroke()}g.globalAlpha=1},rep);
// 低解像度で描いて引き伸ばし、カメラのぼけた背景にする
function roomTex(){return canvasTex(160,100,(g,w,h)=>{
  const s=document.createElement('canvas');s.width=40;s.height=25;const c=s.getContext('2d');
  const bg=c.createLinearGradient(0,0,40,0);bg.addColorStop(0,'#f1eee7');bg.addColorStop(.55,'#ddd4c6');bg.addColorStop(1,'#bdac98');c.fillStyle=bg;c.fillRect(0,0,40,25);
  c.fillStyle='#fffdf6';c.fillRect(3,1,13,17);c.fillStyle='#e8efe6';c.fillRect(3,11,13,7);c.fillStyle='#c9d8b8';c.fillRect(4,13,5,5);c.fillRect(11,12,4,6);c.fillStyle='#d8c7ae';c.fillRect(9,1,1,17);
  c.fillStyle='#f4ecdf';c.fillRect(0,0,4,21);c.fillRect(15,0,4,21);
  c.fillStyle='#9c8169';c.fillRect(27,3,11,22);c.fillStyle='#ae947b';c.fillRect(28,4,9,20);c.fillStyle='#b9bf9f';c.fillRect(23,13,3,3);c.fillStyle='#d9d2c6';c.fillRect(23,16,3,3);
  g.imageSmoothingQuality='high';g.imageSmoothingEnabled=true;g.drawImage(s,0,0,w,h);g.globalAlpha=.25;for(const [x,y] of [[-3,0],[3,0],[0,-3],[0,3],[-2,-2],[2,2]])g.drawImage(s,x,y,w,h);g.globalAlpha=1})}

// 3本の縄をねじり合わせた編みロープ
function braid(cv,N,r,to,turn){const up=V(0,0,1);['#b88a56','#a5763f','#c49a68'].forEach((c,k)=>{const q=[];for(let i=0;i<=N;i++){const a=i/N*turn+k*2.094;q.push(cv.getPointAt(i/N).addScaledVector(up,Math.cos(a)*r*.48).addScaledVector(V().crossVectors(cv.getTangentAt(i/N),up).normalize(),Math.sin(a)*r*.48))}
  const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q),N*3,r*.55,6),new THREE.MeshStandardMaterial({color:lin(c),roughness:.95}));m.castShadow=m.receiveShadow=true;to.add(m)})}
// ふわふわの布。同じ形を少しずつふくらませて何枚も重ね、毛先だけを残す
function plush(geo,color,len,to,x=0,y=0,z=0,n=9){
  const base=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:lin(color).multiplyScalar(.72),roughness:1})),g=geo.clone();base.castShadow=base.receiveShadow=true;
  g.setAttribute('aH',new THREE.InstancedBufferAttribute(new Float32Array(Array.from({length:n},(_,i)=>(i+1)/n)),1));
  const m=new THREE.MeshStandardMaterial({color:lin(color),roughness:1});m.onBeforeCompile=s=>{s.vertexShader='attribute float aH;varying vec3 vQ;varying float vA;\n'+s.vertexShader.replace('#include <begin_vertex>',`vQ=position;vA=aH;vec3 transformed=position+(normal+vec3(sin(position.x*21.+position.z*9.),0.,cos(position.z*17.))*.45*aH)*aH*${len.toFixed(3)};`);
    s.fragmentShader=`varying vec3 vQ;varying float vA;${NOISE}\n`+s.fragmentShader.replace('#include <color_fragment>','vec3 q=vQ*62.,ce=floor(q);float r=h3(ce);if(length(fract(q)-.5)>.8*(1.-vA*vA)*(.5+.5*r))discard;diffuseColor.rgb*=mix(.74,1.06,vA)*(.93+.1*r)*(.95+.12*n3(vQ*7.));')};
  const sh=new THREE.InstancedMesh(g,m,n);for(let i=0;i<n;i++)sh.setMatrixAt(i,new THREE.Matrix4());sh.receiveShadow=true;const q=new THREE.Group();q.position.set(x,y,z);q.add(base,sh);to.add(q);return q}

function buildCage(scene){
  const {W,D,H}=CAGE,out={};
  const M=(c,o={})=>new THREE.MeshStandardMaterial({color:lin(c),roughness:.6,...o});
  const add=(g,m,x=0,y=0,z=0,to=scene,cast=true)=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);q.castShadow=cast;q.receiveShadow=true;to.add(q);return q};
  const box=(w,h,d,r=.05,b=.02)=>{const s=new THREE.Shape(),a=w/2-r,e=d/2-r;s.moveTo(-a,-d/2);s.lineTo(a,-d/2);s.quadraticCurveTo(w/2,-d/2,w/2,-e);s.lineTo(w/2,e);s.quadraticCurveTo(w/2,d/2,a,d/2);s.lineTo(-a,d/2);s.quadraticCurveTo(-w/2,d/2,-w/2,e);s.lineTo(-w/2,-e);s.quadraticCurveTo(-w/2,-d/2,-a,-d/2);
    const g=new THREE.ExtrudeGeometry(s,{depth:h-b*2,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:6});g.rotateX(-Math.PI/2);g.translate(0,b,0);return g};
  // 部屋
  const room0=scene.children.length;
  const bg=add(new THREE.PlaneGeometry(34,21),new THREE.MeshBasicMaterial({map:roomTex(),toneMapped:false}),0,2.6,-9,scene,false);bg.receiveShadow=false;out.room=bg.material;
  add(new THREE.PlaneGeometry(30,16),M('#ffffff',{map:WOOD('#b98d62','#5d3a1c',[5,4]),roughness:.55}),0,0,2,scene,false).rotation.x=-Math.PI/2;
  const first=scene.children.length;out.roomSet=scene.children.slice(room0);
  /* --- キャットタワー（写真のタワーと同じ、明るい灰色のふわふわの棚と、麻なわの柱） --- */
  const GREY='#d9d6d1',under=M('#a08b74',{roughness:.9}),tw=new THREE.Group();scene.add(tw);
  const shelf=(x,y,z,w,d)=>{add(box(w-.04,.07,d-.04,.12),under,x,y-.125,z,tw);plush(box(w,.075,d,.14,.034),GREY,.042,tw,x,y-.085,z)};
  const rope=canvasTex(64,256,(g,w,h)=>{g.fillStyle='#cdb48c';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=16){const q=g.createLinearGradient(0,y,0,y+16);q.addColorStop(0,'#8d7146');q.addColorStop(.3,'#d9c29b');q.addColorStop(.7,'#ceb68d');q.addColorStop(1,'#846840');g.fillStyle=q;g.fillRect(0,y,w,16);g.strokeStyle='#a88c5f';g.lineWidth=1.4;for(let x=-8;x<w;x+=8){g.beginPath();g.moveTo(x,y+15);g.lineTo(x+8,y+1);g.stroke()}}});
  const post=(x,z,y0,y1,r=.1)=>{const t=rope.clone();t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(9,(y1-y0)*1.6);add(new THREE.CylinderGeometry(r,r,y1-y0,28,1),M('#ffffff',{map:t,bumpMap:t,bumpScale:.012,roughness:.95}),x,(y0+y1)/2,z,tw)};
  post(-1.2,-.78,0,3.24);post(.74,-.93,0,3.72);post(-1.4,-.14,0,.9,.085);post(1.62,.12,0,.9,.085);
  shelf(0,1,-.18,3.42,1.34);shelf(-.92,2.15,-.46,1.42,1);shelf(-.95,3.33,-.52,1.16,.9);shelf(.74,3.8,-.28,1.5,1.3);
  // てっぺんの棚からぶら下がる、ふわふわの玉
  {const s=add(new THREE.CylinderGeometry(.006,.006,.42,6),M('#8d7146'),-1.36,2.98,-.12,tw);s.castShadow=false;plush(new THREE.SphereGeometry(.075,20,14),'#e9a24a',.03,tw,-1.36,2.72,-.12)}
  // ハンモック
  const sw=out.swing=new THREE.Group();sw.position.set(.74,H,.1);scene.add(sw);
  {const Y=2.42-H,g=new THREE.PlaneGeometry(1.36,1,30,16);g.rotateX(-Math.PI/2);const p=g.attributes.position,f=(x,z)=>Y-.045+.32*Math.pow(Math.abs(x)/.6,3)+.62*Math.pow(Math.abs(z),3);for(let i=0;i<p.count;i++)p.setY(i,f(p.getX(i),p.getZ(i)));g.computeVertexNormals();
   plush(g,'#c9c6c2',.04,sw);const b=add(g,M('#8f8a86',{side:THREE.DoubleSide,roughness:1}),0,-.012,0,sw);b.castShadow=true;
   for(const s of [-1,1])for(const d of [-1,1])braid(new THREE.CatmullRomCurve3([V(s*.67,f(.67,.47)-.02,d*.47),V(s*.665,-.5,d*.3),V(s*.66,0,d*.2)]),110,.026,sw,55)}
  /* --- 猫トイレ。掃除のとき手前に引き出すので、砂箱をひとまとめにする --- */
  const lit=out.litter=new THREE.Group();lit.scale.setScalar(LIT.k);lit.position.set(LIT.x,LIT.y,LIT.z);scene.add(lit);
  const white=M('#e9eef0',{roughness:.35}),edge=M('#6f8f98',{roughness:.4}),tray=out.tray=new THREE.Group();lit.add(tray);add(box(W+.16,.3,D+.16,.12),white,0,-.31,0,tray);
  add(box(W+.2,.05,D+.2,.12),edge,0,-.32,-.02,lit);for(const s of [-1,1])add(box(.05,.36,D+.18,.02),edge,s*(W/2+.105),-.32,-.02,lit);add(box(W+.2,.36,.05,.02),edge,0,-.32,-D/2-.12,lit);
  for(const [w,d,x,z,h] of [[W+.16,.07,0,-D/2-.05,.62],[.07,D+.1,W/2+.05,0,.42],[.07,D+.1,-W/2-.05,0,.42]])add(box(w,h,d,.03),white,x,-.03,z,tray);
  const flap=out.flap=new THREE.Group();flap.position.set(0,-.02,D/2+.05);tray.add(flap);add(box(W+.16,.2,.07,.03),white,0,-.01,0,flap);
  add(new THREE.PlaneGeometry(W,D),M('#71897f',{roughness:.7}),0,.012,0,tray,false).rotation.x=-Math.PI/2;
  // 木の猫砂（ペレット）。1粒ずつ動かせるよう、位置を持っておく
  const cols=['#e8cfa6','#d9b988','#f2e0bf','#cda674','#e0c193'].map(lin),NC=1900,cg=new THREE.CylinderGeometry(.031,.031,.13,7);cg.rotateZ(Math.PI/2);
  const chips=out.chips=new THREE.InstancedMesh(cg,M('#ffffff',{roughness:.9}),NC);chips.frustumCulled=false;chips.receiveShadow=true;tray.add(chips);
  const F=out.chipF=Array.from({length:NC},(_,i)=>({hx:rr(-W/2+.06,W/2-.06),hz:rr(-D/2+.06,D/2-.06),hr:rr(0,6.3),r:rand(),s:rr(.7,1.2),c:cols[i%5],sp:0,st:0,k:0})),co=new THREE.Object3D(),cc=new THREE.Color();
  out.chipDraw=()=>{let n=0;for(const f of F){if(f.st===3)continue;co.position.set(f.x,f.y,f.z);co.rotation.set(f.rx,f.ry,f.rz);co.scale.set(f.s,f.s,f.s);co.updateMatrix();chips.setMatrixAt(n,co.matrix);chips.setColorAt(n++,cc.copy(f.c).multiplyScalar(f.dk))}chips.count=n;chips.instanceMatrix.needsUpdate=true;if(chips.instanceColor)chips.instanceColor.needsUpdate=true};
  out.chipReset=()=>{for(const f of F)Object.assign(f,{x:f.hx,z:f.hz,y:.018+f.r*.046,rx:Math.sin(f.hr*9)*.28,ry:f.hr,rz:Math.cos(f.hr*7)*.28,dk:.76+.24*f.r,st:0,vx:0,vy:0,vz:0});out.chipDraw()};out.chipReset();
  // カリカリの器と水の器
  const bowl=(x,z,col)=>{const g=new THREE.Group();g.position.set(x,.0,z);scene.add(g);const pr=[[0,.02],[.2,.02],[.25,0],[.265,.02],[.235,.13],[.225,.14],[.21,.13],[.185,.06],[0,.05]].map(p=>new THREE.Vector2(...p));add(new THREE.LatheGeometry(pr,40),new THREE.MeshPhysicalMaterial({color:lin(col),roughness:.3,clearcoat:.5,side:THREE.DoubleSide}),0,0,0,g);return g};
  // カリカリ。小さな輪と粒を混ぜる
  const kibble=(to,n,r,y)=>{const m=new THREE.InstancedMesh(new THREE.TorusGeometry(.016,.0105,6,10),M('#ffffff',{roughness:.75}),n),o=new THREE.Object3D(),cs=['#a8693a','#8f5429','#bf8149','#9c4a30'].map(lin);for(let i=0;i<n;i++){const a=rand()*6.3,q=Math.sqrt(rand())*r;o.position.set(Math.cos(a)*q,y+(1-q/r)*.035+rr(0,.014),Math.sin(a)*q);o.rotation.set(rr(.9,2.2),0,rand()*6);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,cs[i%4])}m.receiveShadow=true;to.add(m)};
  const food=bowl(-1.36,.42,'#fbf8f1');kibble(food,170,.18,.085);add(new THREE.CylinderGeometry(.185,.17,.05,24),M('#8a532c',{roughness:.9}),0,.07,0,food,false);
  const wat=new THREE.MeshPhysicalMaterial({color:lin('#a9d6e4'),roughness:.04,transparent:true,opacity:.72,envMapIntensity:1.6});
  const water=bowl(-1.36,1.02,'#dcecf0');add(new THREE.CylinderGeometry(.205,.19,.02,30),wat,0,.105,0,water,false);
  // 毛糸玉。床で転がして遊ぶ
  const ball=out.ball=new THREE.Group();ball.position.set(1.25,.12,1.25);scene.add(ball);out.ballV={x:0,z:0};
  {const red=M('#c4122f',{roughness:.95});add(new THREE.SphereGeometry(.1,24,18),red,0,0,0,ball);for(let i=0;i<26;i++){const t=add(new THREE.TorusGeometry(.102,.0075,5,40),M(['#d42a43','#b3102a','#e04a5c'][i%3],{roughness:.95}),0,0,0,ball,false);t.rotation.set(rand()*6,rand()*6,rand()*6)}}
  out.cage=scene.children.slice(first);
  // --- お世話のときだけ現れる物 ---
  const prop=()=>{const g=new THREE.Group();g.visible=false;g.userData={k:0,on:false};scene.add(g);return g};
  const dish=out.dish=prop();dish.position.set(0,.0,.95);
  {const pr=[[0,.02],[.24,.02],[.29,0],[.31,.02],[.33,.12],[.32,.135],[.3,.12],[.26,.05],[0,.04]].map(p=>new THREE.Vector2(...p));add(new THREE.LatheGeometry(pr,44),new THREE.MeshPhysicalMaterial({color:lin('#c4122f'),roughness:.25,clearcoat:.6,side:THREE.DoubleSide}),0,0,0,dish);kibble(dish,330,.26,.085);add(new THREE.CylinderGeometry(.26,.24,.05,30),M('#8a532c',{roughness:.9}),0,.065,0,dish,false)}
  // 猫草の鉢
  const leaf=out.leaf=prop();leaf.position.set(-.04,.0,.95);
  {const pr=[[0,0],[.15,0],[.16,.01],[.2,.25],[.215,.26],[.2,.275],[.18,.25],[0,.24]].map(p=>new THREE.Vector2(...p));add(new THREE.LatheGeometry(pr,36),M('#f4f1ea',{roughness:.45,side:THREE.DoubleSide}),0,0,0,leaf);add(new THREE.CylinderGeometry(.18,.18,.02,24),M('#5b4130',{roughness:1}),0,.24,0,leaf,false);
   const g=new THREE.PlaneGeometry(.022,1,1,7);g.translate(0,.5,0);const n=230,m=new THREE.InstancedMesh(g,(q=>{q.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;transformed.x*=1.-.75*position.y*position.y;transformed.z+=position.y*position.y*.34;transformed.y-=position.y*position.y*.07;')};return q})(M('#ffffff',{roughness:.55,side:THREE.DoubleSide})),n),o=new THREE.Object3D(),cs=['#6fae3d','#558f2e','#8cc653','#4b8330'].map(lin);
   for(let i=0;i<n;i++){const a=rand()*6.28,q=Math.sqrt(rand())*.16;o.position.set(Math.cos(a)*q,.24,Math.sin(a)*q);o.rotation.set(q*1.4,1.57-a+rr(-.6,.6),0,'YXZ');o.scale.set(1,rr(.24,.42),.5);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,cs[i%4])}m.castShadow=m.receiveShadow=true;leaf.add(m)}
  // 人の手
  const f=(x,y,z)=>{let d=cap(x,y,z,[0,0,0],[.42,.03,-.01],.072,.08);d=smin(d,cap(x,y,z,[.42,.03,-.01],[.82,-.02,0],.082,.1),.05);
     d=smin(d,ell(x,y,z,[1.05,-.13,.03],[.34,.2,.2]),.13);
     for(const [q,z0,l] of [[0,.05,.0],[1,.02,.04],[2,-.03,.14]]){const zz=.14+q*.125;d=smin(d,cap(x,y,z,[l+.02,-.03-q*.012,zz],[l+.42,.02,zz-.02],.07-q*.004,.08),.03);d=smin(d,cap(x,y,z,[l+.42,.02,zz-.02],[.95,-.05,.08],.08,.1),.05)}
     d=smin(d,cap(x,y,z,[.42,-.12,-.2],[.95,-.13,-.05],.066,.1),.05);
     return smin(d,cap(x,y,z,[1.15,-.13,.06],[3.4,-.2,.25],.18,.21),.16)};
  const skin=new THREE.MeshPhysicalMaterial({color:lin('#e8b394'),roughness:.52,sheen:.4,sheenColor:new THREE.Color(.5,.16,.1),emissive:lin('#5a1a0c'),emissiveIntensity:.12}),hg=sculpt(f,[-.12,-.5,-.34],[3.3,.24,.6],.04),nm=new THREE.MeshPhysicalMaterial({color:lin('#f1c3b2'),roughness:.25,clearcoat:.5});
  const palm=()=>{const g=new THREE.Group();add(hg,skin,0,0,0,g);for(const [x,y,z] of [[-.03,.04,0],[-.01,.02,.14],[.03,.005,.265],[.13,-.005,.39]]){const n=add(new THREE.SphereGeometry(1,16,12),nm,x,y,z,g,false);n.scale.set(.05,.026,.036)}return g};
  // ブラシを持った手
  const brush=out.brush=prop();{const h=palm();h.rotation.z=.42;h.position.set(-.32,.17,-.12);brush.add(h);add(box(.62,.07,.3,.12),M('#ffffff',{map:WOOD('#c08c58','#5d3518',[2,2]),roughness:.4}),0,.0,.03,brush);
   const pg=new THREE.CylinderGeometry(.005,.004,.09,5),pn=new THREE.InstancedMesh(pg,M('#dfe3e4',{metalness:.7,roughness:.3}),15*7),o=new THREE.Object3D();add(box(.55,.03,.24,.1,.01),M('#d8566a',{roughness:.6}),0,-.026,.03,brush);for(let i=0;i<105;i++){o.position.set((i%15-7)*.036,-.06,.03+((i/15|0)-3)*.034);o.updateMatrix();pn.setMatrixAt(i,o.matrix)}brush.add(pn)}
  // ひざ掛けとなでる手。脚の形は見せず、ひざに広げた厚手のニットだけを見せる。猫が座る所はへこませ、そこからしわを寄せる
  const knit=(bg,bands,rx,ry)=>{const paint=bump=>canvasTex(512,512,(c,w,h)=>{const n=16,m=20,sx=w/n,sy=h/m;c.fillStyle=bump?'#1c1c1c':'#2a2622';c.fillRect(0,0,w,h);c.lineCap='round';
      for(let j=-1;j<=m;j++)for(let i=0;i<n;i++)for(const e of [-1,1]){const x=(i+.5)*sx,y=j*sy,col=bands[(j+m)%m]||bg,line=(lw,st)=>{c.lineWidth=lw;c.strokeStyle=st;c.beginPath();c.moveTo(x+e*sx*.36,y-sy*.12);c.quadraticCurveTo(x+e*sx*.3,y+sy*.55,x+e*sx*.1,y+sy*.98);c.stroke()};
        if(bump){line(sx*.46,'#6a6a6a');line(sx*.3,'#b4b4b4');line(sx*.13,'#ffffff')}else{line(sx*.47,col);c.globalAlpha=.16;line(sx*.16,'#ffffff');c.globalAlpha=.13;for(let k=0;k<3;k++){c.lineWidth=1;c.strokeStyle=k%2?'#fff':'#000';c.beginPath();c.moveTo(x+e*sx*(.24+k*.09),y);c.lineTo(x+e*sx*(.05+k*.08),y+sy*.8);c.stroke()}c.globalAlpha=1}}},[rx,ry]);
    const b=paint(true);b.encoding=THREE.LinearEncoding;return new THREE.MeshPhysicalMaterial({map:paint(false),bumpMap:b,bumpScale:.012,roughness:1,sheen:.5,sheenColor:new THREE.Color(.25,.24,.22),side:THREE.DoubleSide})};
  const hand=out.hand=prop();{const nx=150,nz=110,g=new THREE.PlaneGeometry(1,1,nx,nz),p=g.attributes.position,u=g.attributes.uv;
   const lay=(x,z)=>{const r=Math.hypot(x*.8,(z-.02)*1.15),a=Math.atan2(z-.02,x),far=sstep(.34,.85,r);
     let y=-.005+.085*Math.exp(-Math.pow((r-.68)/.2,2))+far*(.026*Math.sin(a*9+r*3+Math.sin(a*3)*1.3)+.016*Math.sin(x*7-z*4+1.7*Math.sin(z*3)));
     y-=.55*Math.pow(Math.max(0,-.5-z),1.5)*2.6+.42*Math.pow(Math.max(0,z-.55),1.7)+.9*Math.pow(Math.max(0,Math.abs(x)-1.25),1.6);return y};
   for(let i=0;i<p.count;i++){const x=(u.getX(i)-.5)*4.6,z=-1.15+(1-u.getY(i))*3;p.setXYZ(i,x,lay(x,z),z);u.setXY(i,x*.62,-z*.62)}
   g.computeVertexNormals();
   add(g,knit('#5f7f93',{3:'#efe6d6',4:'#efe6d6',7:'#c9553f',10:'#efe6d6',11:'#efe6d6'},1.7,1.15),0,0,0,hand);
   const h=out.pat=palm();h.rotation.z=.5;hand.add(h);const cf=knit('#efe6d6',{},3,6),pr=[[.262,1.42],[.285,1.4],[.3,1.45],[.29,1.62],[.31,1.7],[.33,2.4],[.35,3.6]].map(([r,y])=>new THREE.Vector2(r,y)),sl=add(new THREE.LatheGeometry(pr,32),cf,0,-.09,.07,h);sl.rotation.set(0,-.06,-Math.PI/2-.03)}
  out.props=[dish,brush,leaf,hand];
  // ブラッシングで舞う抜け毛
  const dn=90,drops=out.drops=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.024,1),M('#ffffff',{roughness:1}),dn);drops.frustumCulled=false;scene.add(drops);out.dl=Array.from({length:dn},()=>({p:V(0,-9,0),v:V(0,0,0),l:0,r:rand()*6}));for(let i=0;i<dn;i++)drops.setColorAt(i,lin('#ffffff'));
  return out;
}
