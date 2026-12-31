/* 「猫レース」の見た目と進行。規則、倍率、払い戻しは race.js
   流れ: 下見と賭け（raceBet） → 出走 → 着順と払い戻し（raceOver） → 次のレース */
let race=null,RS=null;
SKY.rday={sun:'#fff4de',i:1.7,room:'#ffffff',ex:1.02,env:.95};SKY.reve={sun:'#ffbe82',i:1.7,room:'#ffffff',ex:1,env:.7};SKY.rnight={sun:'#c9d6ff',i:1.05,room:'#ffffff',ex:1.05,env:.5};
const RLOOK=[['day','昼'],['eve','夕方'],['night','夜']];
// 枠の色。帽子、番号札、画面の表示に共通で使う
const RCOL=[['#f7f4ec','#33251d'],['#2b2a30','#ffffff'],['#d3122f','#ffffff'],['#2563c9','#ffffff'],['#f2c21d','#33251d'],['#2f9442','#ffffff']];
/* 1周1000mのコース。直線2本と半円2つをつないだ左回り。s=ゴールまでを負の数で表した道のり、off=内側（負）から外側（正）への寄り
   どの距離も同じゴールで終わり、距離が長いほど手前からスタートする */
const OV=(()=>{const R0=10,LAP=1000*RACE.unit,S0=(LAP-2*Math.PI*R0)/2,G=S0-8;return{R:R0,LAP,S:S0,gx:-S0/2+G,W:5.6,
  at(s,off=0){let t=((s+G)%LAP+LAP)%LAP,x,z,dx,dz,c=0;const h=S0/2,A=Math.PI*R0;
    if(t<S0){x=-h+t;z=R0;dx=1;dz=0}else if((t-=S0)<A){const a=t/R0;x=h+R0*Math.sin(a);z=R0*Math.cos(a);dx=Math.cos(a);dz=-Math.sin(a);c=1}
    else if((t-=A)<S0){x=h-t;z=-R0;dx=-1;dz=0}else{const a=(t-S0)/R0;x=-h-R0*Math.sin(a);z=-R0*Math.cos(a);dx=-Math.cos(a);dz=Math.sin(a);c=1}
    return{x:x-dz*off,z:z+dx*off,dx,dz,nx:-dz,nz:dx,yaw:Math.atan2(dx,dz),c}}}})();
const laneOff=i=>(i-2.5)*.88;                    // 枠ごとの寄り。1番がいちばん内側
const PX=-3,PZ=OV.R;                             // 下見と表彰の場所（ホーム側の直線）
const RN=i=>RUNNERS[i].name||nm(RUNNERS[i].k);
function coinShow(){$('#coinN').textContent=S.coin.toLocaleString()}
// コインを増減する唯一の入口。稼いだときは枚数を浮かべる
function coin(n,quiet){S.coin=clamp(Math.round(S.coin+n),0,COIN.max);coinShow();if(quiet||!n)return;const e=$('#coinUp');e.textContent=(n>0?'+':'')+n;e.className='';void e.offsetWidth;e.className='on';sfx('coin')}

$('#coinUp').onanimationend=e=>{e.target.className=''};
/* ---- 庭のレース場 ---- */
function buildRace(){const g=new THREE.Group();g.visible=false;scene.add(g);let sd=77;const R1=()=>(sd=(sd*16807)%2147483647)/2147483647,rr=(a,b)=>a+R1()*(b-a);
  const std=(c,o={})=>new THREE.MeshStandardMaterial({color:lin(c),roughness:.7,...o}),basic=o=>new THREE.MeshBasicMaterial({toneMapped:false,...o}),mesh=(geo,m,to=g,x=0,y=0,z=0,sh=true)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=sh;to.add(q);return q};
  const on=(s,off,y=0,o={})=>{const p=OV.at(s,off);return at3(p.x,y,p.z,o.rx||0,Math.atan2(p.nx,p.nz)+(o.ry||0),o.rz||0,o.s||1,o.sy||o.s||1,o.s||1)},round=(n,f)=>Array.from({length:n},(_,i)=>f(i*OV.LAP/n,i));
  // 遠くの景色。コース全体を囲む筒に貼る
  const back=(top,low,hill,extra)=>canvasTex(1024,256,(c,w,h)=>{const s=document.createElement('canvas');s.width=256;s.height=64;const k=s.getContext('2d'),q=k.createLinearGradient(0,0,0,64);q.addColorStop(0,top);q.addColorStop(.72,low);k.fillStyle=q;k.fillRect(0,0,256,64);extra?.(k,R1);
      for(let j=0;j<3;j++)for(let i=0;i<34;i++){k.fillStyle=hill[(i+j)%hill.length];const x=R1()*270-7;k.beginPath();k.ellipse(x,50+j*5+R1()*3,5+R1()*8,5+R1()*6-j,0,0,7);k.fill()}
      c.imageSmoothingQuality='high';c.drawImage(s,0,0,w,h);c.globalAlpha=.25;for(const [x,y] of [[-5,0],[5,0],[0,-5],[0,5]])c.drawImage(s,x,y,w,h)});
  const cloud=(col,n)=>(k,r)=>{k.fillStyle=col;for(let i=0;i<n;i++){const x=r()*256,y=6+r()*20;for(let j=0;j<5;j++){k.beginPath();k.ellipse(x+j*5-10,y+Math.abs(j-2)*1.3,6,3.6,0,0,7);k.fill()}}};
  const sky={day:back('#7cc4ee','#e6f3ea',['#5f9a48','#7fb65a','#4d8540','#93c46c'],cloud('rgba(255,255,255,.75)',5)),eve:back('#5d76b8','#ffc58a',['#5c6b3f','#7a7d45','#4a5a3c','#8c7a48'],(k,r)=>{k.fillStyle='#fff1c4';k.beginPath();k.arc(196,37,6,0,7);k.fill();cloud('rgba(255,196,160,.6)',5)(k,r)}),night:back('#101a40','#3f4f86',['#24402f','#2f4d38','#1c3428','#375a40'],(k,r)=>{for(let i=0;i<70;i++){k.fillStyle=`rgba(255,250,225,${.3+r()*.7})`;k.fillRect(r()*256,r()*40,1,1)}k.fillStyle='#fff6d6';k.beginPath();k.arc(60,14,5,0,7);k.fill()})};
  const wall=mesh(new THREE.CylinderGeometry(78,78,34,48,1,true),new THREE.MeshBasicMaterial({map:sky.day,side:THREE.BackSide,toneMapped:false}),g,0,11,0,false);wall.renderOrder=-9;const zen=mesh(new THREE.CylinderGeometry(40,78,30,48,1,false),new THREE.MeshBasicMaterial({side:THREE.BackSide,toneMapped:false}),g,0,42.9,0,false);zen.renderOrder=-10;   // 低いカメラで見上げたときの空
 for(const k in sky){sky[k].wrapS=THREE.RepeatWrapping;sky[k].repeat.set(4,1)}
  // 芝（刈りあとの縞）、走る道、白い柵
  const grass=canvasTex(512,512,(c,w,h)=>{c.fillStyle='#6fa44b';c.fillRect(0,0,w,h);c.fillStyle='#79af54';c.fillRect(0,0,w/2,h);for(let i=0;i<9000;i++){c.strokeStyle=['#5d9140','#83b75c','#779f45','#8cbb64'][i%4];c.globalAlpha=.4;const x=R1()*w,y=R1()*h;c.beginPath();c.moveTo(x,y);c.lineTo(x+rr(-3,3),y-rr(3,9));c.stroke()}c.globalAlpha=1},[26,26]);
  const lawn=mesh(new THREE.CircleGeometry(80,48),std('#dbe6c8',{map:grass,roughness:1}),g,0,-.03,0,false);lawn.rotation.x=-Math.PI/2;lawn.receiveShadow=true;
  const dirt=canvasTex(1024,512,(c,w,h)=>{c.fillStyle='#d9b98c';c.fillRect(0,0,w,h);for(let i=0;i<9000;i++){c.fillStyle=['#c8a473','#e6cba3','#bd966a','#f0dcb8'][i%4];c.globalAlpha=.4;c.fillRect(R1()*w,R1()*h,1+R1()*5,1+R1()*2)}c.globalAlpha=.75;c.fillStyle='#fffaf0';for(let i=1;i<6;i++)c.fillRect(0,h*i/6-2.5,w,5);c.globalAlpha=1},[1,1]);
  {const n=240,P=[],U=[],N=[],I=[];for(let i=0;i<=n;i++)for(const k of [-1,1]){const p=OV.at(i*OV.LAP/n,k*OV.W/2);P.push(p.x,0,p.z);N.push(0,1,0);U.push(i/n*13,k<0?1:0)}for(let i=0;i<n;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}const q=new THREE.BufferGeometry();for(const [k,v,m] of [['position',P,3],['normal',N,3],['uv',U,2]])q.setAttribute(k,new THREE.Float32BufferAttribute(v,m));q.setIndex(I);const road=mesh(q,std('#efe3cf',{map:dirt,roughness:.95,side:THREE.DoubleSide}),g,0,0,0,false);road.receiveShadow=true}
  const many=(geo,m,list,sh=true)=>{const q=new THREE.InstancedMesh(geo,m,list.length);list.forEach((f,i)=>q.setMatrixAt(i,f));q.castShadow=sh;q.receiveShadow=true;q.frustumCulled=false;g.add(q);return q};
  const white=std('#fbf8f0',{roughness:.45}),red=std('#c2152f',{roughness:.45}),IN=-OV.W/2-.25,OUT=OV.W/2+.25;
  many(rbox(.09,.56,.09,.03),white,round(72,s=>on(s,IN,.28)));many(rbox(.08,.26,.08,.03),white,round(80,s=>on(s,OUT,.13)));
  for(const [y,o,w] of [[.52,IN,.045],[.29,IN,.03],[.25,OUT,.035]])mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(round(96,s=>{const p=OV.at(s,o);return V(p.x,y,p.z)}),true),240,w,6,true),white,g);
  // 100mごとの距離の札。下見と表彰では隠す
  const boards=[];
  {const post=round(10,(s,i)=>[s,i]).filter(q=>q[1]);boards.push(many(rbox(.07,.9,.07,.02),white,post.map(([s])=>on(-s,IN-.35,.45))));for(const [s,i] of post){const p=OV.at(-s,IN-.35),t=canvasTex(192,96,(c,w,h)=>{c.fillStyle='#fffaf0';c.fillRect(0,0,w,h);c.fillStyle='#c2152f';c.fillRect(0,0,w,14);c.font='bold 62px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(i*100,w/2,h/2+9)}),q=mesh(new THREE.PlaneGeometry(1.1,.55),basic({map:t,side:THREE.DoubleSide}),g,p.x,1.05,p.z,false);q.rotation.set(-.5,Math.atan2(p.nx,p.nz),0,'YXZ');if(p.nz<-.3)q.rotation.set(-.5,0,0);boards.push(q)}}
  // 内側の庭。池、飛び石、花壇、丸い木
  const leaf=new THREE.SphereGeometry(1,20,13);{const p=leaf.attributes.position;for(let i=0;i<p.count;i++){const v=V(0,0,0).fromBufferAttribute(p,i),k=1+.13*Math.sin(v.x*9+v.y*5)*Math.sin(v.z*8+v.y*6);p.setXYZ(i,v.x*k,v.y*k,v.z*k)}leaf.computeVertexNormals();const n=leaf.attributes.normal,a=V(0,0,0),b=V(0,0,0);for(let j=0;j<14;j++){const i=j*21,k=i+20;a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,k)).normalize();n.setXYZ(i,a.x,a.y,a.z);n.setXYZ(k,a.x,a.y,a.z)}}   // 継ぎ目が線に見えないよう、両端の向きをそろえる
  const tint=(q,cs)=>{const c=cs.map(lin);for(let i=0;i<q.count;i++)q.setColorAt(i,c[i%c.length]);q.instanceColor.needsUpdate=true};
  const pond=(k,c,y,o)=>{const q=mesh(new THREE.CircleGeometry(1,40),std(c,o),g,-5.5,y,-1.6,false);q.rotation.x=-Math.PI/2;q.scale.set(5.6*k,2.5*k,1);q.receiveShadow=true};pond(1.08,'#cdbb98',.004,{roughness:1});pond(1,'#5fb0c9',.012,{roughness:.12,metalness:.15});
  {const L=[];for(let i=0;i<30;i++){const a=i/30*6.283;L.push(at3(-5.5+Math.cos(a)*6,.02,-1.6+Math.sin(a)*2.72,0,a*3,0,rr(.2,.36),rr(.14,.24),rr(.2,.3)))}tint(many(leaf,std('#ffffff',{roughness:.9}),L),['#b9b2a5','#a39c90','#cfc8ba'])}
  {const L=[];for(const [x,z,k] of [[7,-1,1.5],[9.6,.8,1.1],[10.5,-3,1.3],[5,-4,1],[-14,1,1.4],[-16.5,-2,1.2],[-13.5,-3.8,1]])for(const [a,b,c,q] of [[0,.8,0,1],[.6,.6,.3,.7],[-.55,.55,.25,.72]])L.push(at3(x+a*k,b*k,z+c*k,0,x+a,0,q*k));
    for(let i=0;i<46;i++){const a=i/46*6.283+rr(-.04,.04);L.push(at3(Math.cos(a)*rr(46,52),rr(2,3),Math.sin(a)*rr(36,41),0,rr(0,6),0,rr(2.6,4.2)))}tint(many(leaf,std('#ffffff',{roughness:1}),L),['#5f9b47','#4f8a3c','#6ca851','#7fb35e','#e9a9b6'])}
  {const f=fuse([...Array.from({length:6},(_,i)=>[new THREE.SphereGeometry(.05,6,4),at3(Math.cos(i*1.047)*.06,.3,Math.sin(i*1.047)*.06,0,0,0,1,.5,1),'#ffffff']),[new THREE.SphereGeometry(.035,8,6),at3(0,.315,0),'#f2c21d']]),st=new THREE.CylinderGeometry(.01,.012,.3,5),L=[],M=[];for(let i=0;i<330;i++){let x,z;if(i%2){const p=OV.at(R1()*OV.LAP,rr(3.5,5.2));x=p.x;z=p.z}else{const a=R1()*6.283,q=Math.sqrt(R1());[x,z]=i%4?[2.6+Math.cos(a)*q*2.4,-3+Math.sin(a)*q*1.5]:[-11.5+Math.cos(a)*q*1.8,3+Math.sin(a)*q*1.1]}const s=rr(.8,1.5);L.push(at3(x,0,z,rr(-.2,.2),rr(0,6),0,s));M.push(at3(x,.15*s,z,0,0,0,s))}tint(many(f,std('#ffffff',{vertexColors:true,side:THREE.DoubleSide}),L,false),['#ffffff','#f6a8ba','#f8d96a','#c7a4e6','#ff8f7a']);many(st,std('#5a8f3e'),M,false)}
  {const L=[];for(let i=0;i<420;i++){const p=OV.at(R1()*OV.LAP,i%3?rr(3.3,6.5):rr(-4.6,-3.3));L.push(at3(p.x,0,p.z,rr(-.3,.3),rr(0,6),0,rr(.18,.4)))}many(PEALEAF,std('#6da64a',{side:THREE.DoubleSide}),L,false)}
  // 観客席。段の上で、猫の絵を並べて応援させる
  const wood=std('#ffffff',{map:WOOD('#cf9f68','#7a4d24',[8,1]),roughness:.7}),stand=new THREE.Group();g.add(stand);[0,1].forEach(i=>mesh(rbox(25,.42+i*.42,.75,.04),wood,stand,-1.5,.21+i*.21,OV.R-3.95-i*.75));
  // 小枝、たね、スタートの門、ゴール
  const twig=fuse([[new THREE.CylinderGeometry(.055,.07,5.4,8),at3(0,.07,0,Math.PI/2),'#8a5f38'],[new THREE.CylinderGeometry(.02,.03,.5,6),at3(-.12,.16,.9,.3,0,.9),'#8a5f38'],[new THREE.CylinderGeometry(.02,.03,.45,6),at3(.12,.15,-1,-.3,0,-.9),'#8a5f38'],[PEALEAF,at3(-.32,.3,.98,.6,1,0,.3),'#6faf4a'],[PEALEAF,at3(.3,.28,-1.08,.6,4,0,.3),'#6faf4a']]),tw=[0,1,2,3,4,5].map(()=>mesh(twig,std('#ffffff',{vertexColors:true,side:THREE.DoubleSide}),g));
  const seeds=RUNNERS.map(()=>{const q=new THREE.InstancedMesh(new THREE.SphereGeometry(.035,7,5),std('#e3b04a'),14);for(let i=0;i<14;i++)q.setMatrixAt(i,at3(rr(-.16,.16),.03,rr(-.14,.14),0,0,0,rr(.8,1.3)));q.visible=false;q.frustumCulled=false;g.add(q);return q});
  const gate=new THREE.Group();g.add(gate);for(let i=0;i<=6;i++)mesh(rbox(.08,1.75,.07,.02),white,gate,.6,.87,laneOff(i-.5));mesh(rbox(.16,.2,5.5,.04),red,gate,.6,1.8,0);const bar=[0,1,2,3,4,5].map(i=>mesh(rbox(.05,.09,.78,.02),red,gate,.6,.45,laneOff(i)));
  const goal=new THREE.Group();g.add(goal);const chk=canvasTex(128,512,(c,w,h)=>{for(let i=0;i<4;i++)for(let j=0;j<16;j++){c.fillStyle=(i+j)%2?'#26201d':'#ffffff';c.fillRect(i*32,j*32,32,32)}}),line=mesh(new THREE.PlaneGeometry(.8,OV.W),std('#ffffff',{map:chk}),goal,.4,.012,0,false);line.rotation.x=-Math.PI/2;line.receiveShadow=true;
  for(const z of [-3.1,3.1])mesh(new THREE.CylinderGeometry(.07,.08,3.2,12),white,goal,.4,1.6,z);
  const sign=canvasTex(1024,150,(c,w,h)=>{c.fillStyle='#c2152f';c.fillRect(0,0,w,h);c.strokeStyle='#ffe9b8';c.lineWidth=9;c.strokeRect(10,10,w-20,h-20);c.fillStyle='#fff8ec';c.font='bold 104px "Zen Maru Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('ゴール',w/2,h/2+6)});
  mesh(rbox(.12,.5,6.4,.03),red,goal,.4,3.1,0);const sf=mesh(new THREE.PlaneGeometry(4.4,.645),new THREE.MeshBasicMaterial({map:sign,toneMapped:false}),goal,.4,1.75,-3.2,false);sf.rotation.x=-.45;goal.position.set(OV.gx,0,OV.R);
  // 旗の飾り
  {const f=new THREE.Shape();f.moveTo(-.16,0);f.lineTo(.16,0);f.lineTo(0,-.34);const L=[];for(let x=-14.5;x<=11.5;x+=.55){const u=((x+14.5)%6.5)/6.5;L.push(at3(x,2.5-Math.sin(u*Math.PI)*.45,OV.R-5.6))}tint(many(new THREE.ShapeGeometry(f),std('#ffffff',{side:THREE.DoubleSide}),L,false),['#d3122f','#fbf8f0','#f2c21d','#2f9442','#fbf8f0','#2563c9']);const P=[];for(let x=-14.5;x<=11.6;x+=6.5)P.push(at3(x,1.26,OV.R-5.6));many(new THREE.CylinderGeometry(.04,.05,2.5,8),white,P,false)}
  // 夜の明かり
  const lamp=new Swarm(new THREE.PlaneGeometry(1,1),basic({map:glowTex(),color:0xffd890,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),60,g);lamp.m.renderOrder=3;
  // 表彰台
  const pod=new THREE.Group();g.add(pod);const num=(t,bg,fg)=>canvasTex(128,128,c=>{c.fillStyle=bg;c.beginPath();c.arc(64,64,60,0,7);c.fill();c.lineWidth=6;c.strokeStyle=bg==='#f7f4ec'?'#c9b89c':'#fffaf0';c.beginPath();c.arc(64,64,57,0,7);c.stroke();c.fillStyle=fg;c.font='bold 84px "Zen Maru Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(t,64,69)});
  [[0,.75,'#e2a93f'],[-1.15,.5,'#b9c0c9'],[1.15,.32,'#c07a45']].forEach(([x,h,c],i)=>{mesh(rbox(1.1,h,1,.05),std(c,{metalness:.35,roughness:.4}),pod,x,h/2,0);mesh(new THREE.PlaneGeometry(.3,.3),basic({map:num(i+1,'#fffaf0','#8f0c20'),transparent:true}),pod,x,h/2,.51,false)});
  // 6匹。2匹はいつもの2匹、残りはここで作る。毛の層を減らして軽くする
  const birds=RUNNERS.map(q=>{if(B[q.k])return B[q.k];const b=new Cat(q.k,scene);b.root.visible=false;b.root.traverse(o=>{if(o.isMesh)o.castShadow=false});b.lean.children[0].castShadow=true;for(const s of b.shells)s.count=7;b.extra=true;return b});
  const caps=birds.map((b,i)=>{const h=new THREE.Group(),m=std('#ffffff',{roughness:.55,side:THREE.DoubleSide});mesh(new THREE.SphereGeometry(.2,24,10,0,6.284,0,1.12),m,h);const v=mesh(new THREE.CircleGeometry(.12,20,Math.PI,Math.PI),m,h,0,.085,.165,false);v.rotation.x=-Math.PI/2-.12;v.scale.y=.9;mesh(new THREE.SphereGeometry(.026,10,8),m,h,0,.205,0,false);h.position.set(0,.075,-.005);h.scale.set(.78,.8,.85);h.rotation.x=-.12;h.visible=false;h.userData.m=m;b.head.add(h);return h});
  const tags=RCOL.map(([bg,fg],i)=>{const q=new THREE.Sprite(new THREE.SpriteMaterial({map:num(i+1,bg,fg),transparent:true,depthTest:false,toneMapped:false}));q.scale.setScalar(.34);q.renderOrder=8;q.visible=false;g.add(q);return q});
  const pick=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(128,128,c=>{c.fillStyle='#ffd23f';c.strokeStyle='#8f0c20';c.lineWidth=9;c.lineJoin='round';c.beginPath();c.moveTo(18,22);c.lineTo(110,22);c.lineTo(64,104);c.closePath();c.fill();c.stroke()}),transparent:true,depthTest:false,toneMapped:false}));pick.scale.setScalar(.3);pick.renderOrder=9;g.add(pick);
  // 紙ふぶきと土ぼこり
  const bit=new Swarm(new THREE.PlaneGeometry(.11,.07),basic({side:THREE.DoubleSide}),170,g);bit.m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(510),3);
  // ゴールのテープ、光と土けむり、流れる線。ゴールシーン（raceFinish）で使う
  const tapeT=canvasTex(1024,64,(c,w,h)=>{c.fillStyle='#fffdf6';c.fillRect(0,0,w,h);c.fillStyle='#d3122f';c.fillRect(0,0,w,9);c.fillRect(0,h-9,w,9);c.font='bold 38px sans-serif';c.textAlign='center';c.textBaseline='middle';for(let i=0;i<6;i++)c.fillText('ゴール',w*(i+.5)/6,h/2+2)});
  const tape=[0,1].map(()=>{const q=mesh(new THREE.PlaneGeometry(1,.17,32,1),std('#ffffff',{map:tapeT,side:THREE.DoubleSide,roughness:.5}),g);q.visible=q.frustumCulled=false;return q});
  const fx=new Swarm(new THREE.PlaneGeometry(1,1),basic({map:glowTex(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),150,g);fx.m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(450),3);fx.m.renderOrder=4;const fc=new THREE.Color();
  fx.add=(x,y,z,s,c,k=1,sx=1)=>{if(fx.i>=fx.n)return;fx.m.setColorAt(fx.i,fc.set(c).convertSRGBToLinear().multiplyScalar(k));O.position.set(x,y,z);O.quaternion.copy(cam.quaternion);O.scale.set(s*sx,s,s);O.updateMatrix();fx.m.setMatrixAt(fx.i++,O.matrix)};
  // 観客の絵。6匹を1匹ずつ描き、座った姿と立ち上がった姿を作る
  const s2=new THREE.Scene();s2.environment=scene.environment;const l2=new THREE.DirectionalLight(0xffffff,1.5);l2.position.set(-3,6,6);s2.add(l2,l2.target);const n=6,rt=new THREE.WebGLRenderTarget(256*n,512,{samples:4,type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),cm=new THREE.PerspectiveCamera(14,1,.5,30);cm.position.set(0,.62,7);cm.lookAt(0,.56,0);
  const old=new THREE.Color(),al=R.getClearAlpha();R.getClearColor(old);R.setClearColor(0,0);const crowd=[];
  birds.forEach((b,i)=>{const vis=b.root.visible,keep={p:{...b.p},w:{...b.want},pos:b.pos.clone(),f:b.flap,k:b.blink};s2.add(b.root);b.root.visible=true;for(let j=0;j<2;j++){for(const k in b.want)b.want[k]=b.p[k]=0;Object.assign(b.p,{yaw:.25,rear:j,hp:j?-.2:0,gape:j});Object.assign(b.want,b.p);b.pos.set(0,0,0);b.flap=1.2;b.blink=9;b.update(0);rt.viewport.set(i*256,j*256,256,256);rt.scissor.set(i*256,j*256,256,256);rt.scissorTest=true;R.setRenderTarget(rt);R.render(s2,cm);
      const q=new THREE.PlaneGeometry(1.72,1.72),a=q.attributes.uv;q.translate(0,.56,0);for(let k=0;k<a.count;k++)a.setXY(k,(i+a.getX(k))/n,(j+a.getY(k))/2);const w=new Swarm(q,cutM(rt.texture),16,g);w.m.renderOrder=1;crowd.push(w)}
    scene.add(b.root);b.root.visible=vis;Object.assign(b.p,keep.p);Object.assign(b.want,keep.w);b.pos.copy(keep.pos);b.flap=keep.f;b.blink=keep.k});
  R.setRenderTarget(null);R.setClearColor(old,al);
  const reg=o=>{const m=o.material;if(m&&'envMapIntensity'in m&&!mats.has(m)){m.userData.e=m.envMapIntensity;mats.add(m)}};g.traverse(reg);for(const b of birds)b.root.traverse(reg);envNow=-1;
  return{g,wall,zen,sky,boards,stand,tw,seeds,gate,bar,goal,lamp,pod,birds,caps,tags,pick,bit,bits:[],tape,fx,fxs:[],crowd,seats:Array.from({length:46},(_,i)=>({x:-13.2+(i%23)*1.06+rr(-.1,.1),r:i<23?0:1,k:Math.floor(R1()*6),p:rr(0,6),s:rr(.62,.74)}))}}
function raceStage(on){if(on&&!RS)RS=buildRace();const T=RS;for(const o of [...C.cage,...C.roomSet])o.visible=on?false:!C.props.includes(o);T.g.visible=on;
  T.birds.forEach((b,i)=>{T.caps[i].visible=on;b.root.visible=on||!b.extra;if(on)b.root.scale.set(RUNNERS[i].wide,RUNNERS[i].tall,RUNNERS[i].wide);else b.root.scale.setScalar(1);b.air=b.run=b.gal=b.nib=b.shake=0;if(!b.extra)for(const q of b.shells){if(on){q.userData.n??=q.count;q.count=Math.min(q.count,8)}else if(q.userData.n){q.count=q.userData.n;delete q.userData.n}}
    if(!b.extra)b.root.traverse(o=>{if(on){o.userData.cast??=o.castShadow;o.castShadow=o===b.lean.children[0]}else if('cast'in o.userData){o.castShadow=o.userData.cast;delete o.userData.cast}})});T.bits.length=0;if(!on){finOff();POST.free()}   // 影は体だけにして軽くする。戻るときに元へ戻す
  sun.position.set(-3.4,6.2,5);sun.target.position.set(0,1.9,0);cam.far=on?190:60;cam.updateProjectionMatrix();if(!on){document.body.classList.remove('running','rall');view.fixed=null;$('#rbet').hidden=$('#rres').hidden=true}
  const s=sun.shadow.camera,k=on?10:3;Object.assign(s,{left:-k,right:k,top:on?9:3.4,bottom:on?-9:-3.2,far:on?40:16});s.updateProjectionMatrix();document.body.classList.toggle('racing',on);size()}
// カメラ。p=場所 t=見る点 k=寄る速さ（1で即時）
function raceCam(q,p,t,k=1){const c=q.cam;if(!c.p||k===1){c.p=p.clone();c.t=t.clone()}else{c.p.lerp(p,k);c.t.lerp(t,k)}view.fixed={free:c};RS.zen.visible=c.p.y<27;/* 高い所から見下ろすときは、空の天井が視界をふさぐので隠す */camera(-1);cam.updateMatrixWorld();
  const hx=c.p.x-c.t.x,hz=c.p.z-c.t.z,hl=Math.hypot(hx,hz)||1;sun.position.set(c.t.x+hx/hl*9-hz/hl*4,14,c.t.z+hz/hl*9+hx/hl*4);sun.target.position.set(c.t.x,.3,c.t.z)}
// 正面から見る（下見と表彰）。x,y=中心 h=見える高さ up=見下ろす強さ
function raceFront(q,x,y,h,up){const d=h/2/Math.tan(cam.fov*Math.PI/360);raceCam(q,V(x,y+up*d,PZ+d),V(x,y,PZ))}
/* レース中のカメラ。pts=6匹の場所。必ず全員が入る広さにする
   top=上から追う all=コース全体 side=外側から並んで走る */
const RVIEW={top:'上から',all:'全体',side:'横から'};
function raceFollow(q,pts,k){const as=cam.aspect,tn=Math.tan(cam.fov*Math.PI/360);
  if(q.view==='all'){const a=1.02,d=Math.max(28.5/(tn*as),17/tn);raceCam(q,V(0,Math.sin(a)*d,-2.2+Math.cos(a)*d),V(0,0,-2.2),k);return}
  const mid=(a,b)=>(Math.min(...a)+Math.max(...a))/2,X=pts.map(p=>p.x),Z=pts.map(p=>p.z);
  if(q.view==='side'){const m=OV.at((Math.min(...q.s)+Math.max(...q.s))/2+.5),u=pts.map(p=>p.x*m.dx+p.z*m.dz),w=Math.max(...u)-Math.min(...u)+3,d=clamp(Math.max(w/2/(tn*as),1.95/tn)+2,8,40),c=V(m.x,.75,m.z);raceCam(q,V(m.x+m.nx*d-m.dx*d*-.12,.75+d*.24,m.z+m.nz*d-m.dz*d*-.12),c,k);return}
  const a=.98,w=Math.max(...X)-Math.min(...X)+4.2,h=(Math.max(...Z)-Math.min(...Z))*Math.sin(a)+5.8,d=clamp(Math.max(w/2/(tn*as),h/2/tn),12.5,60),L=pts[q.lead||0],c=V(mid(X)+(L.dx||0)*.7,.4,mid(Z)+(L.dz||0)*.4-d*.045);
  raceCam(q,V(c.x,c.y+Math.sin(a)*d,c.z+Math.cos(a)*d),c,k)}

/* ---- 進行 ---- */
function playRace(){return new Promise(ok=>{let kept=null;try{kept=JSON.parse(localStorage.getItem('neko-ikusei-bet'))}catch{}
  const q=race={look:'day',st:'bet',runs:0,cam:{},view:RVIEW[kept?.view]?kept.view:'top',m:RACE.courses.includes(kept?.m)?kept.m:1000,s:[],t:0,slow:1,bet:{who:null,kind:kept?.kind==='place'?'place':'win',n:Number.isFinite(kept?.n)?clamp(Math.floor(kept.n),RACE.min,1000):RACE.min},
    out(to){if(q.stop)return;q.stop=true;race.goCare=to;ok({runs:q.runs,care:to,effect:{mood:q.runs?4:0,pair:q.runs?1:0}})}};raceNext(q)})}
function raceNext(q){const T=RS;q.st='bet';q.t=0;q.slow=1;q.runs0=S.race.n;const own=k=>(S.birds[k].food+S.birds[k].mood)/2;q.goal=q.endT=0;q.judge=null;finOff();$('#rphoto').hidden=true;q.card=raceCard({cha:own('cha'),kuro:own('kuro')},q.m);q.look=RLOOK[S.race.n%3][0];q.bet.who=null;T.wall.material.map=T.sky[q.look];T.zen.material.color.copy(lin({day:'#7cc4ee',eve:'#5d76b8',night:'#101a40'}[q.look]));$('#rres').hidden=true;T.bits.length=0;fade();sky(1);
  q.card.lane.forEach((r,i)=>{T.caps[r].userData.m.color.copy(lin(RCOL[i][0]))});q.laneOf=q.card.lane.reduce((o,r,i)=>(o[r]=i,o),[]);T.birds.forEach(b=>{b.air=b.run=b.shake=b.nib=0});
  raceBet(q);say(S.coin<RACE.min?'コインが足りません。お世話をすると稼げます':'様子も見て、応援する子を選びましょう')}
// 賭け方、枚数、距離、視点は端末ごとに覚えておく
function raceKeep(q){try{localStorage.setItem('neko-ikusei-bet',JSON.stringify({kind:q.bet.kind,n:q.bet.n,m:q.m,view:q.view}))}catch{}}
// 賭けの画面
function raceBet(q){const c=q.card,b=q.bet,broke=S.coin<RACE.min;$('#rbet').hidden=false;$('#rN').textContent=`第${S.race.n+1}レース ${q.m}m・${RLOOK[S.race.n%3][1]}`;
  if(!broke)b.n=clamp(b.n,RACE.min,S.coin);
  $('#rcards').replaceChildren(...c.lane.map((r,i)=>{const e=document.createElement('button'),q1=RUNNERS[r],el=(t,x,k)=>{const n=document.createElement(t);n.textContent=x;if(k)n.className=k;return n},box=el('span','','c'),no=el('i',i+1);no.style.cssText=`background:${RCOL[i][0]};color:${RCOL[i][1]}`;const h=el('span','','n');h.append(no,el('b',RN(r)));
    box.append(h,el('small',q1.about),el('small','様子: '+CONDS[c.cond[r]+2],'m'),el('strong',''));e.type='button';e.dataset.r=r;e.append(box);e.onclick=()=>{b.who=b.who===r?null:r;const k=q1.k;sfx('nya',k==='kuro'||r>3?'kuro':'cha');upd()};return e}));
  $('#rdist').replaceChildren(...RACE.courses.map(m=>{const e=document.createElement('button');e.type='button';e.textContent=m+'m';e.dataset.m=m;e.onclick=()=>{q.m=m;raceDist(c,m);raceKeep(q);$('#rN').textContent=`第${S.race.n+1}レース ${m}m・${RLOOK[S.race.n%3][1]}`;upd()};return e}));
  const upd=()=>{for(const e of $('#rdist').children)e.setAttribute('aria-pressed',+e.dataset.m===q.m);for(const e of $('#rcards').children){const r=+e.dataset.r;e.setAttribute('aria-pressed',b.who===r);e.querySelector('strong').textContent=c[b.kind][r].toFixed(1)+'倍'}
    for(const e of document.querySelectorAll('#rkind button')){e.setAttribute('aria-pressed',e.dataset.k===b.kind);e.disabled=broke}
    for(const e of document.querySelectorAll('#rchip button')){const v=e.dataset.v==='all'?S.coin:+e.dataset.v;e.disabled=broke||v>S.coin;e.setAttribute('aria-pressed',!broke&&v===b.n)}
    const go=$('#rGo');go.disabled=!broke&&b.who===null;go.textContent=broke?'賭けずに見る':b.who===null?'猫を選ぶ':`${b.n}コイン賭けて出走`;$('#rWin').textContent=broke?'':b.who===null?'':`当たると ${Math.floor(b.n*c[b.kind][b.who]+1e-6)}コイン`;$('#rCare').hidden=!broke;$('#rkind').hidden=$('#rchip').hidden=broke};
  for(const e of document.querySelectorAll('#rkind button'))e.onclick=()=>{b.kind=e.dataset.k;upd()};for(const e of document.querySelectorAll('#rchip button'))e.onclick=()=>{b.n=e.dataset.v==='all'?S.coin:+e.dataset.v;upd()};
  $('#rCare').onclick=()=>q.out(true);$('#rGo').onclick=()=>raceStart(q);upd()}
// レース中に、賭けた子、賭け方、倍率、当たったときの枚数を出しておく
function raceMine(q){const p=q.paid,c=q.card,e=$('#rmy'),i=e.querySelector('i');i.hidden=!p.n;if(!p.n){e.querySelector('b').textContent='賭けずに観戦中';e.querySelector('span').textContent='';return}
  const j=q.laneOf[p.who],o=c[p.kind][p.who],m=document.createElement('em');i.textContent=j+1;i.style.cssText=`background:${RCOL[j][0]};color:${RCOL[j][1]}`;e.querySelector('b').textContent=`${RN(p.who)}「${p.kind==='win'?'1着':'3着まで'}」`;m.textContent=`${o.toFixed(1)}倍`;e.querySelector('span').replaceChildren(m,` ${p.n} → ${Math.floor(p.n*o+1e-6)}コイン`)}
function raceStart(q){if(q.st!=='bet')return;const c=q.card,b=q.bet,n=S.coin<RACE.min||b.who===null?0:b.n;
  // 結果は出走の時点で決まるので、ここで精算して保存する。途中で画面を閉じても、賭けたコインがどちらつかずにならない
  q.up=raceUp(c);q.tired=false;q.res=raceEnd(c.seed,c.d,c.cond,q.up);q.paid={...b,n};q.pay=racePay(c,q.paid,q.res.rank);q.from=S.coin;S.coin=clamp(S.coin-n+q.pay,0,COIN.max);S.race.n++;if(q.pay)S.race.hit++;S.race.top=Math.max(S.race.top,q.pay-n);raceKeep(q);save();q.runs++;
  q.show=q.from-n;$('#rbet').hidden=true;raceMine(q);q.u=new RaceRule(c.seed,c.d,c.cond,q.up);q.acc=0;q.st='gate';q.t=0;q.cut=true;q.said=0;q.first=q.res.rank[0];q.photo=raceClose(q);q.judge=null;q.fin=null;q.judged=!q.photo;q.warm=2;q.nose=RS.birds.map(noseOf);
  const T=RS;const lay=(o,s)=>{const p=OV.at(s);o.position.set(p.x,0,p.z);o.rotation.y=Math.atan2(p.nx,p.nz)};T.tw.forEach((t,i)=>{t.userData.on=i<q.u.tw.length;if(t.userData.on)lay(t,q.u.tw[i]-c.d)});lay(T.gate,-c.d);T.pod.position.set(PX,0,PZ);q.mark=-1;fade();sfx('fanfare');say('6匹がゲートに入りました')}
const RSAY={snack:n=>`${n}が道のたねを食べています`,trip:n=>`${n}が小枝につまずきました`,spurt:n=>`${n}が追い上げてきました`,lead:n=>`${n}が先頭に立ちました`};
const RPOSE=[{shut:.8,fluff:.9,hp:.3},{hy:1},{},{crouch:.3,tail:.2},{hp:-.22,gape:.2}];
function raceTick(dt){const q=race,T=RS,W=$('main').clientWidth,H=$('main').clientHeight;if(q.stop)return;q.t+=dt;const c=q.card,lane=q.laneOf;for(const s of T.crowd)s.begin();T.lamp.begin();T.bit.begin();
  const base={tilt:0,roll:0,crouch:0,hy:0,hp:0,hr:0,open:0,fluff:0,wet:0,shut:0,gape:0,tail:0};
  const inBet=q.st==='bet',run=q.st==='run',res=q.st==='result';T.gate.visible=!inBet&&!res&&(q.st==='gate'||q.t<2.5);T.pod.visible=res;for(const b of T.boards)b.visible=!inBet&&!res;for(const t of T.tw)t.visible=!inBet&&!res&&t.userData.on;for(const s of T.seeds)s.visible=false;T.pick.visible=false;for(const g of T.tags)g.visible=false;
  // どの場面でも6匹とも見せる。前の場面で隠れたまま残らないよう、毎回ここで表示に戻す
  for(const b of T.birds)b.root.visible=true;
  let hot=false;
  if(inBet){// 下見。カードの真上に1匹ずつ立たせる
    const el=$('#rcards').children,off=e=>{let x=0,y=0;for(;e&&e!==$('main');e=e.offsetParent){x+=e.offsetLeft;y+=e.offsetTop}return[x,y]},b0=el[0]?.querySelector('.c');
    if(b0){const cw=el[0].offsetWidth,top=off(b0)[1],k=Math.max(20,Math.min((top-88)/1.42,cw/.98,210));raceFront(q,PX,(top-7-H/2)/k,H/k,.1);
      T.birds.forEach((b,r)=>{const e=el[lane[r]],x=PX+(off(e)[0]+cw/2-W/2)/k,cd=c.cond[r],w=clock*1.3+r*1.7,po={...base,...RPOSE[cd+2]};if(cd===-1)po.hy=Math.sin(w*.6)>0?1.1:-1.1;if(cd===0)po.hr=Math.sin(w*.7)>.7?.35:0;const hop=cd>0?Math.max(0,Math.sin(w*(cd>1?4.2:3)))*(cd>1?.09:.06):0;
        if(q.bet.who===r){po.open=.35+.25*Math.sin(clock*9);po.shut=0;po.gape=.4}Object.assign(b.want,po,{yaw:cd===2?0:.28*Math.sin(w*.3)});b.pos.set(x,hop,PZ);b.air=hop>.02?.4:0;b.run=0;if(q.bet.who===r){T.pick.visible=true;T.pick.scale.setScalar(.3);T.pick.position.set(x,1.12*RUNNERS[r].tall+.24+.04*Math.sin(clock*6),PZ)}})}}
  else if(!res){const u=q.u;
    if(q.st==='gate'){if(q.t>2.1){q.st='run';q.t=0;sfx('start');say(`${c.m}m、スタートしました`)}}
    if(q.st==='run'){// 速さはゴールシーンの場面ごとに決まる（finStep）
      const L=u.order()[0],left=c.d-L.x,F=finStep(q,left,dt);if(F==='over'){raceOver(q);return}q.slow=mixN(q.slow,F,1-Math.exp(-9*dt));if(q.judge)q.slow=0;q.acc+=dt*q.slow;while(q.acc>=RACE.dt){q.acc-=RACE.dt;u.step()}
      // 先頭が半分まで来たら、1回遊んだものとして2匹のおなかを減らす
      if(!q.tired&&left<=c.d/2){q.tired=true;if(tire())save()}
      // 最後のカーブと直線は、必ず伝える
      const G=OV.S-8,mk=left<G?2:left<G+Math.PI*OV.R?1:0;if(mk!==q.mark){if(q.mark>=0&&mk){q.said=q.t+1;say(mk===1?'最後のカーブに入りました':'最後の直線です')}q.mark=mk}
      for(const [e,i] of u.ev.splice(0)){if(e==='trip'){sfx('thud');const p=OV.at(u.b[i].x-c.d,laneOff(lane[i]));puff(p.x,.2,p.z,8,'#cda574')}if(e==='snack')sfx('peck');if(left<9)continue;if(q.t-q.said>1.7&&(e!=='lead'||q.t-q.said>2.6)||i===q.paid.who&&e!=='lead'&&q.t>q.said){q.said=q.t;say(RSAY[e](RN(i)))}}
      if(u.done&&!q.goal){q.goal=true;sfx('cheer');sfx('boom');q.flash=1;q.tapeT=0;q.hit=(laneOff(lane[q.first])+(q.photo?.at===0?laneOff(lane[q.res.rank[1]]):laneOff(lane[q.first])))/2;if(!calm.matches)for(let i=0;i<90;i++)T.bits.push({x:OV.gx+rnd(-5,5),y:rnd(3,7),z:PZ+rnd(-3,3),vx:rnd(-.6,.6),vy:rnd(-1.6,-.6),l:rnd(2.5,4.5),r:rnd(0,6),c:lin(RCOL[i%6][0]),g:0});
        banner('ゴール')}
      if(q.judge&&raceJudge(q,dt)){q.judge=null;q.judged=true;$('#rphoto').hidden=true;finCut(q,q.photo.at?'rest':'win')}}
    const f=q.acc/RACE.dt,X=u.b.map(b=>mixN(b.px,b.x,f)),ord=u.order(),pts=X.map((x,r)=>Object.assign(OV.at(x-c.d-q.nose[r],laneOff(lane[r])),{off:laneOff(lane[r])}));q.s=X.map(x=>x-c.d);q.lead=ord[0].i;hot=u.done>0||c.d-X[q.lead]<14;
    // カメラを先に決め、番号札は遠くても読める大きさにする
    if(q.st==='gate'&&q.t<1.15&&q.view==='top'){const v=q.view;q.view='all';raceFollow(q,pts,1);q.view=v}else raceFollow(q,pts,q.cut||q.st==='gate'&&q.view!=='top'?1:1-Math.exp(-(q.st==='gate'?4.5:8)*dt));q.cut=false;
    const dist=cam.position.distanceTo(q.cam.t),tag=clamp(dist*.03,.36,1.7);
    T.birds.forEach((b,r)=>{const s=u.b[r],p=pts[r],x=X[r],po={...base},R2=RUNNERS[r];let y=0;const g=T.tags[lane[r]],yaw=p.yaw;
      if(q.st==='gate'){Object.assign(po,{yaw,tilt:.12,crouch:q.t>1.5?.8:0,hy:q.t<1.3?.5*Math.sin(clock*1.7+r*2):0});b.run=0;b.p.yaw=yaw}
      else{const v=s.v,snack=s.st==='snack',trip=s.st==='trip';b.run=snack?0:1;const vs=v*Math.max(q.slow,RACE.show*.8);b.gal=clamp((vs-3)/4);b.stride+=dt*q.slow*v*mixN(4.2,2.5,b.gal)/Math.sqrt(R2.tall);let jump=0;u.tw.forEach((w,j)=>{const k=1-Math.abs(x-w)/1.5;if(k>0)jump=Math.max(jump,Math.sin(k*Math.PI/2)*(s.trip[j]?.16:.5))});
        const late=x/c.d>.72&&!s.end;Object.assign(po,{yaw,roll:p.c?-.2:0,tilt:.42,hp:-.36,open:jump>.2?.9:late?.42+.18*Math.sin(clock*22+r):.1,tail:.35});b.flap+=dt*(late?34:26);if(snack){Object.assign(po,{tilt:.6,hp:1,open:0});b.nib=.7;T.seeds[r].visible=true;T.seeds[r].position.set(p.x+p.dx*.42,0,p.z+p.dz*.42)}else b.nib=0;b.shake=trip?.7:0;if(trip)Object.assign(po,{tilt:.7,hp:.3,open:.6,shut:1});if(s.end)Object.assign(po,{tilt:.2,hp:-.1,open:.5});if(q.fin?.cut==='win'&&r===q.first)Object.assign(po,{tilt:-.02,hp:-.12,open:.95,gape:Math.sin(clock*9)>.1?.9:.2,tail:.1});
        y=jump+(snack?0:Math.abs(Math.sin(b.stride))*.07*(1-b.gal));if(!snack&&v>2&&Math.random()<dt*(2.2+8*b.gal))puff(p.x-p.dx*.3,.05,p.z-p.dz*.3,b.gal>.5?2:1,'#dcc096')}
      b.air=y>.2?.5:0;Object.assign(b.want,po);b.pos.set(p.x,y,p.z);const up=1.05*R2.tall+tag*.5;g.visible=true;g.scale.setScalar(tag);g.position.set(p.x,y+up,p.z);
      if(q.paid.n&&q.paid.who===r){T.pick.visible=true;T.pick.scale.setScalar(tag*.85);T.pick.position.set(p.x,y+up+tag*.95+.04*Math.sin(clock*8),p.z)}});
    raceFinish(q,dt,pts);
    T.bar.forEach(b=>b.position.y=q.st==='gate'?.45:Math.min(1.8,.45+q.t*7));
    put('#rLeft',u.done?'ゴール':`のこり ${Math.max(0,Math.ceil((c.d-X[q.lead])/RACE.unit/10)*10)}m`);put('#rTop',!q.judged&&u.done?'判定中':(u.done?q.res.rank:ord.map(b=>b.i)).slice(0,3).map(i=>lane[i]+1).join(' - '));
    [...$('#rdots').children].forEach((e,i)=>{const r=c.lane[i],p=OV.at(X[r]-c.d,(i-2.5)*.5);e.setAttribute('cx',p.x);e.setAttribute('cy',p.z);e.classList.toggle('me',!!q.paid.n&&q.paid.who===r)})}
  else{// 表彰。1〜3着は台の上、4〜6着はその前に並ぶ
    const w=q.res.rank;T.birds.forEach((b,r)=>{const at=w.indexOf(r),[px,ph,pz]=[[0,.75,0],[-1.25,.5,0],[1.25,.32,0],[-1.6,0,1.75],[-.1,0,1.75],[1.35,0,1.75]][at],h=at===0?Math.max(0,Math.sin(clock*4.6))*.16:0,t=RUNNERS[r].tall;b.nib=b.shake=0;b.run=0;b.pos.set(PX+px,ph+h,PZ+pz);b.air=h>.03?.4:0;b.flap+=dt*20;Object.assign(b.want,base,{yaw:-px*.2,hr:.25*Math.sin(clock*1.6+at),open:at===0?.55:0,gape:at===0&&Math.sin(clock*7)>.6?.8:0,fluff:.1,hp:at>2?.12:0});if(at<3){const g=T.tags[lane[r]];g.visible=true;g.scale.setScalar(.36);g.position.set(PX+px,ph+h+1.05*t+.2,PZ)}});
    const h=Math.max(4.9,8.7*H/W),vw=h*W/H;raceFront(q,PX-Math.min(vw*.275,3.4),1.12,h,.24);if(!calm.matches&&q.pay&&T.bits.length<120&&Math.random()<dt*26)T.bits.push({x:PX+rnd(-3,3),y:4,z:PZ+rnd(-.6,.8),vx:rnd(-.4,.4),vy:rnd(-1.4,-.7),l:4,r:rnd(0,6),c:lin(RCOL[Math.random()*6|0][0]),g:0});
    if(q.show!==S.coin){const was=q.show,to=S.coin;q.show=q.t<.8?q.show:Math.abs(to-was)<1.5?to:mixN(was,to,1-Math.exp(-5*dt));if(Math.round(was)!==Math.round(q.show))sfx('count')}}
  // 観客。上から見ても顔が見えるように、絵をカメラの方へ傾ける
  const turn=!!fcam&&!q.warm;for(const w of T.crowd)w.m.material.color?.setScalar(turn?.5:1);const lean=Math.atan2(cam.position.y-1,Math.hypot(cam.position.x+1.5,cam.position.z-OV.R+4))*.6;for(const s of T.seats){const h=Math.max(0,Math.sin(clock*(hot?9:3)+s.p)),w=T.crowd[s.k*2+(hot&&h>.45?1:0)];if(w.i>=w.n)continue;O.position.set(s.x,.42+s.r*.42+h*(hot?.2:.05),OV.R-3.95-s.r*.75);O.rotation.set(turn?0:-lean,turn?Math.atan2(cam.position.x-s.x,cam.position.z-OV.R+4)*.85:0,0);O.scale.setScalar(s.s);O.updateMatrix();w.m.setMatrixAt(w.i++,O.matrix)}
  if(q.look==='night'){for(let i=0;i<9;i++)T.lamp.put(-14.5+i*3.25,2.35,OV.R-5.5,1.3+.08*Math.sin(clock*3+i));for(let i=0;i<20;i++){const p=OV.at(i*OV.LAP/20,-3.2);T.lamp.put(p.x,.75,p.z,.8)}}T.lamp.end();for(const s of T.crowd)s.end();if(q.st!=='run'){T.fx.begin();T.fx.end()}
  for(let i=T.bits.length-1;i>=0;i--){const b=T.bits[i];b.l-=dt;if(b.l<=0||b.y<0){T.bits.splice(i,1);continue}b.x+=(b.vx+(b.g?0:Math.sin(clock*3+b.r)*.4))*dt;b.y+=b.vy*dt;b.vy-=b.g*dt}for(const b of T.bits){T.bit.m.setColorAt(Math.min(T.bit.i,169),b.c);T.bit.put(b.x,b.y,b.z,b.g?.8:1,b.r+clock*2,1,b.g?0:clock*3+b.r)}T.bit.end();T.bit.m.instanceColor.needsUpdate=true;
  const go=q.st==='gate'||run;document.body.classList.toggle('running',go);document.body.classList.toggle('rall',go&&q.view==='all');put('#rCoin',Math.round(inBet?S.coin:q.show).toLocaleString());$('#rQ').hidden=go;$('#rmy').hidden=!go;$('#rLive').hidden=$('#rV').hidden=!go;$('#rdist').hidden=!inBet;$('#rcourse').toggleAttribute('hidden',!go||q.view==='all');put('#rV','視点: '+RVIEW[q.view]);
  document.body.classList.toggle('rfin',!!fcam&&!q.warm);T.birds.forEach(b=>{if(b.extra)b.update(dt)})}
function puff(x,y,z,n,col){if(calm.matches)return;const c=lin(col);for(let i=0;i<n&&RS.bits.length<165;i++)RS.bits.push({x,y,z,vx:rnd(-1.2,.2),vy:rnd(.3,1.2),l:rnd(.25,.5),r:rnd(0,6),c,g:4})}
/* ---- ゴールシーン ---- 残り FIN.near からは、選んだ視点によらず映画のように場面を切りかえる
   charge=正面から迫る群れ → line=ゴール線の横でスローモーション → win=1着の子の大写し → rest=残りの子のゴール
   1着争いの写真判定は line のあと、3着争いは win のあとに入る。仕上げ（ぼけ、光のにじみ、上下の黒帯）は show.js の POST
   「視差効果を減らす」設定の端末では、視点を変えずに時間の流れだけ使う */
const FIN={near:10.5,line:2.9,slow:{charge:1.25,line:.28,win:.5,rest:1.9},hold:1.15,doubt:1.5,win:2.5};
function finCut(q,cut){q.fin={cut,t:0};if(cut==='win')finName(q.card.win[q.first]>=10?'大穴 1着':'1着',RN(q.first),RCOL[q.laneOf[q.first]]);else if(cut!=='line'||!q.goal)finName();if(cut!=='rest')sfx('whoosh')}
function finName(a,b,c){const e=$('#rname');e.hidden=!a;if(!a)return;e.firstChild.textContent=a;e.lastChild.textContent=b;e.style.setProperty('--c',c?c[0]:'#c2152f');e.style.setProperty('--f',c?c[1]:'#fff');e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
function finOff(){dropFcam();finName();document.body.classList.remove('rfin');if(race){race.fin=null;race.warm=0}if(RS){RS.fxs.length=0;for(const t of RS.tape)t.visible=false;RS.pick.material.depthTest=false}}
// 場面を進め、時間の流れる速さを返す。すべて終わったら 'over'
function finStep(q,left,dt){const F=q.fin,u=q.u;if(!F){if(left<FIN.near)finCut(q,'charge');return RACE.show}if(q.judge)return 0;F.t+=dt;
  if(F.cut==='charge'&&left<FIN.line)finCut(q,'line');
  else if(F.cut==='line'){if(!q.goal){F.b=(F.b||0)-dt;if(F.b<=0){F.b=.62;sfx('beat')}}else{F.g=(F.g||0)+dt;if(q.photo?.at===0){if(!F.ask&&F.g>.45){F.ask=1;$('#ban').className='';finName('接戦','どちらが先か')}if(F.g>FIN.doubt){finName();q.judge={t:0,ph:0}}}else if(F.g>FIN.hold)finCut(q,'win')}}
  else if(F.cut==='win'&&F.t>FIN.win){if(!q.judged){finName();q.judge={t:0,ph:0}}else if(u.done===6)return'over';else finCut(q,'rest')}
  else if(F.cut==='rest'&&u.done===6&&(F.e=(F.e||0)+dt)>.7)return'over';
  return FIN.slow[q.fin.cut]}
// ゴールのテープ。切れる前は風でゆれ、切れたら両側へひるがえって落ちる
function tapeTick(q,dt){const T=RS,on=q.fin&&(q.tapeT??-1)<2.2||!q.goal&&q.st==='run';if(q.goal)q.tapeT+=dt*Math.max(.35,q.slow);const t=q.goal?q.tapeT:0,z0=q.goal?q.hit:0;
  T.tape.forEach((m,k)=>{m.visible=on&&q.fin?.cut!=='charge';if(!on)return;const e=k?1:-1,post=e*3.05,p=m.geometry.attributes.position,uv=m.geometry.attributes.uv,n=33,len=Math.abs(post-z0),fly=Math.min(1,t*2.4);
    for(let i=0;i<n;i++){const u=i/(n-1),w=u*len,sw=fly*(1-Math.exp(-u*3)),x=OV.gx+.02+(q.goal?Math.sin(Math.min(1.5,t*2.6))*w*.75*sw+Math.sin(u*9-t*11)*.16*sw:Math.sin(clock*3+(post-e*w)*2)*.03),z=OV.R+post-e*w*(1-.45*sw),y=Math.max(.05,.44-.05*Math.sin(u*Math.PI/2)*(q.goal?0:1)+(Math.sin(u*7-t*9)*.13+.12*Math.sin(Math.min(Math.PI,t*3)))*sw-t*t*.9*u);
      for(let j=0;j<2;j++){const a=j*n+i;p.setXYZ(a,x+(j?.02:0),y+(j?-.085:.085),z);uv.setXY(a,.5-(post-e*w)/6.1,1-j)}}
    p.needsUpdate=uv.needsUpdate=true;m.geometry.computeVertexNormals()})}
const FEYE=V(0,0,0),FAIM=V(0,0,0);
function raceFinish(q,dt,pts){const T=RS,F=q.fin;T.fx.begin();tapeTick(q,dt);
  if(q.warm){// 出走前の暗転中に1枚だけ描いて、仕上げの準備を済ませる。ゴール前で動きが止まらないようにするため
    if(calm.matches||--q.warm===0){q.warm=0;dropFcam()}else{postSet({});fcam={p:cam.position.clone(),t:q.cam.t.clone(),f:28,dof:.02}}}
  // 全力疾走の間、体の横を流れる風の線
  if(!F&&q.st==='run'&&!calm.matches&&q.view!=='all')pts.forEach((p,r)=>{const g=T.birds[r].gal;if(g<.5)return;for(let i=0;i<2;i++){const u=(clock*2.6+r*.37+i*.5)%1,s=(i?1:-1)*(.3+.1*((r*3+i)%3)),l=.35-u*1.7;for(let j=0;j<7;j++){const m=l-j*.1;T.fx.add(p.x+p.dx*m+p.nx*s,.35+.35*((r*.41+i*.6)%1),p.z+p.dz*m+p.nz*s,.05,'#fff9ea',.3*g*Math.sin(u*Math.PI)*(1-j/7),3.5)}}});
  if(F&&!calm.matches){const A=pts[q.goal?q.first:q.lead],t=F.t,g=OV.gx,c=fcam||(fcam={p:V(0,0,0),t:V(0,0,0),f:20,r:0,dof:.3}),night=q.look==='night',as=Math.max(cam.aspect,1.4);let z;const fov=(half,d)=>2*Math.atan(half/Math.min(as,1.95)/d)*180/Math.PI;
    if(F.cut==='charge'){const k=clamp(t/2.6);FEYE.set(g+3.6-k*.5,.5+k*.15,OV.R+1.5-k*.6);FAIM.set(A.x,.62,OV.R+A.off*.12);const d=FEYE.distanceTo(FAIM);c.f=fov(3.5-k*.5,d);c.r=-.025+k*.03;c.dof=.55;z=d}
    else if(F.cut==='line'){const x=Math.max(A.x,g-1.6),k=clamp(t/3);FEYE.set(g+4.4-k*.4+Math.max(0,x-g)*.8,.95-k*.2,OV.R+2.55);FAIM.set(mixN(g-.7,x-.25,.6),.5,OV.R+.1+A.off*.25);const d=FEYE.distanceTo(FAIM);c.f=fov(2.75-k*.35,d);c.r=.02;c.dof=.28;z=FEYE.distanceTo(V(A.x,.5,A.z))}
    else if(F.cut==='win'){const B2=q.laneOf[q.res.rank[1]],e=q.laneOf[q.first]>=B2?1:-1,k=clamp(t/FIN.win),d=3.6-.5*k,a=Math.asin(clamp(A.off+e*(1.3-1.1*k),-2.3,2.3)/d-A.off/d),h=RUNNERS[q.first].tall;FEYE.set(A.x+(A.dx*Math.cos(a)+A.nx*Math.sin(a))*d,.38+.12*k,A.z+(A.dz*Math.cos(a)+A.nz*Math.sin(a))*d);FAIM.set(A.x,.56*h+.06,A.z);c.f=fov(1.7*clamp(h,.95,1.3),d);c.r=e*(.05-.06*k);c.dof=.8;z=d-.1}
    else{FEYE.set(g+6.5,1.7,OV.R+2.6);FAIM.set(g-1.2,.4,OV.R);c.f=fov(3.6,8.4);c.r=0;c.dof=.25;z=8.4}
    const sh=(q.flash||0)*.05;c.p.copy(FEYE);c.p.y+=Math.sin(clock*71)*sh;c.p.x+=Math.sin(clock*57)*sh;c.t.copy(FAIM);c.z=z;
    // 斜め横からの光で、体の丸みと匹の色を見せる
    const vx=FAIM.x-FEYE.x,vz=FAIM.z-FEYE.z,vl=Math.hypot(vx,vz);sun.target.position.copy(FAIM);sun.position.set(FAIM.x-vx/vl*2.5+vz/vl*9,8,FAIM.z-vz/vl*2.5-vx/vl*9);
    q.flash=Math.max(0,(q.flash||0)-dt*1.9);const lit=F.cut==='win'?Math.max(0,.35-t*1.6):0;postSet({bloom:night?.8:.62,vig:.72,bar:.075*Math.min(1,(F.cut==='charge'?t:1)*4),flash:q.flash*q.flash*.6+lit*.6,ca:F.cut==='charge'?.07:.04+q.flash*.4,sat:1.16});POST.U.tint.value.setRGB(...(night?[1.22,1.22,1.3]:[1.1,1.05,.95]));
    if(F.cut==='win')pts.forEach((p,r)=>{if(r!==q.first&&Math.hypot(p.x-FEYE.x,p.z-FEYE.z)<2)T.birds[r].root.visible=false});   // カメラのすぐ前を横切る子が、1着の子を隠さないようにする
    for(const s of T.tags)s.visible=false;T.pick.material.depthTest=true;if(q.paid.n){const y=RUNNERS[q.paid.who].tall;T.pick.scale.setScalar(.26);T.pick.position.y=T.birds[q.paid.who].pos.y+1.08*y+.24;if(F.cut==='win')T.pick.visible=false}
    // 土けむり、客席のフラッシュ、流れる線、ゴールの火花
    if(!q.judge){const v=dt*Math.max(.3,q.slow);pts.forEach(p=>{if(T.fxs.length<90&&Math.random()<v*9)T.fxs.push({x:p.x-p.dx*.25,y:.08,z:p.z+rnd(-.15,.15),vx:p.dx*rnd(.3,1.1),vy:rnd(.15,.6),vz:rnd(-.3,.3),l:1,d:rnd(.8,1.4),s:rnd(.35,.7),gr:1.1,c:night?'#8fa3d8':'#e8b878',k:.2})});
      if(q.goal&&!F.sp&&F.cut==='line'){F.sp=1;for(let i=0;i<34;i++)T.fxs.push({x:g,y:rnd(.3,.8),z:OV.R+q.hit+rnd(-.4,.4),vx:rnd(-1,3.6),vy:rnd(.5,3.6),vz:rnd(-2.4,2.4),l:1,d:rnd(.5,1),s:rnd(.06,.15),gr:0,g:4.2,c:i%3?'#ffd76a':'#fff3cf',k:2.2})}}
    if(Math.random()<dt*(q.goal?16:9)){const s=T.seats[Math.random()*T.seats.length|0];T.fxs.push({x:s.x,y:1.1+s.r*.42,z:OV.R-3.7-s.r*.75,vx:0,vy:0,vz:0,l:1,d:.13,s:1.1,gr:4,c:'#f4f8ff',k:2.6})}
    if(F.cut==='line'&&!q.goal||F.cut==='charge')for(let i=0;i<16;i++){const u=(i*.618+clock*(F.cut==='line'?.55:1.1)*(1+i%3*.3))%1,zz=OV.R+(i%2?1:-1)*(3.3+(i*.37)%1.2);T.fx.add(mixN(g+5,g-14,u),.35+(i*.73)%1*1.7,zz,.035,'#fff6dc',.55*Math.sin(u*Math.PI),F.cut==='line'?46:9)}
    if(F.cut==='win'){T.fx.add(A.x+vx*1.2,1.5,A.z+vz*1.2,4.6,night?'#b9ccff':'#ffd890',.3)}}
  for(let i=T.fxs.length-1;i>=0;i--){const b=T.fxs[i],v=dt*(b.d<.2?1:Math.max(.25,q.slow));b.l-=v/b.d;if(b.l<=0){T.fxs.splice(i,1);continue}b.x+=b.vx*v;b.y+=b.vy*v;b.z+=b.vz*v;if(b.g)b.vy-=b.g*v;T.fx.add(b.x,b.y,b.z,b.s*(1+b.gr*(1-b.l)),b.c,b.k*b.l)}
  T.fx.end();T.fx.m.instanceColor.needsUpdate=true}
/* ---- 写真判定 ---- 1着争いが JUDGE.win 秒未満のとき。「3着まで」に賭けた子が3着争いの当人なら、JUDGE.place 秒未満でも行う
   写真は、先に入った子の鼻先がゴールの線に届いた時刻を計算し直し、その並びを真横から写したもの。奥行きで線がずれないよう、遠近のないカメラを使う */
const JUDGE={win:.16,place:.16,step:[1.3,3.1,4.4,6.6]};       // step=写真、拡大、判定、終わりの時刻（秒）
function raceClose(q){const {rank,time}=q.res,p=q.paid;if(time[1]-time[0]<JUDGE.win)return{at:0};if(p.n&&p.kind==='place'&&time[3]-time[2]<JUDGE.place&&rank.slice(2,4).includes(p.who))return{at:2};return null}
const TIP=V(0,0,0),tipOf=b=>b.noseTip(TIP);
const RUNP={yaw:0,tilt:.42,roll:0,crouch:0,hy:0,hp:-.36,hr:0,open:.42,fluff:0,wet:0,shut:0,gape:0,tail:.35};
function freeze(b,yaw){Object.assign(b.want,RUNP,{yaw});Object.assign(b.p,b.want);b.shake=b.nib=b.air=0;b.run=b.gal=1;b.blink=9;b.update(0)}
// 足もとから鼻先の先までの長さ。鼻先がゴールに届いた時がゴールになるよう、走る絵をこの分だけ後ろに置く
function noseOf(b){const p=b.pos.clone();b.pos.set(0,0,0);freeze(b,0);const z=tipOf(b).z;b.pos.copy(p);return z}
function raceShoot(q,zoom){const T=RS,c=q.card,{rank,time}=q.res,at=q.photo.at,A=rank[at],Z=rank[at+1],u=new RaceRule(c.seed,c.d,c.cond,q.up);u.quiet=true;while(u.t<time[at])u.step();const f=1-(u.t-time[at])/RACE.dt,cv=$('#rphoto canvas'),W=R.domElement.width,H=R.domElement.height,as=cv.width/cv.height;
  T.birds.forEach((b,r)=>{const s=u.b[r],o=laneOff(q.laneOf[r]);b.stride=2.2+r*1.3;b.flap=1+r;b.pos.set(OV.gx+Math.min(s.end&&s.end<=time[at]?9:mixN(s.px,s.x,f)-c.d,r===A?0:9),0,OV.R+o);freeze(b,Math.PI/2);const d=tipOf(b).x-b.pos.x;b.pos.x-=d;b.update(0);b.root.visible=!zoom||r===A||r===Z});
  const hide=[...T.tags,T.pick,T.bit.m,T.fx.m,...T.tape,T.gate,...T.boards,T.goal,T.stand],was=hide.map(o=>o.visible);for(const o of hide)o.visible=false;for(const w of T.crowd)w.m.visible=false;T.goal.visible=true;const gv=T.goal.children.map(o=>o.visible);T.goal.children.forEach((o,i)=>o.visible=i===0);
  const za=laneOff(q.laneOf[A]),zz=laneOff(q.laneOf[Z]),mz=zoom?(za+zz)/2:0,a=zoom?Math.asin(Math.min(.55,.8/Math.abs(za-zz))):.42,h=zoom?1.4+Math.abs(za-zz)*Math.sin(a):3.7,w=h*as,L=-w*(zoom?.66:.78),k=new THREE.OrthographicCamera(L,L+w,h/2,-h/2,.1,60);k.position.set(OV.gx,.5+Math.sin(a)*20,OV.R+mz+Math.cos(a)*20);k.lookAt(OV.gx,.5,OV.R+mz);
  sun.position.set(OV.gx-4,14,OV.R+9);sun.target.position.set(OV.gx,.3,OV.R);sun.target.updateMatrixWorld();R.render(scene,k);
  // 画面と写真の縦横の比がちがうので、描いた絵を引き伸ばして元の比に戻す
  cv.getContext('2d').drawImage(R.domElement,0,0,W,H,0,0,cv.width,cv.height);
  hide.forEach((o,i)=>o.visible=was[i]);T.goal.children.forEach((o,i)=>o.visible=gv[i]);for(const w2 of T.crowd)w2.m.visible=true;for(const b of T.birds)b.root.visible=true;
  // 線の位置（%）。ゴールの線と、争っている2匹の鼻先の先
  const pos=x=>(x-L)/w*100+'%',gap=(mixN(u.b[Z].px,u.b[Z].x,f)-c.d);const box=$('#rphoto .ln');box.replaceChildren();const line=(x,cls,r)=>{const e=document.createElement('i');e.className=cls;e.style.left=pos(x);if(r!==undefined){const n=document.createElement('b'),j=q.laneOf[r];n.textContent=j+1;n.style.cssText=`background:${RCOL[j][0]};color:${RCOL[j][1]}`;e.append(n)}box.append(e)};
  line(0,'g');if(zoom){line(0,'a',A);line(Math.min(gap,0),'z',Z)}}
// 写真判定の進行。終わったら true
function raceJudge(q,dt){const j=q.judge,e=$('#rphoto'),{rank,time}=q.res,at=q.photo.at,put2=(h,p)=>{$('#rphoto h2').textContent=h;$('#rphoto p').textContent=p};j.t+=dt;
  if(j.ph===0){j.ph=1;e.className='wait';e.hidden=false;put2('写真判定',`${at+1}着争いは接戦です。写真で確かめています`);say('');sfx('drum')}
  if(j.ph===1&&j.t>JUDGE.step[0]){j.ph=2;raceShoot(q,false);e.className='show';put2('写真判定','ゴールの瞬間です');sfx('shutter')}
  if(j.ph===2&&j.t>JUDGE.step[1]){j.ph=3;raceShoot(q,true);e.className='show zoom';put2('写真判定',`${RN(rank[at])}と${RN(rank[at+1])}、鼻先の差は…`);sfx('drum')}
  if(j.ph===3&&j.t>JUDGE.step[2]){j.ph=4;e.className='show zoom fin';put2(`${at+1}着 ${RN(rank[at])}`,`${RN(rank[at+1])}との差は ${(time[at+1]-time[at]).toFixed(3)}秒でした`);sfx('solve')}
  return j.t>JUDGE.step[3]}
// 着順と払い戻し
function raceOver(q){if(q.st==='result'||q.st==='bet')return;finOff();q.judged=true;const c=q.card,{rank,time}=q.res,p=q.paid;q.st='result';q.goal=false;q.judge=null;$('#rphoto').hidden=true;q.endT=0;q.t=0;fade();$('#ban').className='';
  $('#rrank').replaceChildren(...rank.map((r,i)=>{const e=document.createElement('li'),n=document.createElement('i'),b=document.createElement('b'),s=document.createElement('span');n.textContent=q.laneOf[r]+1;n.style.cssText=`background:${RCOL[q.laneOf[r]][0]};color:${RCOL[q.laneOf[r]][1]}`;b.textContent=RN(r);s.textContent=i?`+${(time[i]-time[0]).toFixed(2)}秒`:`${time[0].toFixed(2)}秒`;e.append(`${i+1}着`,n,b,s);
    // 出走時の倍率。払い戻しになったほうを赤く、賭けたものを枠で囲む
    for(const [kd,ok] of [['win',i===0],['place',i<3]]){const o=document.createElement('em');o.textContent=c[kd][r].toFixed(1)+'倍';o.className=(ok?'pay':'')+(p.n&&p.who===r&&p.kind===kd?' my':'');e.append(o)}
    if(p.n&&p.who===r)e.className='me';return e}));
  const w=p.who===null?'':RN(p.who),k=p.kind==='win'?'1着':'3着まで';$('#rpay').textContent=!p.n?'今回は賭けずに見ました':q.pay?`当たり！ ${w}「${k}」\n${p.n} × ${c[p.kind][p.who].toFixed(1)}倍 = ${q.pay}コイン`:`はずれ。${w}「${k}」${c[p.kind][p.who].toFixed(1)}倍\n賭けた${p.n}コインは戻りません`;$('#rpay').className=q.pay?'hit':'';
  const broke=S.coin<RACE.min;$('#rNext').textContent='次のレースへ';$('#rBack').textContent=broke?'お世話で稼ぐ':'お部屋にもどる';$('#rres').classList.toggle('broke',broke);$('#rBack').onclick=()=>q.out(broke);$('#rNext').onclick=()=>raceNext(q);$('#rres').hidden=false;
  sfx(q.pay?'clear':p.n?'over':'meet');say('')}
$('#rQ').onclick=()=>{const q=race;if(!q||q.stop)return;if(q.st==='bet'||q.st==='result')q.out(false)};
$('#rV').onclick=()=>{const q=race;if(!q)return;const k=Object.keys(RVIEW);q.view=k[(k.indexOf(q.view)+1)%k.length];q.cut=true;raceKeep(q)};
$('#rcourse').querySelector('path').setAttribute('d',Array.from({length:81},(_,i)=>{const p=OV.at(i*OV.LAP/80);return(i?'L':'M')+p.x.toFixed(1)+' '+p.z.toFixed(1)}).join('')+'Z');
{const l=$('#rcourse line');for(const [k,v] of [['x1',OV.gx],['x2',OV.gx],['y1',OV.R-3.6],['y2',OV.R+3.6]])l.setAttribute(k,v)}
