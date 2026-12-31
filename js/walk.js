/* ジャンプアクション「夢のさんぽ道」の規則とステージ。画面とは切り離してあり、単独で試せる（見た目は walk-view.js）
   約束はほかのミニゲームと同じで、終了時に {score, effect} を育成側へ返す。 */
const WALK={
  bird:{cha:{hp:3,run:4.7,jump:10.2},kuro:{hp:4,run:4.2,jump:10}},
  up:24, down:31, cut:2.4, fall:11,                  // 昇るときと落ちるときの重さ、短押しで縮める強さ、落ちる速さの上限
  flap:6.2, glide:2.3, wing:.95,                     // 空中での跳び直しの強さ、体を広げて落ちる速さと、その秒数
  bounce:14.5, stomp:8.2, inv:1.8, hw:.2, hh:.6, dead:-4.2, heal:30, par:[150,160,170],   // par はステージごとの目標秒数
  shine:9, fast:1.15,                                // 金の煮干しで無敵になる秒数と、その間の足の速さ
  pt:{dust:100,crow:300,robo:300,peg:200,feather:1000,seed:10}
};
/* ステージ。1行が足場1つで [前の足場とのすき間, 上面の高さ, 幅, 置く物]。置く物の位置は、足場の左端と上面から測る
   e 敵 [種類, 横, 縦]  t 薄い足場 [横, 高さ, 幅, 種類, 動き{ax,ay,T}]  s 種 [横, 高さ, 個数, 弓なりの高さ]
   f 風切り羽 [横, 高さ]  c 水の器（中間点）  l 猫草  g 金の煮干し（しばらく無敵）  w 上に吹く風 [横, 幅, 高さ] */
const STAGES=[
  {name:'本の丘',look:'book',map:[
    [0,0,12,{s:[[6,.5,5]]}],
    [0,1.1,4.5,{s:[[1,.5,4]],e:[['dust',3]]}],
    [1.9,0,9.5,{e:[['dust',4],['dust',7.5]],t:[[3,1.9,2.6,'twig']],s:[[-1.6,1.6,4,.8],[3.4,2.5,4]]}],
    [2.4,.7,4,{s:[[-2,1.4,4,.8]]}],
    [2.4,1.7,3.2,{s:[[-2,1.3,4,.8],[1,.5,3]]}],
    [2.6,.2,9,{e:[['dust',7]],t:[[2.2,.32,1.3,'cushion'],[3.6,3.9,4,'twig']],s:[[2.6,1.6,4,1.8,.1],[4,4.5,3]],f:[7,4.8]}],
    [2.6,0,6.5,{c:1.8,l:[5,.6]}],
    [3,1,3.6,{s:[[-2.6,1.6,5,.9]],e:[['crow',3,3.2]]}],
    [3.1,2,3.4,{s:[[-2.6,1.6,5,.9]]}],
    [1.6,0,11,{e:[['dust',4],['dust',5.2],['crow',10,3.4]],t:[[6.5,2,2.4,'twig']],s:[[7,2.6,3]]}],
    [2.4,.9,5,{e:[['dust',3.5]],s:[[-2,1.5,4,.8]]}],
    [2.6,1.8,4.4,{t:[[1.2,2,2.4,'twig']],s:[[-2.2,1.4,4,.9],[1.6,2.6,3]]}],
    [2.4,.2,12,{g:[2,1],e:[['dust',5],['dust',6.6],['dust',8.2],['robo',10]],s:[[3.6,.5,8]]}],
    [2.6,1.1,4,{e:[['crow',3.2,3.2]],s:[[-2.2,1.5,4,.8]]}],
    [7.4,.3,4,{t:[[-5.9,.1,2,'board',{ax:1.5,T:5}]],s:[[-4,2,4]]}],
    [2.8,.8,7,{c:1.6,e:[['dust',5.5]],s:[[-2.4,1.6,5,.9]]}],
    [2.6,0,14,{e:[['robo',8]],t:[[5,2.1,2.2,'twig'],[9.5,2.1,2.2,'twig']],s:[[5.4,2.7,3],[9.9,2.7,3]],f:[7.9,3.7]}],
    [2.3,1.2,2.6,{s:[[.7,.5,3]]}],
    [2.3,2.5,2.6,{e:[['dust',1.6]]}],
    [2.4,3.6,2.8,{s:[[.7,.5,3]],e:[['crow',2.6,2.6]]}],
    [2.6,2.4,6,{c:1.8,s:[[3,.5,4]]}],
    [6.6,1,4,{t:[[-5.2,.3,1.9,'twig'],[-2.7,1,1.9,'twig']],s:[[-4.9,.9,3],[-2.4,1.6,3]],e:[['dust',2.6]]}],
    [2.4,0,12,{e:[['robo',5],['dust',9.5]],t:[[3,2.1,2.4,'twig'],[7,2.1,2.4,'twig']],s:[[3.4,2.7,4],[7.4,2.7,4]]}],
    [2.2,0,6,{t:[[3.8,.32,1.3,'cushion']],s:[[4.2,1.8,4,0,.7,1]]}],
    [1.2,2.7,4.4,{e:[['dust',3]],s:[[1,.5,4]]}],
    [2.6,1.6,4,{s:[[-2.2,1.5,4,.8]]}],
    [2.6,.5,8,{e:[['dust',4],['crow',6,3.3]],s:[[2.5,.5,4]]}],
    [2.6,.4,10,{e:[['dust',3.5],['dust',6],['robo',8.5]],t:[[3.4,2,2.2,'twig'],[7,3.6,1.8,'twig']],f:[7.9,4.6],s:[[3.8,2.6,3]]}],
    [3.2,.9,13,{s:[[-2.8,1.7,6,1],[3,.5,5]],goal:9.5}]]},
  {name:'洗濯びより',look:'towel',map:[
    [0,0,10,{s:[[5,.5,5]]}],
    [2.6,.9,3.6,{s:[[-2.2,1.4,4,.8]],e:[['dust',2.4]]}],
    [6.4,1.2,3.4,{t:[[-5.6,.3,4.8,'rope']],s:[[-5,.9,6]]}],
    [6.8,.6,3.6,{t:[[-6,.6,2.4,'rope'],[-2.8,1.4,2,'rope']],e:[['peg',-3.2,2.8],['dust',2.4]],s:[[-5.4,1.2,3],[-2.4,2,3]]}],
    [2.8,0,8,{e:[['crow',6,3.4],['dust',5]],w:[2,1.8,5.4],t:[[3.9,4.4,3.2,'rope']],s:[[2.9,2,5,0,.7,1],[4.4,5,3]],f:[6.6,5.3]}],
    [3.4,.4,5.5,{c:1.8,l:[4,.6],s:[[-3,1.8,5,.9]]}],
    [6.6,1,3,{e:[['peg',-5.2,3],['peg',-1.6,3.2,1.2]],t:[[-4.4,.7,2.2,'rope']],s:[[-4,1.3,3]]}],
    [5.2,2.2,3,{w:[-4.2,2.6,5.4],s:[[-3.4,1.2,4,0,.5]],e:[['crow',2.4,2.8]]}],
    [3.2,.8,10,{e:[['dust',3],['robo',6],['dust',8]],t:[[4,2.2,3,'rope']],s:[[4.6,2.8,4]]}],
    [6,1.2,4,{t:[[-5.2,.4,4.4,'rope']],e:[['dust',2.8]],s:[[-4.7,1,6]]}],
    [2.8,.4,13,{g:[2,1],e:[['dust',4.6],['dust',6.2],['robo',9],['dust',11]],s:[[3.4,.5,9]]}],
    [5.4,1.2,3.4,{w:[-4.3,2.8,5],e:[['crow',2.6,3]],s:[[-3.4,1.6,4,0,.5]]}],
    [2.8,2.2,3.2,{s:[[-2.4,1.4,4,.9]]}],
    [2.8,1,4,{e:[['dust',2.6]],s:[[.8,.5,3]]}],
    [8.2,1,3.4,{t:[[-6.8,.5,1.9,'board',{ay:1.1,T:4}],[-3.5,.5,1.9,'board',{ay:1.1,T:4,p:.5}]],e:[['peg',-4.1,4.2,.6]],s:[[-6.4,2.4,3],[-3.1,2.4,3]],f:[-4.1,4.9]}],
    [2.8,.2,7,{c:1.6,s:[[-2.4,1.8,5,.9]],e:[['dust',5.6]]}],
    [4.6,1.4,2.2,{e:[['peg',-2.3,3.4]],s:[[-4,1.4,6,1.1]]}],
    [4.2,2.6,2.2,{e:[['crow',3.4,2.6]],s:[[-3.7,1,5,1.1]]}],
    [4.4,1.2,2.2,{e:[['peg',-2.2,4.4,.9]]}],
    [2.8,.6,7,{c:1.6,l:[4.4,.6],e:[['dust',6]]}],
    [8.4,1,3.4,{t:[[-7,.5,2.2,'board',{ax:1.1,T:4.6}],[-3.4,.9,2.2,'rope']],s:[[-6.4,1.5,3],[-3,1.5,3]]}],
    [2.6,.2,8.5,{t:[[2,.32,1.3,'cushion'],[3.8,4,3,'rope']],e:[['dust',7]],s:[[2.4,1.8,4,0,.7,1],[4.3,4.6,4]]}],
    [2.8,1.2,3.6,{e:[['crow',2.8,3.2]],s:[[-2.4,1.5,4,.9]]}],
    [6.4,1.4,3,{e:[['peg',-4.8,3],['peg',-1.5,3.2,1.2]],t:[[-4.2,.5,2.2,'rope']],s:[[-3.8,1.1,3]]}],
    [9.5,2.4,3.6,{w:[-8.4,3,6],t:[[-4.8,1.6,3,'rope']],s:[[-7.4,2,4,0,.5],[-4.3,2.2,4]],e:[['crow',-1.6,4.4]],f:[-6.9,5.1]}],
    [2.6,.4,9,{e:[['robo',4],['dust',6],['dust',7.2]],t:[[2,2.1,2.4,'rope'],[5.4,3.2,2.4,'rope']],s:[[2.5,2.7,3],[5.9,3.8,3]]}],
    [3.4,.8,13,{s:[[-3,1.7,6,1],[3,.5,5]],goal:9.5}]]},
  {name:'よるの台所',look:'tin',map:[
    [0,0,10,{s:[[5,.5,4]],e:[['dust',8]]}],
    [2.8,1.3,2.4,{s:[[-2.4,1.2,4,1]]}],
    [2.8,2.6,2.4,{e:[['peg',-1.4,4.2]],s:[[-2.4,1.2,4,1]]}],
    [2.6,.4,12,{e:[['robo',5],['robo',9.5]],t:[[3,2.1,2,'board'],[7,2.1,2,'board']],s:[[3.4,2.7,3],[7.4,2.7,3]],f:[6,4.2]}],
    [6.4,1,2.6,{e:[['peg',-4.9,3.4],['peg',-1.5,3.4,1.2]],t:[[-4.1,.3,1.8,'board']],s:[[-3.8,1,3]]}],
    [6.8,1.6,2.6,{w:[-5.6,4.4,5],e:[['crow',-1,5]],s:[[-5,1.4,6,0,.45]]}],
    [3.2,.4,5.5,{c:1.6,l:[3.6,.6],s:[[-2.8,2,5,.9]]}],
    [9.6,.6,2.4,{t:[[-8.4,.6,1.7,'board',{ax:1.2,T:4.4}],[-3.9,.6,1.7,'board',{ax:1.2,T:4.4,p:.5}]],e:[['peg',-4.9,4,.4]],s:[[-7.6,1.6,3],[-3.4,1.6,3]]}],
    [2.6,1.8,2.2,{e:[['dust',1.4]]}],
    [2.6,3,2.2,{e:[['crow',3,2.6]],s:[[-2.2,1.1,4,.9]]}],
    [3,.4,9,{t:[[1.4,.32,1.3,'cushion'],[3.2,4,1.8,'board'],[6.4,4,1.8,'board']],e:[['robo',5],['dust',7],['crow',7.5,5.8]],s:[[1.8,1.8,4,0,.7,1],[3.6,4.6,3]],f:[7.3,5.2]}],
    [5.6,1.4,2.4,{e:[['peg',-3.9,3.6],['peg',-1.7,3.8,1.2]],s:[[-4.8,1.4,7,1.2]]}],
    [2.8,1,4.4,{e:[['dust',3]],s:[[-2.4,1.5,4,.9]]}],
    [2.6,.2,13,{g:[2,1],e:[['robo',5],['dust',7.4],['robo',10]],t:[[7,2.1,2.2,'board']],s:[[3.4,.5,8],[7.4,2.7,3]]}],
    [6.4,1.1,3,{e:[['peg',-4.9,3.4],['peg',-1.5,3.4,1.2]],t:[[-4.1,.3,2,'board']],s:[[-3.8,1,3]]}],
    [2.6,.4,6,{c:1.8,s:[[3,.5,4]]}],
    [6,1.6,3,{w:[-4.8,3.6,4.8],s:[[-4.2,1.6,5,0,.5]]}],
    [2.8,.6,6,{t:[[3.8,.32,1.3,'cushion']],s:[[4.2,1.8,4,0,.7,1]]}],
    [1.2,3.2,4,{e:[['dust',2.6]],s:[[.8,.5,4]]}],
    [2.8,2,3,{e:[['crow',2.6,3]],s:[[-2.4,1.4,4,.9]]}],
    [2.8,.8,6,{e:[['dust',3],['dust',4.6]]}],
    [3.2,.2,7.5,{c:1.8,l:[4.4,.6],s:[[-2.8,2,5,.9]]}],
    [2,.2,9,{chase:3.5,s:[[4,.5,5]],e:[['dust',7]]}],
    [2.6,1.1,4,{s:[[-2.2,1.2,4,.8]]}],
    [2.6,2,3.4,{e:[['dust',2.4]],s:[[-2.2,1.2,4,.8]]}],
    [3.4,.6,7,{e:[['dust',3],['dust',5.6]],s:[[-3,2,5,.9]]}],
    [5.4,.8,3.4,{t:[[-3.8,.4,2.2,'board']],s:[[-3.4,1,3]],f:[-2.7,3.2]}],
    [2.8,1.8,3.2,{s:[[-2.4,1.3,4,.9]]}],
    [4.8,.8,6,{w:[-4.4,4,4.4],s:[[-4,2.2,6,.9]],e:[['dust',4.4]]}],
    [2.8,1.4,4,{s:[[-2.4,1.4,4,.9]]}],
    [2.6,.4,8,{e:[['dust',4.4],['dust',6.2]],s:[[2,.5,6]]}],
    [2.8,1.2,3.6,{s:[[-2.4,1.5,4,.9]]}],
    [2.8,2,3.6,{s:[[-2.4,1.4,4,.9]]}],
    [2.8,.4,5,{s:[[-2.4,1.5,4,.9]]}],
    [2.8,.8,13,{s:[[3,.5,5]],goal:9.5}]]}
];
// お世話の状態から、夢の中の強さを決める
function walkPower(who,s,pair){const q=WALK.bird[who];return{hp:q.hp+(s.food>=70?1:0),run:q.run*(.94+s.clean/100*.1),jump:q.jump,wing:WALK.wing*(.8+s.mood/100*.4),reach:.75+pair/100*.9,rescue:s.bond>=20}}
// ステージの表を、位置の決まった物の一覧に直す
function buildStage(n){const o={solids:[],thin:[],foes:[],seeds:[],feathers:[],dishes:[],leaves:[],ears:[],winds:[],goal:0,chase:0};let x=-4;
  for(const [gap,top,w,p={}] of STAGES[n].map){x+=gap;const i=o.solids.length;o.solids.push({x0:x,x1:x+w,y:top});
    for(const [dx,y,tw,k,m={}] of p.t||[])o.thin.push({x:x+dx+tw/2,y:top+y,cx:x+dx+tw/2,cy:top+y,w:tw,k,ax:m.ax||0,ay:m.ay||0,T:m.T||4,p:m.p||0,vx:0,sq:0});
    for(const [k,dx,dy=0,ph=0] of p.e||[])o.foes.push({k,x:x+dx,y:k==='peg'?-3.4:top+dy,x0:x,x1:x+w,y0:k==='peg'?-3.4:top+dy,h:dy,ph,v:-1,t:ph,st:0,c:0,i});
    for(const [dx,y,m,arc=0,sx=.6,vert] of p.s||[])for(let j=0;j<m;j++){const u=m>1?j/(m-1):0;o.seeds.push({x:x+dx+(vert?0:j*sx),y:top+y+(vert?j*sx:0)+Math.sin(u*Math.PI)*arc})}
    if(p.f)o.feathers.push({x:x+p.f[0],y:top+p.f[1]});if(p.l)o.leaves.push({x:x+p.l[0],y:top+p.l[1]});if(p.g)o.ears.push({x:x+p.g[0],y:top+p.g[1]});if(p.c)o.dishes.push({x:x+p.c,y:top});
    if(p.w)o.winds.push({x0:x+p.w[0],x1:x+p.w[0]+p.w[1],y0:-4,y1:top+p.w[2]});if(p.goal)o.goal=x+p.goal,o.goalY=top;if(p.chase)o.chase=x+p.chase;x+=w}
  o.len=x;return o}

class WalkRule{
  constructor(o){Object.assign(this,{who:'cha',n:0,from:null},o);const p=this.p=o.power;Object.assign(this,buildStage(this.n));
    this.t=0;this.score=0;this.count=0;this.got=[];this.combo=0;this.ev=[];this.over=false;this.end=0;this.leaf=0;this.rescue=p.rescue;this.vac=null;this.reached=0;this.shine=0;
    this.me={x:-1.5,y:0,vx:0,vy:0,hp:p.hp,max:p.hp,inv:0,dir:1,on:null,wing:p.wing,flaps:1,air:0,open:false,carry:0};this.key={x:0,j:false};this.buf=0;
    if(o.from){const f=o.from;Object.assign(this.me,{x:f.x,y:f.y});this.score=f.score;this.count=f.count;this.got=[...f.got];this.t=f.t;this.reached=f.i;this.seeds=this.seeds.filter(s=>s.x>f.x);this.foes=this.foes.filter(s=>s.k==='peg'||s.x>f.x+1);this.leaves=this.leaves.filter(s=>s.x>f.x);this.ears=this.ears.filter(s=>s.x>f.x)}
    this.feathers.forEach((f,i)=>{f.i=i;f.got=this.got.includes(i)});this.dishes.forEach((d,i)=>{d.i=i+1;d.on=d.i<=this.reached});this.safe={x:this.me.x,y:this.me.y};this.trail=[];this.pal={x:this.me.x-.8,y:this.me.y,dir:1,air:0}}
  press(){this.buf=.13;this.key.j=true}
  release(){this.key.j=false}
  hurt(why,dir=-this.me.dir){const m=this.me;if(m.inv>0||this.end||m.carry>0||this.shine>0)return;m.inv=WALK.inv;m.vx=dir*4.5;m.vy=5.5;m.on=null;this.combo=0;
    if(this.leaf){this.leaf--;this.ev.push(['shield']);return}this.lose(why)}
  lose(why){const m=this.me;m.hp--;this.ev.push(['hurt',why]);if(m.hp>0)return;if(this.rescue){this.rescue=false;m.hp=2;this.ev.push(['rescue'])}else{this.end=1.8;this.win=false;this.ev.push(['wake'])}}
  gain(n,x,y){this.score+=n;this.ev.push(['pt',n,x,y])}
  // 速い動きでもすり抜けないよう、細かく刻んで進める
  step(dt){const n=Math.max(1,Math.ceil(dt*100));for(let i=0;i<n;i++)this.sub(dt/n)}
  sub(dt){if(this.over)return;const m=this.me,p=this.p,W=WALK;this.t+=dt;m.inv-=dt;this.buf-=dt;
    if(this.shine>0&&!this.end){const a=this.shine;this.shine=Math.max(0,a-dt);if(a>2&&this.shine<=2)this.ev.push(['fade']);if(!this.shine){m.inv=Math.max(m.inv,.6);this.ev.push(['dim'])}}
    if(this.end>0){this.end-=dt;if(this.end<=0){this.over=true;this.ev.push(['end'])}}
    // --- 動く足場
    for(const f of this.thin){const a=(this.t/f.T+f.p)*Math.PI*2,x=f.cx+Math.sin(a)*f.ax,y=f.cy+Math.sin(a)*f.ay;f.dx=x-f.x;f.dy=y-f.y;f.x=x;f.y=y;f.sq=Math.max(0,f.sq-dt*3)}
    // --- 落ちたときは、もう1匹が安全な場所まで運ぶ
    if(m.carry>0){m.carry-=dt;const k=1-Math.exp(-5*dt);m.x+=(this.safe.x-m.x)*k;m.y+=(this.safe.y+1-m.y)*k;m.vx=m.vy=0;m.open=true;if(m.carry<=0)m.inv=1.5;this.follow(dt);this.foesStep(dt);return}
    // --- 横の動き
    const kx=this.end?(this.win?0:0):this.key.x,max=p.run*(this.shine>0?W.fast:1),acc=m.on?(kx?34:30):(kx?22:7),want=kx*max;m.vx+=clamp(want-m.vx,-acc*dt,acc*dt);if(kx)m.dir=kx;
    // --- 跳ぶ、はばたく、滑空する
    if(m.on){m.air=0;m.flaps=1;m.wing=p.wing}else m.air+=dt;m.open=false;
    if(this.buf>0&&!this.end){
      if(m.on||(m.air<.1&&!m.jumped)){m.vy=p.jump;m.on=null;m.jumped=true;m.air=.2;this.buf=0;this.ev.push(['jump'])}
      else if(m.flaps>0&&m.air>.2){m.flaps--;m.vy=Math.max(m.vy,W.flap);this.buf=0;m.flew=true;this.ev.push(['flap'])}}
    if(!m.on){const wind=this.winds.find(w=>m.x>w.x0&&m.x<w.x1&&m.y>w.y0&&m.y<w.y1);
      if(wind&&this.key.j&&m.vy<5){m.open=true;m.vy=Math.min(4.6,m.vy+44*dt);m.wing=p.wing;m.flaps=1;m.flew=true}
      else{m.vy-=(m.vy>0?W.up*(this.key.j||m.flew||m.spring?1:W.cut):W.down)*dt;if(m.vy<0)m.spring=false;
        if(this.key.j&&m.flew&&m.vy<-W.glide&&m.wing>0){m.wing-=dt;m.vy=-W.glide;m.open=true}m.vy=Math.max(m.vy,-W.fall)}}
    // --- 足場との当たり
    const ox=m.x,oy=m.y;if(m.on?.k){m.x+=m.on.dx||0;m.y=m.on.y}m.x+=m.vx*dt;if(m.x<this.solids[0].x0+.5){m.x=this.solids[0].x0+.5;m.vx=0}
    for(const s of this.solids)if(m.x+W.hw>s.x0&&m.x-W.hw<s.x1&&m.y<s.y-.02&&!(oy>=s.y-.02)){if(s.y-m.y<.22&&m.vy<=0){m.y=s.y}else{if(ox<s.x0)m.x=s.x0-W.hw;else if(ox>s.x1)m.x=s.x1+W.hw;m.vx=0}}
    const was=m.on;m.on=null;const y0=Math.max(oy,m.y);m.y+=was&&m.vy<=0?0:m.vy*dt;
    if(m.vy<=0){let best=null;const top=(q,y)=>{if(m.y<=y+.012&&y0>=y-.09&&(!best||y>best.y))best={q,y}};
      for(const s of this.solids)if(m.x+W.hw*.8>s.x0&&m.x-W.hw*.8<s.x1)top(s,s.y);
      for(const f of this.thin)if(Math.abs(m.x-f.x)<f.w/2+W.hw*.6)top(f,f.y+Math.max(0,f.dy||0));
      for(const f of this.foes)if(f.k==='robo'&&Math.abs(m.x-f.x)<.72)top(f,f.y+.36);
      if(best){m.y=best.q.k&&best.q.k!=='robo'?best.q.y:best.y;
        if(best.q.k==='cushion'){m.vy=W.bounce;m.spring=true;m.jumped=true;m.air=.2;m.flaps=1;m.flew=false;best.q.sq=1;this.ev.push(['bounce'])}
        else{if(!was)this.ev.push(['land',-m.vy]);m.on=best.q;m.vy=0;m.jumped=false;m.flew=false;this.combo=0;if(best.q.k==='robo'&&!best.q.ride){best.q.ride=true;this.ev.push(['ride'])}
          if(!best.q.k&&best.q.x1-best.q.x0>1.6)this.safe={x:clamp(m.x,best.q.x0+.7,best.q.x1-.7),y:best.y}}}}
    if(m.on&&was===null)m.air=0;
    if(m.y<W.dead&&!this.end){this.ev.push(['drop']);this.lose('fall');if(!this.end){m.carry=1.1;m.on=null;if(this.vac)this.vac.x=Math.min(this.vac.x,this.safe.x-6.5)}}
    // --- 拾う
    const cy=m.y+.35,near=(q,r)=>Math.hypot(q.x-m.x,q.y-cy)<r;
    this.seeds=this.seeds.filter(s=>{if(Math.abs(s.x-m.x)>3)return true;if(!near(s,.55)&&Math.hypot(s.x-this.pal.x,s.y-this.pal.y-.35)>p.reach*.6)return true;this.count++;this.score+=W.pt.seed;this.ev.push(['seed',s.x,s.y]);if(this.count%W.heal===0){if(m.hp<m.max)m.hp++;else this.gain(500,m.x,m.y+1);this.ev.push(['heal'])}return false});
    for(const f of this.feathers)if(!f.got&&near(f,.65)){f.got=true;this.got.push(f.i);this.gain(W.pt.feather,f.x,f.y);this.ev.push(['feather',f.x,f.y])}
    this.leaves=this.leaves.filter(s=>{if(!near(s,.6))return true;this.leaf=2;this.ev.push(['leaf',s.x,s.y]);return false});
    this.ears=this.ears.filter(s=>{if(!near(s,.7))return true;this.shine=W.shine;this.ev.push(['shine',s.x,s.y]);return false});
    for(const d of this.dishes)if(!d.on&&Math.abs(d.x-m.x)<.7&&m.y<d.y+1.4){d.on=true;this.reached=d.i;if(m.hp<m.max)m.hp++;this.ev.push(['dish',d.x,d.y]);this.save={x:d.x,y:d.y,i:d.i,score:this.score,count:this.count,got:[...this.got],t:this.t}}
    if(m.x>this.goal&&m.on&&!this.end){this.end=3.2;this.win=true;this.bonus={hp:m.hp*500,time:Math.max(0,Math.round(W.par[this.n]-this.t))*20};this.score+=this.bonus.hp+this.bonus.time;this.vac&&(this.vac.stop=true);this.ev.push(['win'])}
    this.chaseStep(dt);this.follow(dt);this.foesStep(dt)}
  // もう1匹は、少し前の足あとをたどる
  follow(dt){const m=this.me,q=this.pal;this.trail.push([this.t,m.x,m.y,m.on?1:0]);while(this.trail.length>2&&this.trail[1][0]<this.t-.3)this.trail.shift();const [,x,y,g]=this.trail[0],tx=g&&Math.abs(m.vx)<.4&&m.on?m.x-m.dir*.62:x-m.dir*.25,k=1-Math.exp(-14*dt),ox=q.x;q.x+=clamp(tx-q.x,-9*dt,9*dt);
    if(m.carry>0){q.x=m.x;q.y=m.y+.55;q.air=1;return}q.y+=(y-q.y)*k;q.air=g?0:1;if(Math.abs(q.x-ox)>.4*dt)q.dir=Math.sign(q.x-ox)}
  foesStep(dt){const m=this.me,W=WALK;
    for(const f of this.foes){if(Math.abs(f.x-m.x)>15&&f.k!=='peg')continue;f.t+=dt;
      if(f.k==='dust'){f.x+=f.v*1.15*dt;if(f.x<f.x0+.35){f.x=f.x0+.35;f.v=1}if(f.x>f.x1-.35){f.x=f.x1-.35;f.v=-1}this.touch(f,.36,.62)}
      if(f.k==='robo'){const see=Math.abs(m.y-f.y)<.8&&Math.abs(m.x-f.x)<5.5&&(m.x-f.x)*f.v>0&&m.on&&m.on!==f,v=f.ride?2.3:see?3.1:1.4;f.see=see&&!f.ride;const ox=f.x;f.x+=f.v*v*dt;if(f.x<f.x0+.7){f.x=f.x0+.7;f.v=1}if(f.x>f.x1-.7){f.x=f.x1-.7;f.v=-1}f.dx=f.x-ox;f.y=f.y0;
        if(m.on===f){m.x+=f.dx;m.y=f.y+.36}else{f.ride=false;if(m.y<f.y+.24&&m.y+W.hh>f.y&&Math.abs(m.x-f.x)<.66+W.hw&&(m.vy<=0||this.shine>0)){if(this.shine>0){this.beat(f);continue}const d=Math.sign(m.x-f.x)||1;this.hurt('robo',d);if(f.v===d)f.v=-d}}}
      if(f.k==='peg'){const T=2.5,u=(f.t%T)/T;f.y=u<.72?f.y0+(f.h+2.6)*Math.sin(u/.72*Math.PI):f.y0-1;f.up=u<.36;if(Math.hypot(f.x-m.x,f.y-m.y-.32)<.52){if(this.shine>0)this.beat(f);else this.hurt('peg',Math.sign(m.x-f.x)||-1)}}
      if(f.k==='crow'){f.c+=dt;if(f.st===0){f.y=f.y0+Math.sin(f.t*2)*.12;if(m.x>f.x-5&&m.x<f.x+3&&!this.end){f.st=1;f.c=0;this.ev.push(['caw'])}}
        else if(f.st===1){if(f.c>.75){f.st=2;f.c=0;f.ax=f.x;f.ay=f.y;f.tx=m.x+m.vx*.3;f.ty=Math.max(m.y+.25,-1);f.dir=Math.sign(f.tx-f.x)||-1;f.L=Math.max(2.2,Math.abs(f.tx-f.x))}}
        else{const u=f.c/.85;f.x=f.ax+f.dir*f.L*u;f.y=f.ty+(f.ay-f.ty)*(u-1)*(u-1)*(u>1?.8:1);if(u>3.2)f.gone=true}
        if(f.st)this.touch(f,.42,.5)}}
    this.foes=this.foes.filter(f=>!f.gone)}
  // 金の煮干しで光っている間は、ふれた相手が消える
  beat(f){f.gone=true;this.combo++;this.ev.push(['stomp',f.k,f.x,f.y,this.combo]);this.gain(WALK.pt[f.k]*Math.min(8,2**(this.combo-1)),f.x,f.y+.6)}
  // 上から踏めば消え、横から当たれば痛い
  touch(f,r,h){const m=this.me;if(f.gone||m.carry>0||this.end||Math.abs(m.x-f.x)>r+WALK.hw||m.y>f.y+h||m.y+WALK.hh<f.y)return;if(this.shine>0)return this.beat(f);
    if(m.vy<-.5&&m.y>f.y+h*.3){f.gone=true;m.vy=this.key.j?11:WALK.stomp;m.spring=true;m.flaps=1;m.flew=false;m.wing=this.p.wing;m.air=.21;this.combo++;this.ev.push(['stomp',f.k,f.x,f.y,this.combo]);this.gain(WALK.pt[f.k]*Math.min(8,2**(this.combo-1)),f.x,f.y+.6)}
    else this.hurt(f.k,Math.sign(m.x-f.x)||-1)}
  // 最後の追いかけっこ：掃除機が後ろから迫る
  chaseStep(dt){const m=this.me;if(this.chase&&!this.vac&&m.x>this.chase){this.vac={x:m.x-9,y:m.y+1};this.ev.push(['chase'])}const v=this.vac;if(!v)return;
    if(v.stop){v.x-=dt*1.2;return}v.x+=(v.x<m.x-8?5:3.05)*dt;v.y+=(Math.max(.4,m.y+.6)-v.y)*(1-Math.exp(-2*dt));if(m.x-v.x<4.2&&!this.end)m.x-=.7*dt;if(m.x-v.x<1.5&&!this.end){this.hurt('vac',1);v.x-=3.6}}
}
