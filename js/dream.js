/* 横スクロールシューティング「夢の冒険」
   2匹がいっしょに見る夢。負けても目が覚めるだけで、猫の状態は悪くならない。
   約束はほかのミニゲームと同じで、終了時に {score, effect} を育成側へ返す。 */
const POWER=[['speed','はやさ',3],['three','三方向',2],['song','ひと鳴き',2],['pal','相棒',2],['leaf','猫草の盾',1]];
const DREAMS={
  // 浅い夢と深い夢。hp=敵の体力、fire=敵が撃つ頻度、ball=敵の弾の速さ、n=綿ぼこりの数、boss=掃除機の体力、pull=吸い込む強さ
  depth:[{name:'浅い夢',hp:1,fire:1,ball:2.5,n:5,boss:210,pull:2.5},{name:'深い夢',hp:1.45,fire:1.5,ball:3.15,n:6,boss:330,pull:3.5}],
  bird:{cha:{hp:3,speed:6,rate:6.4,dmg:1},kuro:{hp:4,speed:5,rate:4.6,dmg:1.55}},
  hitR:.17, inv:2, seedV:1.15, song:1.7, bossAt:74,
  // 出てくる順番 [秒, 種類, 高さ（-1〜1）]
  script:[[2,'dust',.5],[5.5,'dust',-.5],[9,'dust',0],[12.5,'peg',1],[14,'peg',-1],[17.5,'dust',.65],[18.6,'dust',-.65],[22,'crow',.3],[26,'dust',.2],[28,'peg',1],[30,'dust',-.4],[33.5,'snake',0],[39,'dust',.6],
    [42,'crow',-.4],[44.5,'dust',.1],[47.5,'peg',-1],[48.2,'peg',1],[51,'dust',-.6],[52,'dust',.6],[55.5,'snake',.3],[59,'peg',1],[61.5,'crow',.5],[63,'crow',-.5],[67,'dust',0],[68.2,'dust',.6]],
  foe:{dust:{hp:1,r:.3,pt:100},peg:{hp:4,r:.34,pt:300},crow:{hp:9,r:.42,pt:600},snake:{hp:15,r:.34,pt:1200}}
};
// お世話の状態から、夢の中の強さを決める
function dreamPower(who,s,pair){const q=DREAMS.bird[who];return{hp:q.hp+(s.food>=70?1:0),speed:q.speed*(.92+s.clean/100*.2),rate:q.rate*(.88+s.mood/100*.24),dmg:q.dmg,pal:.35+pair/100*.35,rescue:s.bond>=20}}
class DreamRule{
  constructor(o){Object.assign(this,{w:7,h:8,who:'cha',deep:0,rnd:Math.random},o);const p=this.p=o.power;this.D=DREAMS.depth[this.deep];this.bv=this.D.ball*clamp(this.w/9.5,.84,1);   // 縦長の画面は距離が短いので、弾を少し遅くする
    this.t=0;this.score=0;this.gauge=0;this.up={speed:0,three:0,song:0,pal:0,leaf:0};this.log=[];this.ev=[];this.over=false;this.end=0;
    this.me={x:-this.w*.3,y:0,hp:p.hp,max:p.hp,inv:1.5,vy:0};this.tx=this.me.x;this.ty=0;this.key={x:0,y:0};this.pal={x:this.me.x-.7,y:.6};
    this.shots=[];this.balls=[];this.foes=[];this.items=[];this.waves=[];this.cd=0;this.cp=0;this.cs=1;this.i=0;this.boss=null;this.rescue=p.rescue}
  drag(dx,dy){this.tx+=dx;this.ty+=dy;this.fit()}
  fit(){const x=this.w/2,y=this.h/2;this.tx=clamp(this.tx,-x+.4,x-.5);this.ty=clamp(this.ty,-y+.35,y-.35);this.me.x=clamp(this.me.x,-x+.4,x-.5);this.me.y=clamp(this.me.y,-y+.35,y-.35)}
  get speed(){return this.p.speed*(1+.2*this.up.speed)}
  // 集めた金のカリカリを使い、光っている力を得る
  can(){const q=POWER[this.gauge-1];return !!q&&(q[0]==='leaf'?this.up.leaf<3:this.up[q[0]]<q[2])}
  use(){if(this.over||this.end||!this.can())return false;const k=POWER[this.gauge-1][0];if(k==='leaf')this.up.leaf=3;else{this.up[k]++;this.log.push(k)}this.gauge=0;this.ev.push(['power',k]);return true}
  add(k,o){const f=DREAMS.foe[k];const q={k,x:this.w/2+.6,y:0,r:f.r,hp:f.hp*this.D.hp,t:0,hit:0,...o};this.foes.push(q);return q}
  ball(x,y,a,v=1,r=.13){this.balls.push({x,y,vx:Math.cos(a)*this.bv*v,vy:Math.sin(a)*this.bv*v,r})}
  aim(x,y){return Math.atan2(this.me.y-y,this.me.x-x)}
  spawn(k,l){const Y=this.h/2-.9;
    if(k==='dust'){const n=this.D.n,wv={left:n,dead:0};for(let i=0;i<n;i++)this.add('dust',{x:this.w/2+.6+i*.62,y0:l*Y,y:l*Y,wv,ph:i*-.42,am:Math.min(1.1,Y*(1-Math.abs(l))+.35),gun:this.deep&&i%3===1})}
    if(k==='peg')this.add('peg',{x:this.w*(.1+.32*this.rnd()),y:l*(this.h/2+.6),side:l,ty:l*(this.h/2-.75),cd:1.1});
    if(k==='crow')this.add('crow',{y:l*Y,st:0,n:this.deep?3:2,c:0,seed:true});
    if(k==='snake')this.add('snake',{y0:l*Y*.5,am:Y*.62,cd:2,seed:true,body:[]})}
  hurt(why){const m=this.me;if(m.inv>0||this.end)return;m.inv=DREAMS.inv;
    if(this.up.leaf>0){this.up.leaf--;this.ev.push(['shield']);m.inv=.7;return}
    m.hp--;const k=this.log.pop();if(k)this.up[k]--;this.ev.push(['hurt',why,k]);
    if(m.hp<=0){if(this.rescue){this.rescue=false;m.hp=1;this.up.leaf=2;m.inv=3;this.balls=[];this.ev.push(['rescue'])}else{this.end=2.2;this.win=false;this.ev.push(['wake'])}}}
  hitFoe(f,d,x,y){f.hp-=d;f.hit=.09;if(f.hp>0||f.dead)return;f.dead=true;this.score+=DREAMS.foe[f.k].pt;this.ev.push(['pop',f.k,f.x,f.y]);
    if(f.wv&&++f.wv.dead===this.D.n){this.score+=300;this.seed(f.x,f.y)}if(f.seed||(f.k==='peg'&&this.rnd()<.6))this.seed(f.x,f.y)}
  seed(x,y){this.items.push({x:Math.min(x,this.w/2-.3),y:clamp(y,-this.h/2+.5,this.h/2-.5),t:0})}
  step(dt){if(this.over)return;this.t+=dt;const m=this.me,W=this.w/2,H=this.h/2,D=this.D,B=this.boss,ox=m.x,oy=m.y;
    if(this.end>0){this.end-=dt;if(this.end<=0){this.over=true;this.ev.push(['end'])}}
    m.inv-=dt;
    // --- 自分と相棒
    const sp=this.speed*dt,kx=this.key.x,ky=this.key.y;
    if(kx||ky){const l=Math.hypot(kx,ky);const q=Math.max(1,l);m.x+=kx/q*sp;m.y+=ky/q*sp;this.tx=m.x;this.ty=m.y}
    else{const dx=this.tx-m.x,dy=this.ty-m.y,l=Math.hypot(dx,dy);if(l>1e-4){const s=Math.min(l,sp*1.35)/l;m.x+=dx*s;m.y+=dy*s}}
    if(B?.st==='suck'&&B.c>.8){const dx=B.nx-m.x,dy=B.ny-m.y,l=Math.hypot(dx,dy)||1,f=D.pull*dt*clamp(1.35-l/(this.w*1.1),.45,1);m.x+=dx/l*f;m.y+=dy/l*f;this.tx+=dx/l*f;this.ty+=dy/l*f}
    this.fit();m.vy=(m.y-oy)/dt;const P=this.pal,k=1-Math.exp(-4.5*dt),py=m.y>H*.35?-1:m.y<-H*.35?1:this.ps||1;this.ps=py;P.x+=(m.x-.75-P.x)*k;P.y+=(m.y+py*.8-P.y)*k;
    // --- 撃つ
    if(!this.end||this.win===undefined){
      if((this.cd-=dt)<=0){this.cd=1/this.p.rate;this.ev.push(['shot']);const a=this.up.three?(this.up.three>1?[0,.2,-.2,.42,-.42]:[0,.24,-.24]):[0];for(const q of a)this.shots.push({x:m.x+.4,y:m.y+.05,vx:Math.cos(q)*10.5,vy:Math.sin(q)*10.5,d:this.p.dmg*(q?.6:1),r:.1})}
      if((this.cp-=dt)<=0){this.cp=1/(this.p.rate*(.45+.22*this.up.pal));this.shots.push({x:P.x+.35,y:P.y,vx:10,vy:0,d:this.p.pal*(1+.35*this.up.pal),r:.09,pal:true})}
      if(this.up.song&&(this.cs-=dt)<=0){this.cs=DREAMS.song/(this.up.song>1?1.5:1);this.shots.push({x:m.x+.5,y:m.y,vx:6.5,vy:0,d:3.2*this.p.dmg,r:.55,song:true,seen:new Set()});this.ev.push(['song'])}}
    // --- 敵の登場
    if(!B&&!this.end){while(this.i<DREAMS.script.length&&DREAMS.script[this.i][0]<=this.t){const [,q,l]=DREAMS.script[this.i++];this.spawn(q,l)}
      if(this.t>DREAMS.bossAt||(this.i===DREAMS.script.length&&!this.foes.length&&this.t>70)){this.boss={x:W+2.4,y:0,nx:W+.8,ny:0,hp:D.boss,max:D.boss,st:'in',c:0,n:0,hit:0,add:4};this.ev.push(['boss'])}}
    // --- 敵の動き
    for(const f of this.foes){f.t+=dt;f.hit-=dt;
      if(f.k==='dust'){f.x-=2.15*dt;f.y=clamp(f.y0+Math.sin(f.t*2.1+f.ph)*f.am,-H+.3,H-.3);if(f.gun&&!f.shot&&f.x<W*.6){f.shot=true;this.ball(f.x,f.y,this.aim(f.x,f.y))}if(f.x<-W-.6)f.gone=true}
      if(f.k==='peg'){if(f.t<5.2)f.y+=(f.ty-f.y)*(1-Math.exp(-3.5*dt));else{f.x-=3*dt;f.y+=f.side*dt*.6}f.open=clamp(1-Math.abs(f.cd-.16)/.22);
        if(f.t<5.2&&(f.cd-=dt)<=0){f.cd=1.5/D.fire;const a=this.aim(f.x,f.y);this.ball(f.x,f.y,a);if(this.deep)for(const s of [-.28,.28])this.ball(f.x,f.y,a+s,.92);this.ev.push(['clack'])}if(f.x<-W-.8)f.gone=true}
      if(f.k==='crow'){f.c+=dt;
        if(f.st===0){f.x+=(W*.62-f.x)*(1-Math.exp(-2.4*dt));f.y+=clamp(m.y-f.y,-1.5*dt,1.5*dt);if(f.c>1.9){f.st=1;f.c=0;this.ev.push(['caw'])}}
        else if(f.st===1){f.x+=.5*dt;if(f.c>.55){f.st=2;f.c=0;const a=this.aim(f.x,f.y);f.vx=Math.cos(a)*7;f.vy=Math.sin(a)*7;if(this.deep)for(const s of [-.5,0,.5])this.ball(f.x,f.y,a+s,.8)}}
        else{f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.x<-W-.9||Math.abs(f.y)>H+1){if(--f.n<=0)f.gone=true;else{f.x=W+.9;f.y=clamp(m.y,-H+.8,H-.8);f.st=0;f.c=0}}}}
      if(f.k==='snake'){const at=t=>({x:W+.5-1.45*t+.25*Math.sin(t*2.6),y:clamp(f.y0+Math.sin(t*1.25)*f.am,-H+.4,H-.4)});Object.assign(f,at(f.t));f.body=[];for(let i=1;i<=9;i++)f.body.push(at(f.t-i*.24));
        if((f.cd-=dt)<=0&&f.x<W){f.cd=1.7/D.fire;const a=this.aim(f.x,f.y);for(const s of this.deep?[-.2,0,.2]:[0])this.ball(f.x-.2,f.y,a+s,1.1)}if(f.body[8].x<-W-.5)f.gone=true}
      if(!f.dead){if(Math.hypot(f.x-m.x,f.y-m.y)<f.r*.8+DREAMS.hitR){this.hurt(f.k);if(f.k==='dust')this.hitFoe(f,9)}
        if(f.body)for(const q of f.body)if(Math.hypot(q.x-m.x,q.y-m.y)<.2+DREAMS.hitR)this.hurt('snake')}}
    if(B)this.fight(B,dt);
    // --- 弾の当たり
    for(const s of this.shots){s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.x>W+.5||Math.abs(s.y)>H+.4){s.gone=true;continue}
      for(const f of this.foes){if(f.dead||s.seen?.has(f))continue;if(Math.hypot(f.x-s.x,f.y-s.y)<f.r+s.r+.05){this.hitFoe(f,s.d);if(s.song)s.seen.add(f);else{s.gone=true;this.ev.push(['tick',s.x,s.y]);break}}
        if(f.body&&!s.song&&f.body.some(q=>Math.hypot(q.x-s.x,q.y-s.y)<.24)){s.gone=true;break}}
      if(B&&!s.gone&&!s.seen?.has(B)&&B.st!=='in'&&B.hp>0){const n=Math.hypot(B.nx-s.x,(B.ny-s.y)*.8)<.42+s.r,b=Math.hypot(B.x-s.x,(B.y-s.y)*.95)<1+s.r*.5;
        if(n||b){const open=n&&B.st==='suck';B.hp-=s.d*(n?open?2:.5:1);B.hit=.08;this.ev.push(['tick',s.x,s.y,open]);if(s.song)s.seen.add(B);else s.gone=true;if(B.hp<=0){B.hp=0;this.win=true;this.end=3.4;this.balls=[];this.score+=5000+m.hp*1000;for(const f of this.foes)if(!f.dead){f.dead=true;this.ev.push(['pop',f.k,f.x,f.y])}this.ev.push(['win'])}}}}
    for(const q of this.balls){q.x+=q.vx*dt;q.y+=q.vy*dt;if(Math.abs(q.x)>W+.5||Math.abs(q.y)>H+.5)q.gone=true;else if(Math.hypot(q.x-m.x,q.y-m.y)<q.r+DREAMS.hitR&&m.inv<=0){q.gone=true;this.hurt('ball')}}
    for(const q of this.items){q.t+=dt;q.x-=DREAMS.seedV*dt;const dx=m.x-q.x,dy=m.y-q.y,l=Math.hypot(dx,dy);if(l<1.3){q.x+=dx/l*5*dt;q.y+=dy/l*5*dt}if(l<.45){q.gone=true;this.gauge=this.gauge%POWER.length+1;this.score+=50;this.ev.push(['seed'])}if(q.x<-W-.5)q.gone=true}
    this.shots=this.shots.filter(q=>!q.gone);this.balls=this.balls.filter(q=>!q.gone);this.items=this.items.filter(q=>!q.gone);this.foes=this.foes.filter(q=>!q.gone&&!q.dead)}
  // 掃除機: 綿ぼこりを扇形に吹く → 吸い込む（口が弱点になる） → 続けて撃つ、を繰り返す
  fight(B,dt){const m=this.me,W=this.w/2,H=this.h/2,D=this.D,half=B.hp<B.max/2;B.c+=dt;B.hit-=dt;if(B.hp<=0){B.y-=dt*1.1;B.ny-=dt*1.6;return}
    B.x+=(W-.75-B.x)*(1-Math.exp(-1.6*dt));B.y=Math.sin(this.t*.6)*H*.22;const go=(v)=>{B.ny+=clamp(m.y-B.ny,-v*dt,v*dt)};B.nx=B.x-1.55+(B.st==='suck'?-.15:0);
    const next=s=>{B.st=s;B.c=0;B.n=0;this.ev.push(['turn',s])};
    if(B.st==='in'){if(B.c>2)next('fan')}
    else if(B.st==='fan'){go(1.2);if(B.c>.7+B.n*(.95/Math.sqrt(D.fire))){const n=(half?7:5)+2*this.deep,o=B.n%2?.13:0;for(let i=0;i<n;i++)this.ball(B.nx-.3,B.ny,Math.PI+(i-(n-1)/2)*.27+o,.95,.15);if(++B.n>=(half?4:3))next('suck')}}
    else if(B.st==='suck'){go(.7);if(B.c>4.2)next('rapid')}
    else{go(2);if(B.c>.7+B.n*(.24/Math.sqrt(D.fire))){this.ball(B.nx-.3,B.ny,this.aim(B.nx,B.ny)+(this.rnd()-.5)*.16,1.45,.12);if(++B.n>=(half?11:8))next('fan')}}
    if(half&&(B.add-=dt)<=0){B.add=this.deep?5:7;this.spawn('dust',this.rnd()<.5?.6:-.6)}
    if(Math.hypot(B.nx-m.x,B.ny-m.y)<.4+DREAMS.hitR||Math.hypot(B.x-m.x,B.y-m.y)<.95)this.hurt('boss')}
}

/* ---- 夢の舞台 ---- */
PLUMAGE.crow={cap:'#23222b',cheek:'#2b2a35',breast:'#2a2934',belly:'#302f3b',back:'#1e1d26',vent:'#302f3b',flight:'#262530',tail:'#1b1a22',beak:'#3b3a44',ring:'#4b4a58',leg:'#2a2a32'};
let dream=null,DS=null;
// 点々と置く物を1回でまとめて描く入れ物
class Swarm{constructor(geo,mat,n,to){this.m=new THREE.InstancedMesh(geo,mat,n);this.m.frustumCulled=false;this.n=n;this.i=0;to.add(this.m)}
  begin(){this.i=0}
  put(x,y,z=0,s=1,rz=0,sx=1,ry=0){if(this.i>=this.n)return;O.position.set(x,y,z);O.rotation.set(0,ry,rz);O.scale.set(s*sx,s,s);O.updateMatrix();this.m.setMatrixAt(this.i++,O.matrix)}
  end(){this.m.count=this.i;this.m.instanceMatrix.needsUpdate=true}}
// 夢の物は、初めて夢に入るときに一度だけ作る
function buildDream(){
  const g=new THREE.Group();g.visible=false;scene.add(g);const basic=(o)=>new THREE.MeshBasicMaterial({toneMapped:false,...o}),std=(c,o={})=>new THREE.MeshPhysicalMaterial({color:lin(c),roughness:.4,...o});
  const mesh=(geo,m,to=g,x=0,y=0,z=0)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);to.add(q);return q};
  // 明け方の空、星、流れる雲
  const sky=mesh(new THREE.PlaneGeometry(1,1),basic({map:canvasTex(8,512,(c,w,h)=>{const q=c.createLinearGradient(0,0,0,h);for(const [t,k] of [[0,'#2f3b73'],[.28,'#5d5f9f'],[.52,'#a583b3'],[.74,'#e6a7a5'],[1,'#fbd9b0']])q.addColorStop(t,k);c.fillStyle=q;c.fillRect(0,0,w,h)}),depthWrite:false}),g,0,0,-13);sky.renderOrder=-9;
  const star=new Swarm(new THREE.CircleGeometry(.035,8),basic({color:0xfff4d8,transparent:true,opacity:.8}),70,g),stars=Array.from({length:70},()=>[Math.random()*2-1,Math.random(),.4+Math.random()]);
  const puff=[0,1,2].map(()=>canvasTex(256,128,(c,w,h)=>{for(let i=0;i<34;i++){const a=Math.random()*Math.PI,r=16+Math.random()*24,x=w/2+Math.cos(a)*(w/2-44)*Math.random(),y=h*.68-Math.sin(a)*34*Math.random(),q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,246,240,.5)');q.addColorStop(1,'rgba(255,236,232,0)');c.fillStyle=q;c.fillRect(0,0,w,h)}}));
  const clouds=Array.from({length:15},(_,i)=>{const z=-11+i*.62,s=3.4+Math.random()*2.6,m=mesh(new THREE.PlaneGeometry(s*2,s),basic({map:puff[i%3],transparent:true,depthWrite:false,opacity:.4+.35*(i/15)}),g,0,0,z);m.userData={u:Math.random()*2-1,v:(i*.37%1)*2-1,s:.35+i*.07};m.renderOrder=-8+i*.1;return m});
  // 綿ぼこり
  const fluff=canvasTex(160,160,(c,w,h)=>{const q=c.createRadialGradient(68,60,6,80,80,66);q.addColorStop(0,'#c9c3d2');q.addColorStop(.7,'#857d97');q.addColorStop(1,'#5e5672');c.fillStyle=q;c.beginPath();c.arc(80,80,54,0,7);c.fill();
    for(let i=0;i<620;i++){const a=Math.random()*6.283,r=30+Math.random()*32,l=8+Math.random()*13,b=a+(Math.random()-.5)*1.5,v=95+Math.random()*115|0;c.strokeStyle=`rgba(${v},${v-8},${v+16},.55)`;c.lineWidth=1.3;c.beginPath();c.moveTo(80+Math.cos(a)*r,80+Math.sin(a)*r);c.quadraticCurveTo(80+Math.cos(a)*(r+l*.6),80+Math.sin(a)*(r+l*.6),80+Math.cos(a)*r+Math.cos(b)*l,80+Math.sin(a)*r+Math.sin(b)*l);c.stroke()}
    for(const x of [54,88]){c.fillStyle='#fff';c.beginPath();c.ellipse(x,76,11,13,0,0,7);c.fill();c.fillStyle='#2a2034';c.beginPath();c.arc(x-3,79,6,0,7);c.fill()}
    c.strokeStyle='#2a2034';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(42,58);c.lineTo(62,65);c.moveTo(100,58);c.lineTo(81,65);c.stroke()});
  const dust=new Swarm(new THREE.PlaneGeometry(1,1),basic({map:fluff,transparent:true,alphaTest:.12,side:THREE.DoubleSide}),40,g);
  // カリカリの弾、敵の弾（赤いふちと白い芯で、どの背景でも見分けられるようにする）、金のカリカリ
  const seedG=new THREE.SphereGeometry(.09,12,8),shot=new Swarm(seedG,basic({color:new THREE.Color('#ffe98f')}),160,g),shot2=new Swarm(seedG,basic({color:new THREE.Color('#d8f0ff')}),60,g);
  const ballR=new Swarm(new THREE.CircleGeometry(1,20),basic({color:new THREE.Color('#d3143f')}),150,g),ballW=new Swarm(new THREE.CircleGeometry(.58,16),basic({color:new THREE.Color('#fff3f0')}),150,g);
  const gold=new Swarm(new THREE.SphereGeometry(.17,20,14),std('#f2b21c',{metalness:.55,roughness:.22,clearcoat:1,emissive:lin('#a86200'),emissiveIntensity:.5}),12,g),ring=new Swarm(new THREE.RingGeometry(.27,.32,32),basic({color:new THREE.Color('#fff2b8'),transparent:true,opacity:.9}),12,g);
  // ひと鳴きの波、綿毛と匹の粒、吸い込まれる風
  const wave=new Swarm(new THREE.RingGeometry(.5,.6,24,1,-1.05,2.1),basic({color:new THREE.Color('#fffbe0'),transparent:true,opacity:.85,side:THREE.DoubleSide}),24,g);
  const bit=new Swarm(new THREE.CircleGeometry(.09,7),basic({color:0xffffff,transparent:true,opacity:.85}),140,g),bits=[];bit.m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(420),3);
  const air=new Swarm(new THREE.PlaneGeometry(1,.035),basic({color:0xffffff,transparent:true,opacity:.55}),40,g),airs=Array.from({length:40},()=>({a:Math.random()*2-1,d:Math.random()}));
  // カラス
  const crows=[0,1,2].map(()=>{const b=new Bird('crow',g);b.root.scale.setScalar(.92);b.root.visible=false;for(const s of b.shells)s.count=5;b.head.children[0].scale.set(1,1,1.7);return b});
  // 洗濯ばさみ
  const pegs=['#4f9bd0','#e6799a','#59ae83','#e2a03f'].map(c=>{const p=new THREE.Group();g.add(p);p.visible=false;const m=std(c,{clearcoat:.6}),jaw=[1,-1].map(s=>{const h=new THREE.Group();p.add(h);const sh=new THREE.Shape();sh.moveTo(-.55,s*.02);sh.lineTo(-.1,s*.1);sh.lineTo(.5,s*.26);sh.lineTo(.52,s*.34);sh.lineTo(-.05,s*.24);sh.lineTo(-.5,s*.19);sh.closePath();const e=new THREE.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2});e.translate(0,0,-.1);mesh(e,m,h);return h});
    const t=mesh(new THREE.TorusGeometry(.13,.028,8,24),std('#e4e6ea',{metalness:.9,roughness:.25}),p,-.02,0,.14);for(const s of [1,-1]){const e=mesh(new THREE.SphereGeometry(.055,12,10),basic({color:0xffffff}),p,-.27,s*.12,.16);mesh(new THREE.SphereGeometry(.03,10,8),basic({color:0x201828}),e,-.02,0,.04)}return{p,jaw}});
  // へび
  const sn=new THREE.Group();sn.visible=false;g.add(sn);const sb=new Swarm(new THREE.SphereGeometry(.24,18,14),std('#ffffff',{roughness:.35,clearcoat:.4}),40,sn),gr=[lin('#5e9a4c'),lin('#d9c25a')];for(let i=0;i<40;i++)sb.m.setColorAt(i,gr[Math.floor(i/3)%2]);
  const sh=new THREE.Group();sn.add(sh);{const h=mesh(new THREE.SphereGeometry(.34,24,18),std('#5e9a4c',{roughness:.35,clearcoat:.4}),sh);h.scale.set(1.2,.86,.95);for(const s of [1,-1]){const e=mesh(new THREE.SphereGeometry(.1,14,12),basic({color:new THREE.Color('#ffe9a0')}),sh,-.16,.17,s*.05+.24);mesh(new THREE.SphereGeometry(.05,10,8),basic({color:0x1c1420}),e,-.045,0,.06).scale.x=.6;e.position.x+=s*.13}
    const t=mesh(new THREE.BoxGeometry(.3,.03,.03),basic({color:new THREE.Color('#d3143f')}),sh,-.5,-.06,.05);sh.userData.t=t}
  // 掃除機
  const vac=new THREE.Group();vac.visible=false;g.add(vac);const red=std('#b3182f',{roughness:.22,clearcoat:1}),dark=std('#2c2a33',{roughness:.45}),steel=std('#cfd3da',{metalness:.85,roughness:.25}),body=new THREE.Group();vac.add(body);
  mesh(sculpt((x,y,z)=>smin(ell(x,y,z,[0,0,0],[1.02,.78,.62]),ell(x,y,z,[.35,.3,0],[.62,.6,.55]),.25),[-1.15,-.95,-.75],[1.15,1.05,.75],.06),red,body);
  mesh(new THREE.TorusGeometry(.79,.05,10,48),steel,body,0,-.08,0).scale.set(1.28,.42,1);for(const x of [-.55,.6]){const w=mesh(new THREE.CylinderGeometry(.3,.3,.22,28),dark,body,x,-.72,.42);w.rotation.x=Math.PI/2;mesh(new THREE.CylinderGeometry(.12,.12,.25,20),steel,w)}
  const eyes=[-.42,.1].map((x,i)=>{const e=new THREE.Group();e.position.set(x,.2,.62-i*.02);body.add(e);mesh(new THREE.CircleGeometry(.17,28),basic({color:new THREE.Color('#fff2c4')}),e);const p=mesh(new THREE.CircleGeometry(.075,20),basic({color:0x2a1018}),e,-.05,-.02,.01),l=mesh(new THREE.PlaneGeometry(.4,.13),basic({color:new THREE.Color('#7d1020')}),e,0,.13,.02);l.rotation.z=i?.42:-.42;return p});
  const noz=new THREE.Group();vac.add(noz);{const h=mesh(new THREE.CylinderGeometry(.17,.42,.6,28,1,true),std('#3a3742',{roughness:.4,side:THREE.DoubleSide}),noz,.12,0,0);h.rotation.z=Math.PI/2;h.scale.z=.8;}
  const mouth=mesh(new THREE.CircleGeometry(.36,28),basic({color:0x150c18}),noz,-.17,0,0);mouth.rotation.y=-Math.PI/2+.5;const glow=mesh(new THREE.RingGeometry(.4,.5,36),basic({color:new THREE.Color('#ffd23e'),transparent:true}),noz,-.2,0,.3);
  const hoseG=new THREE.BufferGeometry(),hose=mesh(hoseG,std('#55515f',{roughness:.5}),vac);hose.frustumCulled=false;
  // 猫草の盾
  const leafM=std('#6fb23f',{roughness:.5,side:THREE.DoubleSide}),leaf=new THREE.Group();g.add(leaf);for(let i=0;i<3;i++){const h=new THREE.Group();leaf.add(h);const l=mesh(new THREE.CircleGeometry(.24,20),leafM,h,.72,0,0);l.scale.set(.62,1,1);mesh(new THREE.PlaneGeometry(.025,.42),basic({color:new THREE.Color('#d9efb5')}),l,0,0,.01)}
  g.traverse(o=>{const m=o.material;if(m&&'envMapIntensity'in m&&!mats.has(m)){m.userData.e=m.envMapIntensity;mats.add(m)}});envNow=-1;
  return{g,sky,star,stars,clouds,dust,shot,shot2,ballR,ballW,gold,ring,wave,bit,bits,air,airs,crows,pegs,sn,sb,sh,vac,body,noz,hose,eyes,glow,mouth,leaf,red}}

function dreamStage(on){
  if(on&&!DS)DS=buildDream();for(const o of [...C.cage,...C.roomSet])o.visible=on?false:!C.props.includes(o);if(DS)DS.g.visible=on;
  const s=sun.shadow.camera,k=on?6:3;Object.assign(s,{left:-k,right:k,top:on?6:3.4,bottom:on?-6:-3.2});s.updateProjectionMatrix();
  for(const k in B)B[k].root.scale.setScalar(on?.92:1);document.body.classList.toggle('dreaming',on);
  if(!on){view.fixed=null;for(const k in B){B[k].root.visible=true;B[k].air=0}}size()}
// 画面の縦横比に合わせた空の広さ。縦長の画面では縦に、横長の画面では横に広くとる
function dreamSize(){const m=$('main'),a=m.clientWidth/m.clientHeight;return a<1?{w:7,h:clamp(7/a-2.6,5.6,8)}:{w:clamp(6.6*a,8.5,11),h:5.6}}
function dreamCam(u){const m=$('main'),a=m.clientWidth/m.clientHeight,h=u.h+2;view.fixed={c:V(0,-.05,0),w:u.w,h,up:0,flat:true};camera(-1)}
function puffs(x,y,n,col,v=2.6){const q=DS.bits,c=new THREE.Color(col);if(calm.matches)n=Math.ceil(n/3);for(let i=0;i<n&&q.length<140;i++){const a=Math.random()*6.283,s=v*(.3+Math.random()*.7);q.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:.4+Math.random()*.5,s:.6+Math.random()*1.1,c})}}
function dreamTick(dt){
  const q=dream,u=q.rule,D=DS,m=u.me,who=u.who,hw=u.w/2;if(!q.stop)u.step(dt);
  for(const [e,a,b,c] of u.ev.splice(0)){
    sfx({pop:a==='dust'?'dust':'pop',tick:c?'weak':u.boss?'hit':'',hurt:'hurt',shield:'shield',power:'power',seed:'seed',rescue:'rescue',boss:'alarm',turn:a==='suck'?'suck':'',win:'win',wake:'over',song:'wave',caw:'caw',clack:'clack',shot:'shot'}[e],who);
    if(e==='pop'){puffs(b,c,a==='dust'?7:16,a==='dust'?'#b9b1c8':a==='crow'?'#3a3846':'#ffe2a0');if(a!=='dust')q.shake=.18}
    if(e==='tick')puffs(a,b,1,c?'#ffd23e':'#fff6d8',1.6);
    if(e==='hurt'){puffs(m.x,m.y,12,who==='cha'?'#e0a05c':'#5a4c3c');q.shake=.35;q.tell(b?`あたってしまい、「${POWER.find(p=>p[0]===b)[1]}」が弱まりました`:'あたってしまいました')}
    if(e==='shield'){puffs(m.x,m.y,10,'#8cc85a');q.tell('猫草の盾が守ってくれました')}
    if(e==='power')q.tell(`「${POWER.find(p=>p[0]===a)[1]}」の力を得ました`);
    if(e==='seed'){puffs(m.x,m.y,5,'#ffd45a');if(!q.told&&u.can()){q.told=true;q.tell('金のカリカリを集めると光る場所が進みます。欲しい力で「つかう」を押します')}}
    if(e==='rescue'){puffs(m.x,m.y,24,'#ffe9b0');q.tell('あなたの声が聞こえて、もう一度飛び立ちました')}
    if(e==='boss')q.tell('大きな音が近づいてきます。掃除機です');
    if(e==='turn'&&a==='suck')q.tell('吸い込みが来ます。離れながら、光る口をねらいましょう');
    if(e==='win'){for(let i=0;i<5;i++)puffs(u.boss.x-1+Math.random()*1.4,u.boss.y+Math.random()-.5,14,i%2?'#ffe2a0':'#ffffff',4);q.shake=.5;q.tell('掃除機が止まりました')}
    if(e==='wake')q.tell('目が覚めそうです');
    if(e==='end'){q.stop=true;q.done()}}
  // 2匹
  const fly=(k,x,y,vy,s)=>{const b=B[k];b.flap+=dt*(26+Math.max(0,vy)*3);b.air=1;b.pos.set(x-.24,y-.5,0);A[k].set({yaw:Math.PI/2,tilt:1.12-clamp(vy*.05,-.25,.3),hp:-.92,hy:0,hr:0,open:1,roll:0,shut:0,fluff:0,crouch:0,tail:.2,gape:s})};
  const fall=u.end>0&&!u.win;q.fall=fall?q.fall+dt:0;q.song=Math.max(0,(q.song||0)-dt);if(u.up.song&&u.cs>DREAMS.song/2-.25&&!u.end)q.song=.12;
  fly(who,m.x,m.y-q.fall*q.fall*.8,m.vy,q.song?1:0);if(fall)A[who].set({shut:1,hp:0});B[who].root.visible=!(m.inv>0&&u.t>1.5&&Math.sin(clock*34)>.35)||fall;
  const o=who==='cha'?'kuro':'cha';fly(o,u.pal.x,u.pal.y-(fall?0:0),(u.pal.y-(q.py??u.pal.y))/dt,0);q.py=u.pal.y;
  D.leaf.visible=u.up.leaf>0;D.leaf.position.set(m.x,m.y,.2);D.leaf.children.forEach((h,i)=>{h.visible=i<u.up.leaf;h.rotation.z=clock*2.6+i*2.094});
  // 空
  D.sky.scale.set(60,44*cam.position.z/24+6,1);D.sky.position.y=.6;const sp=D.g.userData;D.star.begin();for(const [x,y,s] of D.stars)D.star.put(x*16,y*13+1.5,-12.5,s*(.8+.3*Math.sin(clock*2+x*40)));D.star.end();
  for(const c of D.clouds){const d=c.userData,W=hw*2.1+4;d.u-=d.s*dt/W*1.5;if(d.u<-1){d.u=1;d.v=Math.random()*2-1}c.position.x=d.u*W;c.position.y=(d.v<0?-1:.8)*(.35+Math.abs(d.v)*.75)*u.h*.75}
  // 弾、カリカリ、波
  for(const k of ['shot','shot2','ballR','ballW','gold','ring','wave','dust','bit','air'])D[k].begin();
  for(const s of u.shots)if(s.song)for(let i=0;i<3;i++)D.wave.put(s.x-.35-i*.2,s.y,.1,.95-i*.2);else D[s.pal?'shot2':'shot'].put(s.x,s.y,.05,s.d>1.2?1.15:.9,Math.atan2(s.vy,s.vx),1.9);
  for(const b of u.balls){D.ballR.put(b.x,b.y,.3,b.r*1.25);D.ballW.put(b.x,b.y,.31,b.r*1.25)}
  for(const s of u.items){D.gold.put(s.x,s.y,.1,1,.5+Math.sin(clock*4)*.3,1.5);D.ring.put(s.x,s.y,.1,1+.12*Math.sin(clock*7))}
  // 敵
  let ic=0,ip=0,snake=null;for(const f of u.foes){const h=f.hit>0?1.14:1;
    if(f.k==='dust')D.dust.put(f.x,f.y,0,.78*h,Math.sin(f.t*3+f.ph)*.25);
    if(f.k==='crow'&&ic<3){const b=D.crows[ic++];b.root.visible=true;b.flap+=dt*(f.st===2?6:17);b.air=1;b.pos.set(f.x+.36,f.y-.25,0);Object.assign(b.want,{yaw:-Math.PI/2,tilt:f.st===1?.5:f.st===2?1.3:1.05,hp:-.8,open:f.st===2?.65:1,gape:f.st===1?1:0});b.root.scale.setScalar(.92*h);b.update(dt)}
    if(f.k==='peg'){const p=D.pegs[ip++%4];p.p.visible=true;p.p.position.set(f.x,f.y,0);p.p.rotation.set(0,.25,f.t<5.2?Math.atan2(m.y-f.y,m.x-f.x)+Math.PI:f.t*4);p.p.scale.setScalar(1.05*h);p.jaw.forEach((j,i)=>j.rotation.z=(i?1:-1)*.2*f.open)}
    if(f.k==='snake')snake=f}
  for(;ic<3;ic++)D.crows[ic].root.visible=false;for(;ip<4;ip++)D.pegs[ip].p.visible=false;
  D.sn.visible=!!snake;if(snake){D.sb.begin();const pts=[snake,...snake.body];for(let i=0;i<9;i++)for(let j=0;j<4;j++){const t=j/4,n=i*4+j,k=1.05-Math.max(0,n-22)*.05;D.sb.put(mixN(pts[i].x,pts[i+1].x,t),mixN(pts[i].y,pts[i+1].y,t),-.05,k)}D.sb.end();D.sh.position.set(snake.x,snake.y,.1);D.sh.rotation.z=clamp((snake.y-snake.body[0].y)*-1.2,-.6,.6);D.sh.scale.setScalar(snake.hit>0?1.12:1);D.sh.userData.t.visible=Math.sin(clock*6)>.2}
  const V0=u.boss;D.vac.visible=!!V0;if(V0){const live=V0.hp>0,suck=V0.st==='suck'&&live;D.body.position.set(V0.x+(live?Math.sin(clock*47)*.012:0),V0.y,-.1);D.body.rotation.set(0,-.35,live?0:clamp(u.end-3.4,-1,0)*.35);D.red.emissive.setRGB(V0.hit>0?.35:0,V0.hit>0?.12:0,V0.hit>0?.05:0);
    D.noz.position.set(V0.nx+(suck?Math.sin(clock*60)*.02:0),V0.ny,.25);D.glow.visible=live&&(suck||(V0.st==='fan'&&V0.c<.7));D.glow.scale.setScalar(1+.12*Math.sin(clock*16));D.glow.material.opacity=suck?1:.6;for(const e of D.eyes){const a=Math.atan2(m.y-V0.y,m.x-V0.x);e.position.x=Math.cos(a)*.07;e.position.y=Math.sin(a)*.07}
    const cv=new THREE.CatmullRomCurve3([V(V0.nx+.35,V0.ny,.25),V(V0.nx+.7,V0.ny,.3),V(mixN(V0.nx,V0.x,.75),mixN(V0.ny,V0.y,.5)+.75,.35),V(V0.x-.35,V0.y+.62,.15)]);D.hose.geometry.dispose();D.hose.geometry=new THREE.TubeGeometry(cv,26,.12,9);
    if(suck&&V0.c>.4)for(const s of D.airs){s.d-=dt*1.5;if(s.d<0){s.d=1;s.a=Math.random()*2-1}const a=Math.PI+s.a*.75,r=.5+s.d*4.6;D.air.put(V0.nx+Math.cos(a)*r,V0.ny+Math.sin(a)*r,.2,1-s.d*.4,a,.5)}
    if(!live&&Math.random()<dt*14)puffs(V0.x+Math.random()*1.6-.8,V0.y+Math.random(),2,'#d9d3e4',1.5)}
  for(let i=D.bits.length-1;i>=0;i--){const b=D.bits[i];b.l-=dt;if(b.l<=0){D.bits.splice(i,1);continue}b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=1-2*dt;b.vy*=1-2*dt}
  D.bits.forEach((b,i)=>{D.bit.m.setColorAt(i,b.c);D.bit.put(b.x,b.y,.25,b.s*Math.min(1,b.l*2.5))});D.bit.m.instanceColor.needsUpdate=true;
  for(const k of ['shot','shot2','ballR','ballW','gold','ring','wave','dust','bit','air'])D[k].end();
  q.shake=Math.max(0,(q.shake||0)-dt);const j=calm.matches?0:q.shake*.22;D.g.position.set(Math.sin(clock*71)*j,Math.cos(clock*63)*j,0);
  dreamHud(u)}
// 値が変わったときだけ書き換える
function put(sel,v,attr){const e=$(sel);if(attr){if(e.style[attr]!==v)e.style[attr]=v}else if(e.textContent!==v)e.textContent=v}
function dreamHud(u){put('#hHp','●'.repeat(Math.max(0,u.me.hp))+'○'.repeat(Math.max(0,u.me.max-u.me.hp)));put('#hPt',String(u.score));const b=u.boss;$('#hBoss').hidden=!b;if(b)put('#hBossW',Math.round(b.hp/b.max*100)+'%','width');
  const key=[u.gauge,...POWER.map(p=>u.up[p[0]])].join();if(key!==dream.key){dream.key=key;document.querySelectorAll('#gauge li').forEach((e,i)=>{const [k,,m]=POWER[i];e.classList.toggle('now',u.gauge===i+1);e.classList.toggle('max',k==='leaf'?u.up.leaf===3:u.up[k]>=m);e.querySelector('i').textContent=k==='leaf'?'●'.repeat(u.up.leaf)+'○'.repeat(3-u.up.leaf):'●'.repeat(u.up[k])+'○'.repeat(m-u.up[k])});
    const c=u.can();$('#gUse').disabled=!c;put('#gUse',c?`「${POWER[u.gauge-1][1]}」を つかう`:u.gauge?'これ以上は強くなりません':'金のカリカリを 集めましょう')}}
// 1回遊ぶ。途中でやめた場合は null を返す
function playDream(who,deep){return new Promise(ok=>{const s=S.birds[who],size=dreamSize();
  dream={rule:new DreamRule({...size,who,deep,power:dreamPower(who,s,S.pair)}),shake:0,fall:0,key:'',tell:say,stop:false,
    done(){const u=dream.rule,best=u.boss?1-u.boss.hp/u.boss.max:0;ok({score:u.score,win:!!u.win,boss:!!u.boss,left:best,effect:{mood:30,pair:u.win?3:u.boss?2:1}})},quit(){dream.stop=true;ok(null)}};dreamCam(dream.rule)})}
