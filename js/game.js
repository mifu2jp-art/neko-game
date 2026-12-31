/* ===== 1. 調整用の数値（ここだけ変えれば釣り合いを変えられる） ===== */
const CFG={
  day:[7,20],                               // 起きている時間
  decay:{food:6,clean:3,mood:5},            // 1時間あたりの減り
  floor:20, full:90, low:40,                // 下限、断る基準、吹き出しを出す基準
  effect:{kari:{food:40},kusa:{food:15,mood:10},brush:{clean:60,mood:10},lap:{mood:20}},
  play:{food:2},                            // ミニゲームを1回遊ぶと2匹とも減る量（下限より下がらない）
  shy:1/10,                                 // きぶんが full 以上のとき、ひざに乗るのを断る確率（それ未満なら必ず乗る）
  // 自由行動の選ばれやすさ（数が大きいほど多い）と、行動の間に休む秒数
  life:{cha: {move:4.4,look:3,preen:2.5,eat:1.4,drink:1,swing:1.6,play:2.4,scratch:1.2,visit:2.6,doze:1.2,stretch:1},
        kuro:{move:2.4,look:3,preen:3.5,eat:1.6,drink:1,swing:1.4,play:1.1,scratch:.8,visit:1.4,doze:3,stretch:1}},
  rest:{cha:[.8,3],kuro:[1.6,4.6]},
  // 絆：1日に増える上限と、お世話ごとの増え方。pair=2匹の仲、own=その子の人への慣れ
  bond:{cap:5, eat:{own:1,pair:1}, brush:{pair:1}, lap:{own:2}, stroke:{own:1}}   // なでるのは1日1回だけ数える
};
const LABEL={food:'おなか',clean:'きれい',mood:'きぶん'};
const WANT={food:'おなかがすいた',clean:'ブラシしてほしい',mood:'かまってほしい'};
// 絆が届くと増えるしぐさ
const GROW={
  pair:[[20,'そろって首をかしげる'],[50,'2匹で追いかけっこをする'],[80,'ハンモックをいっしょに揺らす'],[100,'ひとつの毛玉になって眠る']],
  own:[[20,'部屋をのぞくと出迎える'],[50,'もう1匹を呼んでいても、ひざに乗りにくる'],[80,'ひざの上で眠ってしまう'],[100,'手に頬をすり寄せる']]};
const KEY='neko-ikusei-v1';
const $=s=>document.querySelector(s), rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];
const calm=matchMedia('(prefers-reduced-motion:reduce)');
/* ===== 2. 状態と保存 ===== */
const fresh=()=>({version:1,savedAt:0,lastSeen:Date.now(),mode:'auto',pair:0,best:{dream:0,walk:0,bean:0,tant:0},road:{clear:0,got:[0,0,0]},bean:{clear:0,star:[0,0,0],best:[0,0,0,0]},tant:{top:[[],[],[]],mean:0,one:0},mess:[],cleaned:0,coin:COIN.start,race:{n:0,hit:0,top:0},today:{date:'',gain:{},stroke:{},clean:false},birds:{
  cha:{name:'きなこ',food:45,clean:35,mood:55,bond:0},kuro:{name:'ポテト',food:40,clean:45,mood:50,bond:0}}});
// 外から来たデータは必ずここを通し、型と範囲を確かめる
function clean(d){
  if(!d||d.version!==1||!d.birds)return null;
  const o=fresh();
  for(const k in o.birds){const b=d.birds[k];if(!b)return null;
    if(typeof b.name==='string'&&b.name.trim())o.birds[k].name=b.name.trim().slice(0,12);
    for(const s in LABEL){if(!Number.isFinite(b[s]))return null;o.birds[k][s]=Math.max(0,Math.min(100,b[s]))}}
  // 絆のない古いデータは0から始める
  const num=(v,m)=>Number.isFinite(v)?Math.max(0,Math.min(m,v)):0;
  o.pair=num(d.pair,100);for(const k in o.birds)o.birds[k].bond=num(d.birds[k].bond,100);for(const [k,m] of [['dream',999999],['walk',999999],['bean',999999],['tant',999999]])o.best[k]=num(d.best?.[k],m);
  o.road.clear=Math.floor(num(d.road?.clear,3));o.road.got=o.road.got.map((_,i)=>Math.floor(num(d.road?.got?.[i],7)));   // 進んだステージと、見つけた肉球（ステージごとに3枚を2進数で）
  o.bean.clear=Math.floor(num(d.bean?.clear,3));for(const [k,m] of [['star',3],['best',999999]])o.bean[k]=o.bean[k].map((_,i)=>Math.floor(num(d.bean?.[k]?.[i],m)));   // おやつキャッチの進みと、ステージごとの星と最高点
  o.tant.top=o.tant.top.map((_,i)=>Array.isArray(d.tant?.top?.[i])?d.tant.top[i].filter(v=>Number.isFinite(v)&&v>0).map(v=>Math.min(99999,Math.round(v))).sort((a,b)=>b-a).slice(0,5):[]);for(const k of ['mean','one'])o.tant[k]=num(d.tant?.[k],9999);o.best.tant=Math.max(0,...o.tant.top.flat());   // グランプリのコースごとの上位5回と、記録会の平均誤差（mean、ミリ秒。0は記録なし）、いちばん小さい誤差（one、ミリ秒に1を足した値）
  if(Number.isFinite(d.coin))o.coin=Math.floor(num(d.coin,COIN.max));for(const k in o.race)o.race[k]=Math.floor(num(d.race?.[k],COIN.max));   // コインと、レースの数、当たった数、1回でいちばん増えた枚数
  if(typeof d.today?.date==='string'){o.today.date=d.today.date;for(const k of ['pair','cha','kuro']){o.today.gain[k]=num(d.today.gain?.[k],CFG.bond.cap);o.today.stroke[k]=!!d.today.stroke?.[k]}o.today.clean=!!d.today.clean}
  if(Array.isArray(d.mess))o.mess=d.mess.slice(0,40).filter(m=>Array.isArray(m)&&m.length===3&&m.every(Number.isFinite)).map(([x,z,r])=>[clamp(Math.round(x),-160,160),clamp(Math.round(z),-110,110),clamp(Math.round(r),0,62)]);
  o.cleaned=num(d.cleaned,Date.now());
  if(['auto','day','night'].includes(d.mode))o.mode=d.mode;
  if(Number.isFinite(d.lastSeen))o.lastSeen=Math.min(d.lastSeen,Date.now());
  if(Number.isFinite(d.savedAt))o.savedAt=d.savedAt;
  return o;
}
let S=null,hadLocal=false,cloud=null,writing=false,dirty=false;
try{S=clean(JSON.parse(localStorage.getItem(KEY)))}catch{}
hadLocal=!!S; S=S||fresh();
function save(){
  S.savedAt=S.lastSeen=Date.now();
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}
  push();
}
async function push(){
  if(!cloud)return; dirty=true; if(writing)return; writing=true;
  while(dirty){dirty=false;try{await cloud.set(JSON.parse(JSON.stringify(S)))}catch(e){console.warn('保存できませんでした',e);break}}
  writing=false;
}
// 公開リンクで開いたときは本人専用のデータベースに保存し、端末間で共有する
async function pull(ref){
  const snap=await ref.get();
  if(!snap.exists)return snap.metadata?.fromCache?null:'empty';
  return clean(snap.data())||'empty';
}
function adopt(d){S=d;const h=catchUp();drawMess();refresh();return h}
async function connect(){
  try{
    if(!window.claude?.use)return;
    const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
    const id=await user?.id(); if(!db||!id)return;
    const ref=db.doc('data/users/'+id+'/save'), d=await pull(ref);
    if(d===null)return;                         // 確かな返事がないうちは上書きしない
    cloud=ref;
    if(d!=='empty'&&(!hadLocal||d.savedAt>S.savedAt)){const h=adopt(d);say(awayText(h))}else push();
  }catch(e){console.warn('データベースを使えません',e)}
  where();
}
const where=()=>$('#where').textContent=cloud?'保存先: あなたのアカウント（スマートフォンとPCで共有）':'保存先: '+(window.APP?'このアプリの中だけ（この端末）':'このブラウザの中だけ');

/* ===== 3. 時間の経過 ===== */
const nightAt=t=>{const h=new Date(t).getHours();return h<CFG.day[0]||h>=CFG.day[1]};
const isNight=()=>S.mode==='night'||(S.mode==='auto'&&nightAt(Date.now()));
function dayHours(a,b){                         // a〜bのうち、起きていた時間だけを数える
  b=Math.min(b,a+14*864e5);let sum=0;
  for(let t=a;t<b;t+=6e5)if(!nightAt(t))sum+=Math.min(6e5,b-t);
  return sum/36e5;
}
function catchUp(){
  const now=Date.now(),away=Math.max(0,now-S.lastSeen)/36e5,h=away?dayHours(S.lastSeen,now):0;
  for(const b of Object.values(S.birds))for(const k in LABEL)if(b[k]>CFG.floor)b[k]=Math.max(CFG.floor,b[k]-CFG.decay[k]*h*(k==='clean'&&S.mess.length>=MESS.dirty?1.5:1));
  if(away>.1||document.hidden){awayMess(h);drawMess()}
  S.lastSeen=now;return away;
}
const awayText=h=>isNight()?'2匹は眠っています':h<.5?'2匹がこちらに気づきました':h<4?'ハンモックでくっついて寝ていました':h<14?'ならんで毛づくろいをしていました':'2匹でずっと外をながめていました';


/* ===== 4. 立体の舞台 ===== */
const R=new THREE.WebGLRenderer({canvas:$('#stage'),antialias:true,powerPreference:'high-performance'});
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.5,60);
{const e=new THREE.Scene();e.background=lin('#8d8072');for(const [x,y,z,w,h,i] of [[-4,3,2,4,4,5.4],[4,2,3,2,3,1.5],[0,6,0,5,5,1.8]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(i,i,i*.95),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)}
 scene.environment=new THREE.PMREMGenerator(R).fromScene(e,.03).texture}
const sun=new THREE.DirectionalLight(0xffffff,1.5);sun.position.set(-3.4,6.2,5);sun.target.position.set(0,1.9,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.028;sun.shadow.bias=-.0004;sun.shadow.radius=3;
Object.assign(sun.shadow.camera,{left:-3,right:3,top:3.4,bottom:-3.2,near:1,far:16});scene.add(sun,sun.target);
const C=buildCage(scene),B={cha:new Cat('cha',scene),kuro:new Cat('kuro',scene)};
// 時間帯の光：昼、夕方、夜
const SKY={day:{sun:'#fff0dc',i:1.5,room:'#ffffff',ex:1,env:1},eve:{sun:'#ffb877',i:1.55,room:'#f2bd8d',ex:.95,env:.72},night:{sun:'#9fb4ea',i:.6,room:'#303858',ex:.95,env:.24},dream:{sun:'#ffe4cc',i:1.45,room:'#ffffff',ex:1,env:.95}};
const mood={i:1.5,ex:1,env:1,sun:lin('#fff0dc'),room:new THREE.Color('#ffffff')};
function sky(k){const h=new Date().getHours(),s=SKY[race?'r'+race.look:film?film.sky:tant?tant.show?'tshow':'t'+tant.look:bean?'b'+bean.look:walk?walk.sky:dream?'dream':cl?'day':isNight()?'night':S.mode==='auto'&&h>=16?'eve':'day'];
  for(const q of ['i','ex','env'])mood[q]=mixN(mood[q],s[q],k);mood.sun.lerp(lin(s.sun),k);mood.room.lerp(new THREE.Color(s.room),k);
  sun.intensity=mood.i;sun.color.copy(mood.sun);R.toneMappingExposure=mood.ex;C.room.color.copy(mood.room);
  if(Math.abs(envNow-mood.env)>.004){envNow=mood.env;for(const m of mats)m.envMapIntensity=m.userData.e*envNow}}
const mats=new Set();let envNow=-1;scene.traverse(o=>{const m=o.material;if(m&&'envMapIntensity'in m){m.userData.e=m.envMapIntensity;mats.add(m)}});
// カメラ：全体、または1匹に寄る
const view={mode:'all',care:null,c:V(0,2,0),d:12,up:.045};
function camera(dt){
  if(view.fixed?.free){cam.position.copy(view.fixed.free.p);cam.lookAt(view.fixed.free.t);return}
  const a=cam.aspect,t=Math.tan(cam.fov*Math.PI/360),fit=(w,h)=>Math.max(w/2/(t*a),h/2/t);
  let c=V(0,1.98,0),d=fit(3.62,5.05)+1.2;const near=view.fixed?null:view.care||(view.mode!=='all'?{b:[view.mode]}:null);
  if(near){c=V(0,0,0);for(const k of near.b)c.add(B[k].pos);c.divideScalar(near.b.length);c.y+=near.b.length>1&&c.y<.5?.78:.5;if(near.b.length>1){c.x*=.6}d=fit(near.w||1.75,near.h||1.7)+Math.max(.3,c.z);c.x=clamp(c.x,-1.1,1.1)}
  if(view.fixed){c=view.fixed.c.clone();d=fit(view.fixed.w,view.fixed.h)+.6}
  const k=dt<0||calm.matches?1:1-Math.exp(-2.6*dt);view.c.lerp(c,k);view.d=mixN(view.d,d,k);view.up=mixN(view.up,near?.up||.045,k);
  if(view.fixed?.flat){cam.position.set(c.x,c.y+(view.fixed.up||0)*d,d);cam.lookAt(c);return}
  cam.position.set(view.c.x*.86,view.c.y+view.d*view.up,view.d+view.c.z*.4);cam.lookAt(view.c.x,view.c.y,view.c.z)}
let ratio=Math.min(devicePixelRatio||1,2.5);
function size(){const m=$('main'),w=m.clientWidth,h=m.clientHeight;R.setPixelRatio(ratio);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();camera(-1)}
new ResizeObserver(size).observe($('main'));

/* ===== 5. 動きの進行：1匹ずつ独立した筋書きを持ち、新しい筋書きが始まると前のものは止まる ===== */
const STOP=Symbol(),timers=[];let clock=0;
class Actor{
  constructor(k){this.k=k;this.b=B[k];this.turn=0;this.free=false;this.move=null;this.on=null}
  get o(){return A[this.k==='cha'?'kuro':'cha']}
  // 筋書きの中で使う待ち時間。途中で別の筋書きに変わっていたら中断する
  tools(){const me=++this.turn;this.free=false;this.move=null;const a=this;return s=>new Promise((ok,no)=>timers.push({t:clock+s,f:()=>me===a.turn?ok():no(STOP)}))}
  set(o){Object.assign(this.b.want,o)}
  calm(){this.set({tilt:0,roll:0,crouch:0,hp:0,hr:0,open:0,fluff:0,shut:0,gape:0,tail:0,lie:0,rear:0,paw:0,str:0});this.b.nib=this.b.shake=this.b.run=0;this.b.air=0}
  // p0からp1へ弧を描いて移動する
  async leap(w,to,fly){const b=this.b,p0=b.pos.clone(),p1=to.isVector3?to:V(to.x,to.y,to.z),dist=p0.distanceTo(p1),T=fly?.3+.19*dist:.2+.12*dist;
    const dx=p1.x-p0.x,dz=p1.z-p0.z;if(Math.hypot(dx,dz)>.2)this.set({yaw:clamp(Math.atan2(dx,dz),-1.7,1.7)});b.run=0;
    this.set({lie:0,rear:0,paw:0,str:0,shut:0,crouch:1,hp:fly?-.35:.1,hy:0,hr:0});await w(fly?.24:.09);
    sfx(fly?'jump':'hop',this.k);this.on=null;this.set({crouch:0,open:fly?1:0,tilt:fly?.55:.12,hp:fly?-.35:0});
    this.move={p0,p1,T,t:0,h:fly?.14+.13*dist:.09+.1*dist,fly};await w(T);
    this.move=null;b.pos.copy(p1);b.air=0;if(fly)sfx('land',this.k);this.set({open:0,tilt:0,crouch:.8,hp:0});if(!to.isVector3){this.spot=to;this.on=to.on}
    if(this.on==='s')swing.v+=dz>=0?1:-1;await w(.14);this.set({crouch:0})}
  // 同じ高さの所を歩く
  async walk(w,to){const b=this.b,p0=b.pos.clone(),p1=V(to.x,to.y,to.z),d=p0.distanceTo(p1);if(d<.04)return;this.set({yaw:clamp(Math.atan2(p1.x-p0.x,p1.z-p0.z),-1.7,1.7),lie:0,tilt:0,hp:0,hy:0,shut:0});await w(.16);
    const T=d/1.15;this.move={p0,p1,T,t:0,h:0,walk:true};await w(T);this.move=null;b.pos.copy(p1);b.run=0}
  async go(w,s){if(this.spot===s&&this.on)return;const from=this.spot;
    if(from&&from.on===s.on&&this.on&&s.on!=='s'&&Math.abs(s.x-this.b.pos.x)<2.2){this.spot=s;await this.walk(w,s)}
    else{this.spot=s;await this.leap(w,s,true)}
    this.set({yaw:s.on==='f'?rnd(-.7,.7):rnd(-.45,.45)});await w(.3)}
}
const A={cha:new Actor('cha'),kuro:new Actor('kuro')},ACT2=[A.cha,A.kuro];
const swing={a:0,v:0};
const spot=id=>SPOTS.find(s=>s.id===id);
const near=(a,b)=>a.on===b.on&&Math.abs(a.x-b.x)<.5;
const openSpots=(a,f=()=>true)=>SPOTS.filter(s=>s!==a.spot&&f(s)&&!(a.o.spot&&near(s,a.o.spot)));
const nm=k=>S.birds[k].name;
let lastSay=-99;// 句読点の後ろだけで折り返せるように、区切りを入れて表示する
const say=t=>{$('#msg').replaceChildren(...(t.match(/[^。、]+[。、]*|[。、]+/g)||[]).flatMap(q=>[q,document.createElement('wbr')]));lastSay=clock}, murmur=t=>{if(!busy&&clock-lastSay>7)say(t)};

// --- 自由行動 ---
const LIFE={
  async move(a,w){const s=pick(openSpots(a,s=>s.on!=='f'));if(s)await a.go(w,s)},
  async look(a,w){for(let i=0;i<3;i++){a.set({hy:rnd(-1.1,1.1),hr:rnd(-.3,.3),hp:rnd(-.3,.2)});await w(rnd(.5,1.3))}if(Math.random()<.4){a.set({yaw:0,hy:0,hp:0});await w(.4);a.set({hr:pick([-.4,.4])});murmur(`${nm(a.k)}が首をかしげてこちらを見ています`);await w(1.6)}},
  // 毛づくろい。前足をなめて顔を洗い、体もなめる
  async preen(a,w){murmur(`${nm(a.k)}が毛づくろいをしています`);const s=pick([1,-1]);a.set({yaw:rnd(-.3,.3),paw:1,hp:.35,hy:-.12,shut:.6});await w(.5);a.b.nib=.8;sfx('lick',a.k);await w(rnd(1.4,2.2));a.b.nib=.3;a.set({hr:.3,hp:.45,shut:1});await w(rnd(1.2,2));a.b.nib=0;a.set({paw:0,hr:0});await w(.3);
    a.set({hy:s*1.15,hp:.75,hr:s*.2,shut:.6});await w(.4);a.b.nib=.9;sfx('lick',a.k);await w(rnd(1.2,2.2));a.b.nib=0;a.set({hy:0,hp:0,hr:0,shut:0});a.b.shake=1;sfx('shake',a.k);await w(.4);a.b.shake=0},
  async eat(a,w){const s={id:'eat',on:'f',x:-.62,y:.02,z:.42};if(a.o.spot&&near(s,a.o.spot))return;await a.go(w,s);murmur(`${nm(a.k)}がカリカリを食べています`);a.set({yaw:-1.57,hy:0});await w(.4);await peck(a,w,3,{tilt:.55,hp:1})},
  async drink(a,w){const s={id:'drink',on:'f',x:-.62,y:.02,z:1.02};if(a.o.spot&&near(s,a.o.spot))return;await a.go(w,s);murmur(`${nm(a.k)}が水を飲んでいます`);a.set({yaw:-1.57,hy:0,tilt:.55,hp:1});await w(.5);for(let i=0;i<7;i++){a.b.nib=.35;sfx('drink',a.k);await w(.32)}a.b.nib=0;a.set({tilt:0,hp:-.1});await w(.7)},
  async swing(a,w){const s=pick(openSpots(a,s=>s.on==='s'));if(!s)return;await a.go(w,s);murmur(`${nm(a.k)}がハンモックで揺れています`);a.set({yaw:rnd(-.3,.3),lie:1,hp:.05});for(let i=0;i<6;i++){swing.v+=(swing.v>=0?1:-1)*.5;a.set({hy:rnd(-.5,.5),shut:i>3?1:0});await w(1.15)}},
  // 毛糸玉をつついて転がし、追いかける
  async play(a,w){const s=pick(openSpots(a,s=>s.on==='f'));if(!s)return;await a.go(w,s);murmur(`${nm(a.k)}が毛糸玉で遊んでいます`);
    for(let i=0;i<4;i++){const q=C.ball.position,d=a.b.pos.x>q.x?1:-1;await a.walk(w,{x:clamp(q.x+d*.5,-1.3,1.45),y:.02,z:q.z-.12});a.set({yaw:-d*1.35,crouch:1,hp:.55,tilt:.45});await w(rnd(.3,.8));a.b.shake=.35;await w(.22);a.b.shake=0;a.set({crouch:0,paw:1,tilt:0});await w(.14);C.ballV.x=-d*rnd(1.1,2.1);C.ballV.z=rnd(-.5,.5);sfx('hop',a.k);await w(.35);a.set({paw:0,hp:.2});await w(rnd(.3,.7))}a.calm()},
  // 爪とぎ。麻なわの柱に前足をかける
  async scratch(a,w){const s={id:'scr',on:'b',x:-.78,y:2.15,z:-.5};if(a.o.spot?.on==='b')return LIFE.stretch(a,w);await a.go(w,s);a.set({yaw:-1.75,rear:1,hp:-.3});murmur(`${nm(a.k)}が柱で爪とぎをしています`);await w(.5);for(let i=0;i<4;i++){sfx('scratch',a.k);a.b.shake=.18;await w(.5);a.b.shake=0;await w(.12)}a.calm();await w(.3)},
  async stretch(a,w){a.set({yaw:pick([-1.2,1.2]),tilt:.4,str:1,hp:-.45,tail:-.7,shut:.8});await w(.7);a.set({gape:.9,shut:1});sfx('yawn',a.k);await w(1.1);a.calm();await w(.4)},
  async doze(a,w){a.set({fluff:.5,lie:1,shut:1,hp:.12,hy:0,yaw:rnd(-.5,.5)});murmur(`${nm(a.k)}がうとうとしています`);await w(rnd(6,11))},
  // もう1匹のとなりへ行く。相手も休んでいれば、寄り添う
  async visit(a,w){const o=a.o,t=o.spot;if(!o.free||!o.on||t.on==='f'||t.on==='t')return LIFE.move(a,w);
    const d=o.b.pos.x>LEVEL[t.on]?-1:1,x=o.b.pos.x+d*.54,s={id:'v',on:t.on,x,y:t.y,z:t.z};
    await a.go(w,s);if(!o.on||o.spot!==t||Math.abs(o.b.pos.x-x)>.7)return;
    await duo(a,w,async(o,wo,w)=>{const L=d<0?a:o,Rr=d<0?o:a;a.set({yaw:0});o.set({yaw:0});L.set({hy:.5});Rr.set({hy:-.5});murmur(`${nm(a.k)}が${nm(o.k)}に寄り添いました`);voice(a.k,'mi');await w(1.4);
      if(Math.random()<.45+S.pair/250){Rr.set({lie:1,shut:1,hp:.05,hr:-.12});L.set({hy:.95,hp:.45,shut:.6});L.b.nib=.8;sfx('lick',L.k);murmur(`${nm(L.k)}が${nm(Rr.k)}をなめてあげています`);await w(2.6);L.b.nib=0}
      for(const q of [a,o])q.set({fluff:.5,lie:1,shut:1,hp:.12});L.set({hy:.2,hr:-.16});Rr.set({hy:-.2,hr:.16});voice(o.k,'goro');await w(rnd(8,13))})}
};
// 2匹で行う動き。どちらかが呼ばれたら、残りの1匹は自由行動に戻る
async function duo(a,w,fn){const o=a.o,wo=o.tools(),to=o.turn,ta=a.turn;o.calm();
  try{await fn(o,wo,s=>w(s).then(()=>{if(o.turn!==to)throw STOP}))}
  catch(e){if(e===STOP&&a.turn===ta&&!busy&&!isNight())a.live();throw e}
  finally{if(o.turn===to&&!busy&&!isNight())o.live()}}
const ready=a=>a.o.free&&a.o.on;
Object.assign(LIFE,{
  async greet(a,w){await a.go(w,spot(a.k==='cha'?'f0':'f1'));a.set({yaw:0,hy:0,tail:1});murmur(`${nm(a.k)}が出迎えてくれました`);for(let i=0;i<2;i++){sfx('nya',a.k);a.set({gape:1,hp:-.3});await w(.34);a.set({gape:0,hp:-.12});await w(.5)}a.set({hr:.35});await w(1.6)},
  async peek(a,w){const s=pick(openSpots(a,s=>s.on==='f'));if(!s)return;await a.go(w,s);a.set({yaw:0,hy:0,hp:-.25});murmur(`${nm(a.k)}が手前まで来て、こちらを見上げています`);await w(1.4);a.set({hr:.4});await w(1.2);a.set({hr:-.3});await w(1.2)},
  async mirror(a,w){if(!ready(a))return LIFE.look(a,w);await duo(a,w,async(o,wo,w)=>{for(const q of [a,o])q.set({yaw:0,hy:0,hp:0});await w(.6);murmur('2匹がそろって首をかしげています');for(const r of [.45,-.45,.45]){for(const q of [a,o])q.set({hr:r});await w(1)}})},
  async chase(a,w){if(!ready(a))return LIFE.move(a,w);await duo(a,w,async(o,wo,w)=>{murmur('2匹で追いかけっこをしています');voice(a.k,'unya');const ids=pick([['a3','s1','b0','f0'],['t0','s0','a3','f1'],['f2','a2','s1','b1']]);
    const run=async(q,t,d,list)=>{await t(d);for(const id of list){await q.leap(t,q.spot=spot(id),true);await t(.12)}};await both(run(a,w,.01,ids),run(o,wo,.75,ids.slice(0,-1)));for(const q of [a,o])q.set({yaw:0});await w(1)})},
  async ride(a,w){if(!ready(a))return LIFE.swing(a,w);await duo(a,w,async(o,wo,w)=>{const l=a.b.pos.x<o.b.pos.x?a:o,go=(q,t,d)=>t(d).then(()=>q.go(t,spot(q===l?'s0':'s1')));await both(go(a,w,.01),go(o,wo,.6));for(const q of [a,o])q.set({yaw:0});murmur('ハンモックをいっしょに揺らしています');for(const q of [a,o])q.set({lie:1,hp:.05});for(let i=0;i<7;i++){swing.v+=(swing.v>=0?1:-1)*.65;await w(1.1)}})},
  async ball(a,w){if(!ready(a))return LIFE.doze(a,w);await duo(a,w,async(o,wo,w)=>{const p=(q,t)=>{const l=q.k==='cha';return q.go(t,{...spot(l?'b0':'b1'),x:l?-1.14:-.68})};await both(p(a,w),p(o,wo));
    for(const q of [a,o]){const s=q.k==='cha'?1:-1;q.set({yaw:s*.3,lie:1,hy:s*.3,hp:.3,hr:-s*.25,fluff:1,shut:1});voice(a.k,'goro')}murmur('ひとつの毛玉になって眠っています');await w(11)})}
});
// --- 絆 ---
let brushOn=null,patOn=null;const brushAt=V(0,1.5,.9);             // ブラシと、なでる手の動き（step が読む）
const ups=[];                                   // 届いたばかりのしぐさ
function today(){const d=new Date(),t=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');if(S.today.date!==t)S.today={date:t,gain:{},stroke:{},clean:false};return S.today}
function grow(k,n){const t=today(),got=t.gain[k]||0,add=Math.min(n,CFG.bond.cap-got),was=k==='pair'?S.pair:S.birds[k].bond,now=Math.min(100,was+add);if(add<=0||now===was)return 0;
  t.gain[k]=got+now-was;if(k==='pair')S.pair=now;else S.birds[k].bond=now;
  for(const [v,x] of GROW[k==='pair'?'pair':'own'])if(was<v&&now>=v)ups.push({k,v,x});return now-was}
// 新しいしぐさを知らせ、2匹のしぐさはその場で見せる
function reveal(){if(!ups.length||isNight()||busy)return;const u=ups.splice(0),p=u.find(q=>q.k==='pair'),q=p||u[0];sfx('bond');say(`${q.k==='pair'?'2匹の仲':nm(q.k)+'との絆'}が深まりました。新しいしぐさ「${q.x}」`);
  if(p){const a=A.cha,w=a.tools();A.kuro.tools();a.calm();A.kuro.calm();A.kuro.free=true;guard((async()=>{await w(1.2);await LIFE[{20:'mirror',50:'chase',80:'ride',100:'ball'}[p.v]](a,w);a.live()})())}}
// 食べる。口を器へ下げ、ときどき顔を上げてかむ
async function peck(a,w,n,pose){for(let i=0;i<n;i++){a.set(pose);await w(.36);a.b.nib=.45;sfx('peck',a.k);await w(rnd(.8,1.3));a.b.nib=.3;a.set({hp:pose.hp-.6});await w(rnd(.3,.6));a.b.nib=0}a.set({tilt:0,hp:0})}
const guard=p=>p.catch(e=>{if(e!==STOP)console.error(e)});
Actor.prototype.live=function(first){const w=this.tools(),a=this;a.calm();guard((async()=>{
  await w(rnd(.2,1.4));if(first){await LIFE[first](a,w);a.calm()}
  for(;;){a.free=true;await w(rnd(...CFG.rest[a.k])*(calm.matches?2:1));a.free=false;
    const g={...CFG.life[a.k]},s=S.birds[a.k];if(s.food<CFG.low)g.eat*=2.5;if(s.clean<CFG.low)g.preen*=2;if(new Date().getHours()>=16){g.doze*=1.6;g.visit*=1.6}
    g.visit*=1+S.pair/60;for(const [n,b] of [['mirror',20],['chase',50],['ride',80],['ball',100]])if(S.pair>=b)g[n]=1.3;if(s.bond>=50)g.peek=1.4;
    let r=Math.random()*Object.values(g).reduce((x,y)=>x+y),k;for(k in g)if((r-=g[k])<0)break;
    if(clock>=(a.poopAt??=clock+rnd(15,60))){a.poopAt=clock+rnd(...MESS.wait);if(a.on&&S.mess.length<MESS.max)k='poop'}
    a.calm();await LIFE[k](a,w);a.calm();a.free=true;await w(.1);if(Math.random()<(a.k==='cha'?.4:.25)){voice(a.k,pick(['nya','mi','nyaon']));if(Math.random()<.4+S.pair/250){const o=a.o;timers.push({t:clock+rnd(.35,.7),f:()=>{if(o.free&&!busy&&!isNight())voice(o.k,pick(['nya','mi']))}})}}}})())};
Actor.prototype.sleep=function(){const w=this.tools(),a=this,l=a.k==='cha';a.calm();guard((async()=>{await w(l?.2:.7);await a.go(w,{...spot(l?'b0':'b1'),x:l?-1.2:-.68});a.set({yaw:0,lie:1,hy:l?.22:-.22,hr:l?-.12:.12,hp:.14,fluff:.6,shut:1})})())};
let busy=false;
function resume(){for(const a of ACT2)isNight()?a.sleep():a.live()}
function show(p,on){if(on&&!p.userData.on)sfx('put');p.userData.on=on;if(on)p.visible=true}
function clear(){for(const p of C.props)show(p,false);for(const k in B)B[k].want.wet=0;view.care=null}
// お世話は2匹を同時に動かす筋書き
async function care(fn){if(busy)return;busy=true;lock();const w=A.cha.tools(),w2=A.kuro.tools();for(const a of ACT2)a.calm();
  await guard(fn(w,w2));busy=false;clear();lock();refresh();resume();reveal()}
const give=(k,e)=>{for(const s in e)S.birds[k][s]=Math.min(100,S.birds[k][s]+e[s])};
// ミニゲームを1回終えるごとに呼ぶ。2匹のおなかが減り、実際に減ったら true を返す
const tire=()=>{let cut=false;for(const b of Object.values(S.birds))for(const s in CFG.play)if(b[s]>CFG.floor){b[s]=Math.max(CFG.floor,b[s]-CFG.play[s]);cut=true}return cut};
const both=(...f)=>Promise.all(f);
const CARE={
  eat:kind=>async(w,w2)=>{const kari=kind==='kari',W={cha:w,kuro:w2},lead=kari?'cha':'kuro',who=[lead,A[lead].o.k],hungry=who.filter(k=>S.birds[k].food<CFG.full);
    show(kari?C.dish:C.leaf,true);view.care={b:['cha','kuro'],w:2.9,h:2.3,up:.3};say(kari?'カリカリを持ってきました':'猫草を持ってきました');
    const gap=kari?.8:.74,P={cha:V(-gap,.02,.95),kuro:V(gap,.02,.95)},pose=kari?{tilt:.55,hp:1}:{tilt:.42,hp:.62};
    const at=async(k,d)=>{await W[k](d);const a=A[k];a.spot={id:'c',on:'f',x:P[k].x,y:P[k].y,z:P[k].z};await a.leap(W[k],a.spot,true);a.set({yaw:(k==='cha'?1:-1)*1.57});await W[k](.35);
      if(!hungry.includes(k)){a.set({hy:k==='cha'?-1:1});voice(k,'mi');return}
      say(`${nm(k)}が${k===hungry[0]?'さっそく':'続いて'}食べています`);for(let i=0;i<4;i++)await peck(a,W[k],1,pose)};
    await both(at(lead,.5),at(who[1],1.7));for(const k of hungry){give(k,CFG.effect[kind]);grow(k,CFG.bond.eat.own)}if(hungry.length===2)grow('pair',CFG.bond.eat.pair);coin(hungry.length*COIN.eat||COIN.little);save();
    say(!hungry.length?'2匹ともおなかがいっぱいです':hungry.length===2?'2匹とも満足そうです':`${nm(hungry[0])}は満足そうです。${nm(A[hungry[0]].o.k)}はもういらないようです`);
    for(const k of hungry){const a=A[k];a.set({hy:0,hp:.2,yaw:(k==='cha'?1:-1)*.5,shut:.7});a.b.nib=.6}if(hungry.length)sfx('lick',hungry[0]);await w(2);for(const a of ACT2)a.b.nib=0},
  // ブラッシング。1匹ずつ、背中から順にとかす
  brush:async(w,w2)=>{const who=['cha','kuro'].filter(k=>S.birds[k].clean<CFG.full),W={cha:w,kuro:w2},X={cha:-.5,kuro:.5};view.care={b:['cha','kuro'],w:2.7,h:2.3,up:.24};say('ブラシを持ってきました');
    const come=async(k,d)=>{const a=A[k],q=W[k];await q(d);a.spot={id:'c',on:'f',x:X[k],y:.02,z:.95};await a.leap(q,a.spot,true);if(!who.includes(k)){a.set({yaw:0,hy:k==='cha'?-1:1});voice(k,'mi');return}a.set({yaw:X[k]>0?.45:-.45,lie:1,hp:.05})};
    await both(come('cha',.3),come('kuro',.9));
    for(const k of who){const a=A[k],sv=k==='cha';C.brush.userData.k0=k;brushAt.set(X[k]+.5,1.5,.9);show(C.brush,true);say(sv?`${nm(k)}は、ごろんとして待っています`:`${nm(k)}の長い毛を、ゆっくりとかします`);await w(.55);
      for(let i=0;i<4;i++){brushOn={k,t:clock,T:.95};a.set({shut:1,hy:sv?(i%2?.3:-.2):0,hr:.12});sfx('brush',k);tuft(a.b.pos,k,calm.matches?3:sv?6:11);if(i===1)voice(k,'goro');await w(1);if(sv&&i===2){a.set({shut:0,hy:.6,hp:-.4,gape:.6});say(`${nm(k)}がブラシにじゃれています`);await w(.7);a.set({gape:0,hp:.05})}}
      brushOn=null;a.set({hy:0,hr:0,shut:0})}
    show(C.brush,false);for(const k of who){give(k,CFG.effect.brush);const a=A[k];a.set({lie:0,fluff:1.1,yaw:0});a.b.shake=.8;sfx('shake',k)}await w(.5);for(const a of ACT2)a.b.shake=0;if(who.length===2)grow('pair',CFG.bond.brush.pair);coin(who.length*COIN.brush||COIN.little);save();
    say(!who.length?'2匹とも、今はブラシの気分ではないようです':'ふわふわ、つやつやになりました');await w(2.2)},
  lap:k=>async(w,w2)=>{const a=A[k],q=k==='cha'?w:w2,sv=k==='cha',tip=V(0,1.0,1.5);patOn=null;
    show(C.hand,true);say(`ひざをぽんぽんして、${nm(k)}を呼びました`);view.care={b:[k],w:2.2,h:2.2};await q(.9);
    const happy=S.birds[k].mood>=CFG.full;if(happy&&Math.random()<CFG.shy){a.set({hy:sv?-1.2:1.2});say(`${nm(k)}は、今はそこにいたいようです`);coin(COIN.little);save();voice(k,'unya');await q(2);return}
    const lv=S.birds[k].bond;if(!sv&&lv<50){a.set({yaw:0,hr:.4});say(`${nm(k)}は少し迷っています`);await q(1.1);a.set({hr:-.35});await q(.9)}
    const o=a.o,ow=sv?w2:w,join=S.birds[o.k].bond>=50,x=join?-.3:0;
    a.spot={id:'c',on:'h',x:tip.x+x,y:tip.y,z:tip.z};await a.leap(q,a.spot,true);view.care={b:[k],w:1.9,h:1.8,up:.12};a.set({yaw:.1,hy:.1});say(sv?`${nm(k)}がすぐに飛び乗りました`:`${nm(k)}がそっと乗りました`);voice(k,sv?'nya':'mi');await q(1.3);
    give(k,CFG.effect.lap);grow(k,CFG.bond.lap.own);coin(happy?COIN.lapFull:COIN.lap);save();a.set({hr:.35});await q(.7);
    if(join){o.spot={id:'c',on:'h',x:tip.x+.34,y:tip.y,z:tip.z-.04};view.care={b:['cha','kuro'],w:2.3,h:1.9,up:.12};await o.leap(ow,o.spot,true);o.set({yaw:-.2});say(`${nm(o.k)}も自分から乗ってきました`);await q(1.2)}
    patOn=k;a.set({hr:0,shut:1,hp:-.12});say('頭をなでると、目を細めました');voice(k,'goro');await q(2.6);
    if(sv){patOn=null;a.set({shut:0,paw:1,hp:.1});say('ひざの上で、ふみふみしています');a.b.nib=.5;await q(1.8);a.b.nib=0;a.set({paw:0})}
    if(lv>=100){patOn=k;a.set({shut:1,roll:.06,hp:-.15,hr:.45,hy:-.3});say(`${nm(k)}が手に頬をすり寄せています`);await q(2.6);a.set({roll:0,hy:0})}
    if(join)o.set({fluff:.5,lie:1,shut:1,hp:.12});patOn=lv>=80?null:k;
    a.set({fluff:.5,lie:1,shut:1,hr:.08,hp:.12});say(lv>=80?`${nm(k)}はひざの上で眠ってしまいました`:sv?'ひざの上でくつろいでいます':'ひざのぬくもりで、うとうとしています');voice(k,'goro');await q(lv>=80?6:3.4);patOn=null;a.calm();view.care=null;const back=[a.leap(q,spot(sv?'a1':'a2'),true)];if(join){o.calm();back.push(ow(.3).then(()=>o.leap(ow,spot(sv?'a2':'a1'),true)))}await both(...back);show(C.hand,false);await q(.5)}
};
// --- 触ったとき ---
function touch(k){
  if(busy)return;if(isNight()){say(`${nm(k)}はぐっすり眠っています`);return}
  const a=A[k],w=a.tools();a.calm();view.care={b:[k]};
  guard((async()=>{if(!a.on)await a.leap(w,openSpots(a,s=>s.on==='a')[0],true);
    a.set({yaw:0,hy:0});if(k==='cha'){say(`${nm(k)}が「ニャー」と鳴きました`);await w(.3);for(let i=0;i<2;i++){sfx('nya',a.k);a.set({gape:1,hp:-.3});await w(.34);a.set({gape:0,hp:-.1});await w(.45)}a.set({hr:.4});await w(1.6)}
    else{voice(k,'nyaon');a.set({hr:-.42});say(`${nm(k)}がじっと見ています`);await w(2.2)}view.care=null;a.live()})())}
function stroke(k){
  if(busy||isNight()||!A[k].on)return;const a=A[k],w=a.tools();a.calm();view.care={b:[k]};
  guard((async()=>{a.set({yaw:0,shut:1,fluff:.6,hp:-.15,hr:.15});say(`${nm(k)}は目を細めて、ゴロゴロ鳴いています`);voice(k,'goro');if(!today().stroke[k]){S.today.stroke[k]=true;grow(k,CFG.bond.stroke.own);coin(COIN.stroke);save()}await w(3);view.care=null;a.live();reveal()})())}
// ブラシで取れた抜け毛が舞う
function tuft(p,k,n){for(let i=0;i<C.dl.length&&n>0;i++){const d=C.dl[i];if(d.l>0)continue;n--;d.l=rnd(1.2,2.2);d.p.set(p.x+rnd(-.2,.2),p.y+rnd(.35,.6),p.z+rnd(-.2,.3));d.v.set(rnd(-.5,.5),rnd(.5,1.2),rnd(-.1,.6));C.drops.setColorAt(i,lin(COAT[k][Math.random()<.5?'ruff':'base']))}C.drops.instanceColor.needsUpdate=true}

/* ===== 6. 毎フレームの更新 ===== */
const O=new THREE.Object3D(),P4=V(0,0,0);
function step(dt){
  clock+=dt;for(let i=timers.length-1;i>=0;i--)if(timers[i].t<=clock){const t=timers.splice(i,1)[0];t.f()}
  swing.v+=(-9*swing.a-.55*swing.v)*dt;swing.a+=swing.v*dt;swing.a=clamp(swing.a,-.3,.3);C.swing.rotation.x=swing.a*.6;C.swing.updateMatrixWorld();
  if(dream)dreamTick(dt);if(walk)walkTick(dt);if(bean)beanTick(dt);if(film)filmTick(dt);if(tant)tantTick(dt);if(race)raceTick(dt);gameMsg();if(cl)cleanTick(dt);messTick(dt);
  for(const a of ACT2){const b=a.b,m=a.move;
    if(m){m.t=Math.min(m.T,m.t+dt);const t=m.t/m.T,e=m.fly?sstep(0,1,t)*.6+t*.4:t;b.pos.lerpVectors(m.p0,m.p1,e);if(m.walk){b.run=.62;b.stride+=dt*9.5;b.update(dt);continue}b.pos.y+=Math.sin(Math.PI*t)*m.h;if(m.fly)b.pos.z+=Math.sin(Math.PI*t)*.22;b.air=Math.min(1,Math.sin(Math.PI*t)*3)*(m.fly?1:.4);if(m.fly){b.flap+=dt*70;if(t>.72)a.set({tilt:-.25,hp:.1})}}
    else if(a.on==='s'){const x=b.pos.x-.74,L=CAGE.H-(2.42-.02+.32*Math.pow(Math.abs(x)/.6,3)),r=swing.a*.6;b.pos.y=CAGE.H-L*Math.cos(r);b.pos.z=.1-L*Math.sin(r)}
    b.update(dt)}
  for(const p of C.props){const u=p.userData;u.k=clamp(u.k+(u.on?dt*2.6:-dt*3.4));const e=1-Math.pow(1-u.k,3);p.visible=u.k>0;
    if(p===C.hand){p.position.set(0,1-(1-e)*2.4,1.5);const o=patOn&&!A[patOn].move?patOn:null,h=C.pat.position,g=o?B[o].headPoint():null;if(g)h.lerp(P4.set(g.x-.2+Math.sin(clock*3.1)*.1,g.y-p.position.y-.03+Math.cos(clock*6.2)*.015,g.z-p.position.z+.12),1-Math.exp(-7*dt));else h.lerp(P4.set(1.25,1.15,.3),1-Math.exp(-4*dt))}
    else if(p===C.brush){if(brushOn){const o=brushOn,b=B[o.k].pos,t=clamp((clock-o.t)/o.T),s=sstep(0,.72,t),y=t>.72?Math.sin((t-.72)/.28*Math.PI)*.22:0;brushAt.set(b.x+.02+.05*Math.sin(t*5),b.y+.66-.16*s+y+(o.k==='kuro'?.03:0),b.z+.12-.5*s)}p.position.lerp(brushAt,1-Math.exp(-12*dt));p.scale.setScalar(Math.max(.001,e))}
    else{p.scale.setScalar(Math.max(.001,e));if(!e)p.visible=false}}
  // 毛糸玉
  {const q=C.ball,v=C.ballV,l=Math.hypot(v.x,v.z);if(l>.01){q.position.x+=v.x*dt;q.position.z+=v.z*dt;if(Math.abs(q.position.x-.1)>1.35){q.position.x=clamp(q.position.x,-1.25,1.45);v.x*=-.6}if(q.position.z<.85||q.position.z>1.45){q.position.z=clamp(q.position.z,.85,1.45);v.z*=-.6}q.rotateOnWorldAxis(P4.set(v.z/l,0,-v.x/l),l*dt/.1);const f=Math.exp(-1.5*dt);v.x*=f;v.z*=f}}
  C.dl.forEach((d,i)=>{if(d.l>0){d.l-=dt;d.v.y-=1.6*dt;d.v.multiplyScalar(1-1.6*dt);d.p.addScaledVector(d.v,dt)}O.position.copy(d.p);O.rotation.set(d.r+clock,d.r*2,0);O.scale.set(1.5,.6,1).multiplyScalar(clamp(d.l*2));O.updateMatrix();C.drops.setMatrixAt(i,O.matrix)});C.drops.instanceMatrix.needsUpdate=true;
  sky(1-Math.exp(-(dream||walk||bean||tant||race||film||cl?9:1.6)*dt));fcam?applyFcam():cl?cutCam(cl.t):camera(dt);placeBubble();soundTick();
}
const draw=()=>{if(cl&&cl.t>11.3&&cl.t<22)mirror();if(POST.on)POST.render();else R.render(scene,cam)};
// 重い端末では、解像度と毛の層を減らして滑らかさを保つ
let last=0,slow=0,seen=0;
function frame(t){requestAnimationFrame(frame);if(document.hidden){last=0;return}
  const dt=last?Math.min(.05,(t-last)/1000):.016,raw=last?t-last:16;last=t;step(dt);draw();
  if(raw<400){seen++;if(raw>27)slow++}
  if(seen>=90){if(slow>50){if(ratio>1.1){ratio=Math.max(1,ratio*.75);size()}else for(const k in B)for(const s of B[k].shells)s.count=Math.max(7,s.count-3)}seen=slow=0}}
const P3=V(0,0,0);
function screen(v){P3.copy(v).project(cam);const m=$('main');return[(P3.x+1)/2*m.clientWidth,(1-P3.y)/2*m.clientHeight]}
let want=null;
function placeBubble(){const e=$('#bubble');placeDream();if(!want){e.hidden=true;return}const [x,y]=screen(B[want.k].headPoint()),m=$('main').clientWidth;e.hidden=busy||!$('#dream').hidden;e.style.transform=`translate(${clamp(x,76,m-76)}px,${Math.max(100,y-8)}px) translate(-50%,-100%)`}
function bubble(){want=null;if(!isNight())for(const k in S.birds)for(const s in LABEL){const v=S.birds[k][s];if(v<CFG.low&&(!want||v<want.v))want={k,s,v}}if(want)$('#bubble').textContent=WANT[want.s];else if(!isNight()&&S.mess.length>=MESS.dirty){want={k:'kuro'};$('#bubble').textContent='トイレを掃除してほしい'}}
function lock(){for(const b of document.querySelectorAll('#acts button'))b.disabled=busy}
// 2匹がくっついて眠っている間は、夢の入り口を出す
let nap=0,napT=0;
function placeDream(){const e=$('#dream'),[a,b]=ACT2,p=a.b.pos,q=b.b.pos,on=!busy&&$('#choice').hidden&&a.b.want.shut===1&&b.b.want.shut===1&&!a.move&&!b.move&&Math.abs(p.x-q.x)<.75&&Math.abs(p.y-q.y)<.2&&Math.abs(p.z-q.z)<.3;
  nap=on?nap+clock-napT:0;napT=clock;e.hidden=nap<1;if(e.hidden)return;const [x,y]=screen(V((p.x+q.x)/2,p.y+1.02,p.z)),m=$('main').clientWidth;e.style.transform=`translate(${clamp(x,96,m-96)}px,${Math.max(118,y-14)}px) translate(-50%,-100%)`}
