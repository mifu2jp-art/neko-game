/* 「ねこグランプリ」の舞台と進行。規則は tant.js、短いゲームの中身は tant-games.js、劇場は show.js
   机の上の舞台、落ち葉、粒、光は「おやつキャッチ」の物を借りる */
let tant=null,TS=null;
SKY.tmorning=SKY.bmorning;SKY.tnoon=SKY.bnoon;SKY.tnight=SKY.bnight;
// 時刻はすべてミリ秒で、画面の描画と指の操作に共通の時計を使う
const tnow=()=>window.__still?clock*1000:last||performance.now();
const CALK='neko-ikusei-cal';let tcal=0;try{const v=+localStorage.getItem(CALK);if(Number.isFinite(v))tcal=clamp(v,-120,120)}catch{}
const TICON={
  shut:'<rect x="5" y="12" width="38" height="25" rx="5" fill="#4a3a32"/><path d="M16 12l3-6h10l3 6z" fill="#4a3a32"/><circle cx="24" cy="25" r="9" fill="#fff8ec"/><circle cx="24" cy="25" r="6" fill="#3f8fb3"/><circle cx="36" cy="17" r="2" fill="#ffd45a"/>',
  egg:'<path d="M18 3h12l-2 7c7 3 10 9 10 14a14 13 0 0 1-28 0c0-5 3-11 10-14z" fill="#e4efe9" stroke="#7fa99b" stroke-width="2"/><path d="M17 20l5-5 4 4 5-3 1 8-5 6-6-2-5 1z" fill="#6b4a33"/><path d="M36 33l5-3 4 5-4 4-5-1z" fill="#e4efe9" stroke="#7fa99b" stroke-width="1.6"/>',
  count:'<path d="M24 4L43 18H5z" fill="#c2152f"/><path d="M9 18h30v19H9z" fill="#d9ab6b"/><circle cx="24" cy="27" r="8" fill="#4a2f1c"/><path d="M18.5 27.4L18.8 20.6L22.4 23.6H25.6L29.2 20.6L29.5 27.4C29.5 34.0 18.5 34.0 18.5 27.4z" fill="#e0954a"/><circle cx="22" cy="27.5" r="1" fill="#33251d"/><circle cx="26" cy="27.5" r="1" fill="#33251d"/>',
  nest:'<path d="M7 36C5 14 14 4 24 4s19 10 17 32z" fill="#c99a4e"/><ellipse cx="24" cy="25" rx="11" ry="10" fill="#4a2f1c"/><path d="M17 26.3L17.4 17.5L21.9 21.4H26.1L30.6 17.5L31 26.3C31 34.7 17 34.7 17 26.3z" fill="#6d5b44"/><circle cx="21.5" cy="26" r="1.2" fill="#ffe9a0"/><circle cx="26.5" cy="26" r="1.2" fill="#ffe9a0"/><path d="M4 33l-2-4M44 33l2-4" stroke="#c2152f" stroke-width="2.6" stroke-linecap="round"/>',
  eat:'<path d="M8 20c6-11 20-11 26-1l8-7v17l-8-7c-6 9-20 9-26-2z" fill="#93a6b1"/><path d="M10 22c6 6 16 6 22 0" stroke="#eef2f2" stroke-width="3" fill="none"/><circle cx="14" cy="18" r="2" fill="#33251d"/><path d="M3 6h8M17 4h8M5 36h8M30 36h8" stroke="#c2152f" stroke-width="3" stroke-linecap="round"/>',
  odd:'<path d="M4.4 13.4L4.7 6.4L8.3 9.5H11.7L15.3 6.4L15.6 13.4C15.6 20.2 4.4 20.2 4.4 13.4z" fill="#6d5b44"/><path d="M18.4 13.4L18.7 6.4L22.3 9.5H25.7L29.3 6.4L29.6 13.4C29.6 20.2 18.4 20.2 18.4 13.4z" fill="#6d5b44"/><path d="M32.4 13.4L32.7 6.4L36.3 9.5H39.7L43.3 6.4L43.6 13.4C43.6 20.2 32.4 20.2 32.4 13.4z" fill="#6d5b44"/><path d="M4.4 29.4L4.7 22.4L8.3 25.5H11.7L15.3 22.4L15.6 29.4C15.6 36.2 4.4 36.2 4.4 29.4z" fill="#6d5b44"/><path d="M32.4 29.4L32.7 22.4L36.3 25.5H39.7L43.3 22.4L43.6 29.4C43.6 36.2 32.4 36.2 32.4 29.4z" fill="#6d5b44"/><path d="M18.4 29.4L18.7 22.4L22.3 25.5H25.7L29.3 22.4L29.6 29.4C29.6 36.2 18.4 36.2 18.4 29.4z" fill="#e0954a"/><circle cx="24" cy="29" r="9" fill="none" stroke="#c2152f" stroke-width="3"/><path d="M30 35l6 5" stroke="#c2152f" stroke-width="4" stroke-linecap="round"/>',
  nap:'<path d="M31 5a16 16 0 1 0 11 25A17 17 0 0 1 31 5z" fill="#7d86bb"/><path d="M12 21q3 3 6 0M22 21q3 3 6 0" stroke="#fff8ec" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M35 8h7l-7 8h7" stroke="#d6a746" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'};
const TINFO={shut:['決定的瞬間','すき間の真ん中を通る瞬間に、シャッターを切ります'],egg:['花びんのかけら','穴にぴったり合うかけらを選びます'],count:['何匹のこった','小屋に入った子と出た子を数えます'],nest:['つぐらシャッフル','わらの寝床「猫つぐら」を目で追い、いる所を当てます'],eat:['煮干しの早食い','左右のボタンを連打します'],odd:['ちがう子さがし','1匹だけちがう子に触ります'],nap:['いっしょにおやすみ','2匹とも目を閉じた瞬間に、明かりを消します']};
const TSHORT={shut:'シャッター',egg:'花びん',count:'何匹',nest:'つぐら',eat:'早食い',odd:'ちがう子',nap:'おやすみ'};   // ルーレットに書く短い名前
/* ---- 舞台の道具 ---- */
function buildTant(){if(!NS)NS=buildBean();const g=new THREE.Group();g.visible=false;scene.add(g);
  const std=(c,o={})=>new THREE.MeshPhysicalMaterial({color:lin(c),roughness:.55,...o}),basic=o=>new THREE.MeshBasicMaterial({toneMapped:false,...o}),mesh=(geo,m,to=g,x=0,y=0,z=0,sh=true)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=sh;to.add(q);return q},lat=(pts,m,to,x=0,y=0,z=0,n=40)=>mesh(new THREE.LatheGeometry(pts.map(a=>new THREE.Vector2(...a)),n),m,to,x,y,z),grp=(v=false)=>{const q=new THREE.Group();q.visible=v;g.add(q);return q};
  // 小さなシルクハット。茶色の猫は赤、黒の猫は紺
  const hats={};for(const [k,c] of [['cha','#b3142f'],['kuro','#1f3a78']]){const h=hats[k]=new THREE.Group(),m=std(c,{roughness:.6,sheen:1,sheenRoughness:.3,sheenColor:new THREE.Color(.6,.5,.5),side:THREE.DoubleSide}),gd=std('#f0c050',{metalness:.85,roughness:.28});
    lat([[0,.2],[.085,.2],[.108,.196],[.112,.185],[.1,.1],[.1,.012],[.115,.006],[.165,.014],[.172,.02],[.165,.0],[.09,-.012],[0,-.012]],m,h);lat([[.102,.02],[.107,.022],[.107,.062],[.102,.064]],gd,h);const s=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.016:.036;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r)}mesh(new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false}),gd,h,0,.045,.106)}
  for(const k in B){const h=hats[k],s=k==='cha'?1:-1;h.position.set(-s*.03,.165,.0);h.rotation.set(-.12,0,s*.24);h.visible=false;B[k].head.add(h)}
  // すき間のある戸（よろい戸）と、中央の目印
  const door=grp(),doorM=NSvm({roughness:.5,clearcoat:.25}),doors=[1,-1].map(()=>mesh(new THREE.BufferGeometry(),doorM,door)),tape=mesh(new THREE.PlaneGeometry(.035,1.5),basic({color:lin('#e8203f')}),door,0,.012,.75,false);tape.rotation.x=-Math.PI/2;const tri=mesh(new THREE.CircleGeometry(.11,3,Math.PI/2),basic({color:lin('#e8203f')}),door,0,.016,1.42,false);tri.rotation.x=-Math.PI/2;
  // 箱
  const pots=[0,1,2,3,4].map(()=>{const p=grp(),m=WS.nest.children[0],q=mesh(m.geometry,m.material,p);q.scale.setScalar(.62);return p});
  // 小屋
  const hut=grp(),wd=std('#ffffff',{map:WOOD('#dcb27a','#8a5a2c',[.7,.7]),roughness:.6}),hole=basic({color:lin('#22130b')});mesh(rbox(3,2,1.3,.05),wd,hut,0,1,-.5);for(let i=1;i<6;i++)mesh(rbox(3.01,.018,1.31,.004),std('#8a5a2c'),hut,0,i*.34,-.5,false);const roof=new THREE.Group();roof.position.set(0,2,-.5);hut.add(roof);
  {const sh=new THREE.Shape();sh.moveTo(-1.5,0);sh.lineTo(1.5,0);sh.lineTo(0,.95);sh.closePath();const e=new THREE.ExtrudeGeometry(sh,{depth:1.26,bevelEnabled:false});e.translate(0,0,-.63);mesh(e,std('#e5c190'),roof);for(const s of [1,-1]){const a=Math.atan2(.95,1.5),r=mesh(rbox(2.05,.12,1.65,.04),std('#b51c33',{roughness:.45,clearcoat:.5}),roof,s*.8,.5,0);r.rotation.z=-s*a;for(let i=0;i<5;i++){const l=mesh(rbox(.035,.05,1.66,.01),std('#8f1226'),roof,s*(.12+i*.36),.985-(.12+i*.36)*.633+.03,0,false);l.rotation.z=-s*a}}}
  for(const s of [-1,1]){const r=mesh(new THREE.TorusGeometry(.43,.06,12,36),std('#a8763d',{roughness:.5}),hut,s*.78,1.18,.16);mesh(new THREE.CircleGeometry(.42,32),hole,hut,s*.78,1.18,.158,false);const p=mesh(new THREE.CylinderGeometry(.04,.04,.42,10),std('#a8763d'),hut,s*.78,.6,.32);p.rotation.x=Math.PI/2}
  // 煮干し。粒を1つずつ消せるようにする
  const EARN=110,grain=fuse(fishParts(.4,{seg:12})),ears=[-1,1].map(s=>{const e=grp(),im=new THREE.InstancedMesh(grain,NSvm({side:THREE.DoubleSide,roughness:.36,metalness:.15,emissive:lin('#3b4650'),emissiveIntensity:.2}),EARN);im.castShadow=true;im.frustumCulled=false;e.add(im);const L=[],cs=['#ffffff','#e3e8ea','#f6efe2','#cfd8dc'].map(lin);
    for(let i=0;i<EARN;i++){const t=(i+.5)/EARN,a=i*2.4,w=(.2*Math.pow(Math.sin(Math.PI*Math.min(1,.1+t*.88)),.7)+.03)*(.75+.35*Math.random());L.push({x:Math.cos(a)*w,y:2.9-t*2.3,z:Math.sin(a)*w,s:.85+Math.random()*.35,o:-t+Math.random()*.9,a:-a,r:rnd(-.5,.3)});im.setColorAt(i,cs[i%4])}L.sort((a,b)=>a.o-b.o);
    mesh(new THREE.CylinderGeometry(.018,.012,3.2,7),std('#a8a15e'),e,0,2.2,0);const c=mesh(new THREE.TorusGeometry(.06,.02,8,16),std('#c2152f'),e,0,3,0);c.rotation.x=Math.PI/2;return{e,im,L}});
  // ひな壇
  const steps=grp(),red=std('#76152a',{roughness:1}),tr0=[0,1,2,3].map(i=>{const q=mesh(rbox(11,1,1,.03),red,steps,0,0,0);mesh(rbox(11.02,.05,.05,.02),std('#d9a94e',{metalness:.7,roughness:.35}),q,0,.49,.49,false);return q});
  // たまごと、かけらの皿
  const egg=grp(),back=mesh(new THREE.LatheGeometry(Array.from({length:25},(_,i)=>{const y=-1.27*Math.cos(i/24*Math.PI);return new THREE.Vector2(eggW(y)*.95,y*.96)}),48),std('#6b4c34',{roughness:1,side:THREE.BackSide}),egg,0,1.62,0,false);back.scale.z=.9;lat([[0,.0],[.62,.0],[.66,.05],[.42,.16],[.4,.24],[.62,.42],[.6,.44],[.34,.26],[0,.24]],std('#f7f3ea',{roughness:.2,clearcoat:1,side:THREE.DoubleSide}),egg);
  lat([[.36,1.2],[.27,1.3],[.23,1.42],[.27,1.55],[.4,1.64],[.42,1.67],[.38,1.66],[.2,1.5],[.2,1.3]],std('#fffaf0',{roughness:.3,clearcoat:.8,side:THREE.DoubleSide}),egg,0,1.62-.12,0).scale.z=.9;
  const eggT=[0,1,2,3].map(v=>canvasTex(512,512,(c,w,h)=>{const bg=['#e4efe9','#f6e8cf','#fbe3e0','#e6e6f4'][v],q=c.createRadialGradient(w*.4,h*.32,20,w/2,h/2,w*.62);q.addColorStop(0,'#ffffff');q.addColorStop(.35,bg);q.addColorStop(1,bg);c.fillStyle=q;c.fillRect(0,0,w,h);
      if(v===0)for(let i=0;i<360;i++){c.fillStyle=['#7fa99b','#5f8a7e','#a8c6ba'][i%3];c.globalAlpha=.75;c.beginPath();c.ellipse(Math.random()*w,Math.random()*h,1.5+Math.random()*5,1.5+Math.random()*4,Math.random()*3,0,7);c.fill()}
      if(v===1)for(let i=0;i<240;i++){c.fillStyle=['#a5713c','#c79055','#7d5128'][i%3];c.globalAlpha=.7;c.beginPath();c.ellipse(Math.random()*w,Math.random()*h,2+Math.random()*7,2+Math.random()*5,Math.random()*3,0,7);c.fill()}
      if(v>1){c.lineWidth=15;c.lineJoin='round';for(let j=0;j<6;j++){c.strokeStyle=(v===2?['#d9566c','#f0a6a8','#c2152f']:['#5c6fb0','#a7b2dc','#d6a746'])[j%3];c.beginPath();for(let i=0;i<=16;i++)c.lineTo(i*32,50+j*84+(i%2?16:-16));c.stroke()}}c.globalAlpha=1})),eggM=eggT.map(t=>std('#ffffff',{map:t,roughness:.42,clearcoat:.35})),rim=std('#fffaf0',{roughness:.7,side:THREE.DoubleSide}),plate=std('#fffdf6',{roughness:.3,clearcoat:.8});
  const numT=[1,2,3,4].map(n=>canvasTex(64,64,c=>{c.fillStyle='#c2152f';c.beginPath();c.arc(32,32,30,0,7);c.fill();c.fillStyle='#fff';c.font='bold 40px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(n,32,35)})),plates=[0,1,2,3].map(i=>{const p=grp(),d=mesh(new THREE.CylinderGeometry(.86,.86,.06,48),plate,p,0,0,-.12);d.rotation.x=Math.PI/2;const r=mesh(new THREE.TorusGeometry(.84,.025,8,56),std('#d9a94e',{metalness:.6,roughness:.35}),p,0,0,-.08,false);mesh(new THREE.PlaneGeometry(.34,.34),basic({map:numT[i],transparent:true,depthWrite:false}),p,-.72,.62,.12,false);return{p,r}});
  // 台と電球
  const nap=grp(),bark=WS.bark,pr=mesh(new THREE.CylinderGeometry(.075,.075,5,16),bark,nap,0,.72,0);pr.rotation.z=Math.PI/2;for(const s of [-1,1])mesh(rbox(.16,.95,.16,.04),std('#7b5434'),nap,s*2.2,.4,0);const bulb=mesh(new THREE.SphereGeometry(.13,20,16),basic({color:0xffe9b0}),nap,0,2.12,-.5,false);mesh(new THREE.CylinderGeometry(.05,.06,.12,14),std('#33312f'),nap,0,2.28,-.5,false);mesh(new THREE.CylinderGeometry(.01,.01,2,5),std('#33312f'),nap,0,3.3,-.5,false);
  // 注目の光。容疑者と、選ばれた物の後ろに置く
  g.traverse(o=>{const m=o.material;if(m&&'envMapIntensity'in m&&!mats.has(m)){m.userData.e=m.envMapIntensity;mats.add(m)}});for(const k in hats)hats[k].traverse(o=>{const m=o.material;if(m&&'envMapIntensity'in m&&!mats.has(m)){m.userData.e=m.envMapIntensity;mats.add(m)}});envNow=-1;
  return{g,hats,door,doors,tape,tri,pots,hut,roof,ears,steps,tr0,egg,eggM,rim,plates,nap,bulb,std,mesh,made:[],booth:null}}
const NSvm=o=>new THREE.MeshPhysicalMaterial({vertexColors:true,...o});
/* 大勢の猫。本物の立体モデルを別の場所で描いて絵にし、板に貼って並べる。何匹いても重くならない */
function booth(){if(TS.booth)return TS.booth;const s=new THREE.Scene();s.environment=scene.environment;const l=new THREE.DirectionalLight(0xffffff,1.55);l.position.set(-3,6,6);s.add(l,l.target);const b={};for(const k of ['cha','kuro'])b[k]=[new Cat(k,s),new Cat(k,s)];for(const k in b)for(const q of b[k])q.root.visible=false;
  const rt=(w,h)=>new THREE.WebGLRenderTarget(w,h,{samples:4,type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter}),live=rt(1024,512),deck=rt(2560,1024),c=new THREE.PerspectiveCamera(14,1,.5,30);c.position.set(0,.62,7);c.lookAt(0,.56,0);
  const cell=(t,u,v,w,h,n)=>{const g=new THREE.PlaneGeometry(1.72,1.72),a=g.attributes.uv;g.translate(0,.56,0);for(let i=0;i<a.count;i++)a.setXY(i,(u+a.getX(i))*w,(v+a.getY(i))*h);const q=new Swarm(g,cutM(t.texture),40,TS.g);q.m.renderOrder=4;q.begin();q.end();return q};
  const old=new THREE.Color(),shoot=(t,n,x,y,sz,bird)=>{for(const k in b)for(const q of b[k])q.root.visible=q===bird;R.getClearColor(old);const al=R.getClearAlpha();t.viewport.set(x*sz,y*sz,sz,sz);t.scissor.set(x*sz,y*sz,sz,sz);t.scissorTest=true;R.setRenderTarget(t);R.setClearColor(0,0);R.render(s,c);R.setRenderTarget(null);R.setClearColor(old,al)};
  const S2={live:[cell(live,0,0,.5,1),cell(live,1,0,.5,1)],deck:{}};
  ['cha','kuro'].forEach((k,j)=>{const q=b[k][0];S2.deck[k]=[];for(let i=0;i<5;i++){Object.assign(q.want,i<4?{yaw:Math.PI/2,tilt:1.05,hp:-.85,open:1,tail:.2,fluff:0}:{yaw:.25,tilt:0,hp:0,open:0,tail:0,hy:0});for(const p in q.want)q.p[p]=q.want[p];q.flap=i<4?[1.3,.2,-.9,-1.6][i]:0;q.air=i<4?1:0;q.blink=9;q.pos.set(0,i<4?.12:0,0);q.update(0);shoot(deck,1,i,j,512,q);S2.deck[k].push(cell(deck,i,j,.2,.5))}for(const p in q.want)q.want[p]=q.p[p]=0;q.pos.set(0,0,0);q.air=0});
  return TS.booth={b,rt:live,shoot,...S2}}
// 描いた絵のふちは背景の黒と混ざっているので、透け具合で割って元の色に戻す
function cutM(map){const m=new THREE.MeshBasicMaterial({map,transparent:true,alphaTest:.03,side:THREE.DoubleSide,depthWrite:false});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb/=max(diffuseColor.a,.01);')};return m}
const allCells=()=>TS.booth?[...TS.booth.live,...TS.booth.deck.cha,...TS.booth.deck.kuro]:[];

function tantStage(on){if(on&&!TS)TS=buildTant();for(const o of [...C.cage,...C.roomSet])o.visible=on?false:!C.props.includes(o);NS.g.visible=TS.g.visible=on;borrow(DS.g,on);borrow(WS.g,on);if(on)DS.g.position.set(0,0,0);for(const k in TS.hats)TS.hats[k].visible=on;if(!on){filmEnd();showOn(false);POST.free()}
  tClear();if(!on){for(const k in B)B[k].run=0;sun.position.set(-3.4,6.2,5);sun.target.position.set(0,1.9,0);view.fixed=null;for(const m of TS.made)m.geometry.dispose();for(const m of TS.made)m.parent?.remove(m);TS.made.length=0}
  else{sun.position.set(-3.6,8.5,6.5);sun.target.position.set(0,1.2,-.4);for(const k in NS.it){NS.it[k].begin();NS.it[k].end()}for(const k of ['mark','alert','glow','foot','shade','bit','fly','steam']){NS[k].begin();NS[k].end()}
    NS.seedsP.forEach((p,i)=>{O.position.set(p.x,.66,p.z);O.rotation.set(p.a,p.r,p.a);O.scale.set(.95,.8*p.s,.95);O.updateMatrix();NS.plant.setMatrixAt(i,O.matrix)});NS.plant.instanceMatrix.needsUpdate=true}
  const s=sun.shadow.camera,k=on?7.6:3;Object.assign(s,{left:-k,right:k,top:on?5.4:3.4,bottom:on?-4.6:-3.2,far:on?26:16});s.updateProjectionMatrix();NS.bits.length=0;$('#pops').replaceChildren();
  for(const q in B){B[q].root.visible=true;B[q].air=0;B[q].root.scale.setScalar(1)}document.body.classList.toggle('prix',on);size()}
// 道具をすべて片づけて、次のゲームの準備をする
function tClear(){const T=TS;for(const o of [T.door,T.hut,T.steps,T.egg,T.nap,...T.pots,...T.ears.map(e=>e.e),...T.plates.map(p=>p.p)])o.visible=false;T.roof.position.y=2;T.roof.rotation.z=0;for(const c of allCells()){c.begin();c.end()}NS.pot.visible=true;
  for(const m of T.made){m.parent?.remove(m);m.geometry.dispose()}T.made.length=0;
  for(const k in B){const b=B[k];b.root.visible=false;b.root.scale.setScalar(1);b.run=0;b.air=0;b.shake=b.nib=0;A[k].calm();A[k].set({yaw:0,hy:0});}
  $('#tphoto').className='';$('#tname').className='';$('#tdark').className='';tKeys([]);document.body.classList.remove('tshut')}
/* ---- 操作 ---- 画面のどこを触っても届く。左右の端のボタンは tKeys で並べる。q.tap に {t:時刻, x,y:位置, i:ボタンの番号, side} を渡す */
const tstamp=e=>{const p=performance.now();return window.__still?clock*1000:Math.abs(e.timeStamp-p)<1000?e.timeStamp:p};
function tKeys(list,cls=''){const w=$('#tkeys');w.className=cls;w.replaceChildren(...list.map((q,i)=>{const b=document.createElement('button');b.type='button';b.dataset.i=i;b.className='k'+(q.s??(i%2?'r':'l'))+(q.up?' up':'');b.append(q.t,...(q.d!==undefined?[Object.assign(document.createElement('small'),{textContent:q.d})]:[]));return b}))}
const tKey=i=>$('#tkeys').children[i];
const TGO=(t,d)=>[{t,d,s:'l'},{t,d,s:'r'}];
function tTap(o){const q=tant;if(!q||q.stop)return;q.tap?.(o)}
{const P=$('#tpad'),down=new Set();P.onpointerdown=e=>{if(!tant||e.pointerType==='mouse'&&e.button)return;const t=tstamp(e);e.preventDefault();const b=e.target.closest('button'),p=loc(e),m=$('main');if(b){b.classList.add('on');setTimeout(()=>b.classList.remove('on'),90)}tTap({t,x:p.x,y:p.y,i:b?+b.dataset.i:null,side:p.x<m.clientWidth/2?'cha':'kuro'})};P.oncontextmenu=e=>e.preventDefault();
  P.onclick=e=>{const b=e.target.closest('button');if(b&&e.detail===0)tTap({t:tstamp(e),x:-1,y:-1,i:+b.dataset.i,side:+b.dataset.i%2?'kuro':'cha'})};
  addEventListener('keydown',e=>{if(!tant||tant.stop||!$('#choice').hidden||!$('#prep').hidden)return;if(e.target.closest?.('#tkeys')&&(e.key===' '||e.key==='Enter')||e.target.id==='tQ')return;const n='1234'.indexOf(e.key),k=e.key.toLowerCase(),side={a:'cha',arrowleft:'cha',l:'kuro',arrowright:'kuro'}[k],go=k===' '||k==='enter';if(!go&&n<0&&!side)return;e.preventDefault();if(e.repeat||down.has(k))return;down.add(k);
    const c=$('#tkeys').children,i=go?0:n>=0?n:side==='cha'?0:1;const b=c[Math.min(i,c.length-1)];if(b){b.classList.add('on');setTimeout(()=>b.classList.remove('on'),90)}tTap({t:tstamp(e),x:-1,y:-1,i:i,n,go,side:side||'cha'})});addEventListener('keyup',e=>down.delete(e.key.toLowerCase()));addEventListener('blur',()=>down.clear());
  $('#tQ').onclick=()=>tant&&!tant.stop&&tant.quit()}
// 画面上の位置が、世界のどこに近いか
function tNear(o,list,rad){let best=-1,bd=1;list.forEach((v,i)=>{if(!v)return;const [x,y]=screen(v),[x2]=screen(V(v.x+rad,v.y,v.z)),d=Math.hypot(o.x-x,o.y-y)/Math.abs(x2-x);if(d<bd){bd=d;best=i}});return best}

/* ---- 毎フレーム ---- */
function tantTick(dt){const q=tant,F=NS;q.now=tnow();if(q.prev&&q.now-q.prev>400){q.gap=q.now-q.prev;q.onGap?.(q.gap)}q.prev=q.now;
  for(const k of ['mark','alert','glow','foot','shade','bit','steam'])F[k].begin();for(const c of allCells())c.begin();
  if(!q.stop&&q.tm&&q.tm.on){const was=q.tm.t;q.tm.t=Math.max(0,q.tm.t-dt);if(q.tm.t<3&&Math.ceil(was)!==Math.ceil(q.tm.t)&&q.tm.t>0)sfx('tick')}
  for(const k in B)B[k].blink=q.noBlink?9:B[k].blink;
  if(SH)SH.glow.begin();
  // カメラは、場面ごとの広さへなめらかに寄る
  const m=$('main'),as=m.clientWidth/m.clientHeight,h=Math.max(q.cam.h,q.cam.w/as),k=q.cut?1:1-Math.exp(-5*dt);q.cut=false;q.vh=mixN(q.vh||h,h,k);q.vy=mixN(q.vy??q.cam.y,q.cam.y+(h-q.cam.h)*.36,k);q.vw=q.vh*as;q.shake=Math.max(0,q.shake-dt);const j=calm.matches?0:q.shake*.15;view.fixed={c:V(Math.sin(clock*71)*j,q.vy+Math.cos(clock*63)*j,0),w:1,h:q.vh,up:.05,flat:true};if(!fcam)camera(-1);
  q.tick?.(dt);if(q.show&&SH.stage.visible)SH.tick(dt);if(SH){SH.glow.end();SH.glow.m.instanceColor.needsUpdate=true}
  for(let i=F.bits.length-1;i>=0;i--){const b=F.bits[i];b.l-=dt;if(b.l<=0){F.bits.splice(i,1);continue}b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=1-1.6*dt;b.vy-=6*dt}F.bits.forEach((b,i)=>{F.bit.m.setColorAt(i,b.c);F.bit.at(b.x,b.y,b.z,b.s*Math.min(1,b.l*2.5),0,0,0)});F.bit.m.instanceColor.needsUpdate=true;
  if(!q.show){const K=F.T[q.look];for(const [i,l] of (K.userData.lamp||[]).entries())l.rotation.z=calm.matches?0:Math.sin(clock*.9+i)*.015;if(K.userData.flame){const n=1+.1*Math.sin(clock*19)+.06*Math.sin(clock*31);K.userData.flame[0].scale.set(1,2.1*n,1);K.userData.flame[1].scale.setScalar(2.2*n)}if(!q.clo||clock-q.clo>.05){q.clo=clock;for(const c of K.userData.cloth||[]){const p=c.geometry.attributes.position,o=c.userData.p;for(let i=0;i<p.count;i++){const x=o[i*3],t=-o[i*3+1]/6.4;p.setZ(i,Math.sin(x*7+Math.sin(clock*.8+t*2)*.5)*.14+(calm.matches?0:Math.sin(clock*1.6+t*4+x)*.06*t));p.setX(i,x+Math.sin(clock*1.1+t*2)*.05*t)}p.needsUpdate=true;c.geometry.computeVertexNormals()}}}
  for(const k of ['mark','alert','glow','foot','shade','bit','steam'])F[k].end();for(const c of allCells())c.end();
  // 表示
  put('#tNm',q.rec?`${q.shotN||0}/${TANT.rec.length}枚`:q.round>=TANT.rounds-1?'最終戦':`第${q.round+1}戦 / ${TANT.rounds}`);q.disp=q.score-q.disp<1?q.score:mixN(q.disp,q.score,1-Math.exp(-7*dt));put('#tPt',String(Math.round(q.disp)));$('#tAv').hidden=!q.rec;if(q.rec)put('#tAv',q.photos.length?`平均 ${secs(recMean(q.photos))}秒`:'平均 --');
  $('#tBox').hidden=!q.tm;if(q.tm){put('#tBar',(q.tm.t/q.tm.max*100).toFixed(1)+'%','width');$('#tBar').classList.toggle('hot',q.tm.t<3)}
  if(q.stop)return;for(let i=q.wants.length-1;i>=0;i--)if(q.wants[i].f()){const w=q.wants.splice(i,1)[0];w.ok()}}
const tShade=(x,y,s,z=0)=>NS.shade.at(x,.012,z,s*(.35+.75*clamp(1-y/5.2,.12,1)),-Math.PI/2,0,0,.62);
/* 走る猫。fix=姿勢をすぐに合わせる */
function tActor(kind,x,dir,dt,o={}){const z=o.z??-.05,go=o.go!==false,b=B[kind],p={yaw:dir*Math.PI/2,tilt:.42,hp:-.36,open:.12};b.root.visible=true;b.root.scale.setScalar(o.s||1);b.air=0;b.run=go?1:0;b.stride=(b.stride||0)+(go?dt*(o.v||5)*4.6:0);b.pos.set(x-(go?dir*.1:0),(o.y||0)+(go?Math.abs(Math.sin(b.stride))*.07:0),z);A[kind].set(go?{...p,hy:0,hr:0,crouch:0,tail:.35,fluff:0,shut:0,roll:0}:{});if(o.fix)Object.assign(b.p,p);tShade(x,0,.85,z)}
// 走っていないときの2匹。o は姿勢の目標
function tBird(k,x,y,z,o={},s=1){const b=B[k];b.root.visible=true;b.root.scale.setScalar(s);b.run=0;b.pos.set(x,y,z);A[k].set(o)}
/* ---- 進行 ---- */
function playTant(n){return new Promise(ok=>{filmEnd();const L=TANT.courses[n];
  const q=tant={n,L,look:'noon',rec:!!L.rec,round:0,score:0,disp:0,photos:[],shots:[],done:[],log:[],wants:[],shake:0,cam:{y:2,h:4.6,w:9.6},cut:true,tm:null,stop:false,show:false,r:Math.random,
    wait:s=>new Promise(r=>{const t=clock+s;q.wants.push({f:()=>clock>=t,ok:r})}),until:f=>new Promise(r=>q.wants.push({f,ok:r})),
    press:()=>new Promise(r=>{q.tap=o=>{q.tap=null;r(o)}}),
    limit(s){q.tm={t:s,max:s,on:true}},add(p){q.score+=Math.round(p)},end(r){if(q.stop)return;q.stop=true;q.tm=null;ok(r)},quit(){q.stop=true;$('#tsheet').hidden=$('#taward').hidden=true;if(!$('#choice').hidden)choose(null);ok(null)}};
  tClear();tLook(q,q.look);(q.rec?recFlow(q):prixFlow(q)).catch(e=>{console.error(e);q.end(null)});sky(1);if(!fcam)camera(-1)})}
const tflash=()=>{if(calm.matches)return;const e=$('#tflash');e.className='';void e.offsetWidth;e.className='on'};
// 机の上の舞台に切りかえる
function tLook(q,look){q.show=false;q.look=look;showOn(false);NS.g.visible=true;for(const k in NS.T)NS.T[k].visible=k===look;for(const k in TS.hats)TS.hats[k].visible=true}
// 劇場に切りかえる
function tShow(q,o,cam){tClear();NS.pot.visible=false;q.show=true;for(const k in NS.T)NS.T[k].visible=false;showOn(true,o);fcam=cam;postSet({vig:.55});q.tick=null;q.tap=null;q.noBlink=false;q.onGap=null;fade();sky(1)}
function scene2(q,cam,tick){tClear();q.tick=tick||null;q.tap=null;q.noBlink=false;q.onGap=null;q.cam=cam;q.cut=true;fade()}
// 2匹が立っている場面
const duoTick=(q,pose=()=>({}),at)=>dt=>{const x=at?q.vw/2*at:Math.min(3.6,q.vw/2-1.05);for(const [k,s] of [['cha',-1],['kuro',1]]){const h=Math.max(0,Math.sin(clock*3.1+(s>0?1.2:0)));tBird(k,s*x,h>.86?(h-.86)*.9:0,.2,{yaw:-s*.55,hy:-s*.25,hr:Math.sin(clock*.9+s)*.22,fluff:.1,...pose(k,s)});tShade(s*x,0,.85,.2)}};
/* 6回戦。ルーレットで選んで遊び、点を足していく */
async function prixFlow(q){await Promise.all([fontReady(),loadIcons()]);if(q.stop)return;for(q.round=0;q.round<TANT.rounds;q.round++){const id=await tWheel(q),d=roundD(q.L,q.round);q.done.push(id);tLook(q,TANT.looks[q.round]);sky(1);const p=await tRun(q,id,d);q.log.push({id,p,ok:q.ok})}
  q.round=TANT.rounds-1;await tAward(q);const m=medalOf(q.score);q.end({score:q.score,win:m<3,medal:m,effect:{mood:30,pair:3-Math.min(2,m)}})}
// 1つのゲームを遊び、得点を返す
async function tRun(q,id,d){const [name,how]=TINFO[id];q.tm=null;const G=TPLAY[id];scene2(q,{y:2,h:4.6,w:9.6});say('');const r=await G(q,d,async(t=1.5,txt)=>{banner(name,txt||how);await q.wait(t)}),left=q.tm?q.tm.t/q.tm.max:0;if(q.tm)q.tm.on=false;q.tap=null;const p=roundPts(r,left,q.round),x2=q.round===TANT.rounds-1&&p?'（2倍）':'';q.ok=r.ok;q.add(p);
  if(r.ok){sfx('right');banner(r.head||'成功',`+${p}点${x2}`);for(let i=0;i<4;i++)crumb(rnd(-3,3),rnd(1.6,3.4),9,i%2?'#ffe08a':'#ff9aa8',3)}
  else{sfx('wrong');q.shake=.3;const n=r.note||(q.tm&&q.tm.t<=0?'時間切れです':'');banner(r.head||'失敗',`${n}${p?`${n?'。':''}できた分の +${p}点${x2}`:''}`)}
  await q.wait(r.ok?1.4:2);q.tm=null;return p}
/* ルーレット。押すとゆっくり止まる。止まる場所は、押したときの角度と速さで決まる */
async function tWheel(q){const l=wheelLeft(q.done),n=l.length,w=2*Math.PI/n,last=q.round===TANT.rounds-1;tShow(q,{seats:true},{p:V(0,1.95,10.6),t:V(0,2.12,-1),f:27,r:0,dof:0,z:0});SH.paintWheel(l);SH.ang=rnd(0,6.28);const t0=clock;let v=0,st=null,k=0;const nm2=$('#tname');nm2.className='on';
  q.tick=dt=>{const u=clock-t0,e=ezo(u/1.1);fcam.p.set(Math.sin(clock*.35)*.3,mixN(1.5,1.95,e),mixN(8.9,10.6,e));k=mixN(k,st?1:0,1-Math.exp(-1.6*dt));fcam.p.z-=k*1.7;fcam.t.y=2.12+k*.5;fcam.dof=k*.35;const was=SH.ang;
    if(!st){v=mixN(v,6.4,1-Math.exp(-3*dt));SH.ang+=v*dt}else{st.t=Math.min(st.T,st.t+dt);const x=st.t/st.T;SH.ang=st.a+(st.to-st.a)*(1-Math.pow(1-x,2))}
    if(Math.floor(was/w)!==Math.floor(SH.ang/w)){sfx('tick');SH.flick=1}const now=l[((Math.floor(SH.ang/w)%n)+n)%n];if(nm2.textContent!==TINFO[now][0])nm2.textContent=TINFO[now][0];SH.warm.position.set(0,.8,4);SH.warm.intensity=.45;
    const win=st&&st.t>=st.T;for(const [b,s] of [['cha',-1],['kuro',1]]){const h=win?Math.abs(Math.sin(clock*8+(s>0?1:0)))*.22:0,x=s*2.62;tBird(b,x,h,.6,{yaw:-s*.75,hy:-s*.3,hp:-.28,hr:Math.sin(clock*(st&&!win?9:1.2)+s)*(st&&!win?.12:.2),gape:win&&Math.sin(clock*14)>0?1:0,open:h>.1?.5:0,fluff:.15});tShade(x,h,.85,.6)}if(win)SH.rain(dt,16)};
  tKeys(TGO('とめる'));say(last?'最終戦です。得点は2倍になります':q.round?`残りは${n}つです。次のゲームを決めましょう`:'回っている間に押すと、遊ぶゲームが決まります');if(last){sfx('alarm');banner('最終戦','得点2倍')}
  await q.wait(.7);await q.press();const T=2.5;st={a:SH.ang,t:0,T,...wheelStop(SH.ang,v,T,n)};sfx('pickup');tKeys([]);say('');await q.until(()=>st.t>=st.T);const id=l[st.i];SH.wb='win';nm2.className='on set';sfx('good');voice('cha','nya');voice('kuro','nya');SH.burst(36,-3,.3,1,1.6,7,1.4);SH.burst(36,3,.3,1,-1.6,7,1.4);await q.wait(1.5);nm2.className='';return id}
/* 表彰式。得点を1回戦ずつ足して見せ、賞と順位を発表する */
async function tAward(q){const m=medalOf(q.score),e=$('#taward'),tb=e.querySelector('ol'),old=S.tant.top[q.n].slice(),rank=old.filter(v=>v>=q.score).length;q.hush=true;tShow(q,{wheel:false,pod:true,seats:true},{p:V(0,1.9,9.6),t:V(-1.9,1.85,0),f:27,r:0,dof:0,z:0});SH.pod.position.set(0,0,-.3);SH.setMedal(m);SH.medal.visible=false;SH.lit=.45;let on=0;const t0=clock;
  q.tick=dt=>{const u=clock-t0;fcam.p.set(.4+Math.sin(clock*.3)*.25,1.9,mixN(10.6,9.4,ezo(u/3)));fcam.t.x=-Math.min(2.1,cam.aspect*1.02);SH.lit=mixN(SH.lit,on?1:.45,1-Math.exp(-4*dt));SH.cheer=on&&m<3;SH.warm.position.set(0,3.2,1.6);SH.warm.intensity=on?1.5:.5;if(on)SH.medal.position.y=2.45+Math.sin(clock*1.8)*.05+3*(1-ezo((clock-on)/.6));
    for(const [k,s] of [['cha',-1],['kuro',1]]){const j=on&&m<3?Math.abs(Math.sin(clock*6+(s>0?.9:0)))*.2:0;tBird(k,s*.58,.52+j,.05,{yaw:-s*.18,hy:on?0:-s*.35,hp:on?-.25:.05,hr:Math.sin(clock*1.3+s)*.2,gape:on&&Math.sin(clock*11+s)>.5?1:0,open:j>.12?.5:0,fluff:.2});tShade(s*.58,.52,.6,.05)}if(on){SH.glow.add(0,SH.medal.position.y,-.6,3.2,'#ffcf70',.5);if(m<3)SH.rain(dt,26)}};
  tb.replaceChildren(...q.log.map((r,i)=>{const l=document.createElement('li');l.append(Object.assign(document.createElement('span'),{textContent:i===TANT.rounds-1?'最終戦':`第${i+1}戦`}),TINFO[r.id][0],Object.assign(document.createElement('b'),{textContent:'0'}));return l}));e.className='';e.querySelector('strong').textContent='0';e.querySelector('i').textContent='';e.querySelector('p').textContent='';e.hidden=false;say('');tKeys([]);let sum=0;const big=e.querySelector('strong');await q.wait(.9);
  for(const [i,r] of q.log.entries()){const l=tb.children[i];l.className=r.ok?'on':'on ng';const b=l.querySelector('b'),a=clock,D=r.p?.42:.12;while(clock-a<D){const k=clamp((clock-a)/D);b.textContent=Math.round(r.p*k);big.textContent=(sum+Math.round(r.p*k)).toLocaleString();if(r.p)sfx('count');await q.until(()=>true)}sum+=r.p;b.textContent=r.p;big.textContent=sum.toLocaleString();sfx(r.ok?'seed':'click');await q.wait(.16)}
  sfx('drum');await q.wait(.85);on=clock;SH.medal.visible=true;tflash();e.querySelector('i').textContent=TANT.medal[m][1];e.className=`fin m${m}`;if(m<3){sfx('solve');sfx('cheer');SH.burst(100,-4.5,.3,1,3,8.5,1.8);SH.burst(100,4.5,.3,1,-3,8.5,1.8)}else sfx('clue');
  const top=[...old,q.score].sort((a,b)=>b-a).slice(0,TANT.keep);e.querySelector('p').textContent=!q.score?'':rank===0?old.length?`${q.L.name}コースの最高記録です（これまでは${old[0].toLocaleString()}点）`:`${q.L.name}コースの初めての記録です`:rank<TANT.keep?`${q.L.name}コースの自己${rank+1}位です（1位は${top[0].toLocaleString()}点）`:`${q.L.name}コースの自己5位は${top[TANT.keep-1].toLocaleString()}点です`;
  await q.wait(1.6);await Promise.race([q.press(),q.wait(9)]);q.tap=null;e.hidden=true}
