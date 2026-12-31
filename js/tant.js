/* ミニゲーム集「ねこグランプリ」の規則。画面とは切り離してあり、単独で試せる（見た目は tant-view.js、各ゲームは tant-games.js、劇場とルーレットは show.js、オープニング映像は film.js）
   ルーレットで選んだ短いゲームを6回遊び、合計点を競う。一度遊んだゲームはルーレットから外れ、最終戦だけ得点が2倍になる。
   d は難しさで、0がいちばん易しく1がいちばん難しい。r は 0〜1 の乱数を返す関数。 */
const TANT={
  rounds:6, base:500, speed:500, part:300, last:2,                    // 回数、成功の点、残り時間の点（最大）、失敗でもできた分だけもらえる点（最大）、最終戦の倍率
  // コース。d=難しさの範囲で、回が進むほど難しくなる
  courses:[{name:'ふつう',d:[.28,.58]},{name:'むずかしい',d:[.52,.84]},{name:'達人',d:[.78,1.06]},{name:'記録会',rec:true}],
  looks:['morning','morning','noon','noon','night','night'],           // 回ごとの舞台（おやつキャッチと同じ物を使う）
  medal:[[5200,'金賞'],[3900,'銀賞'],[2600,'銅賞'],[0,'参加賞']], keep:5,   // 賞に必要な合計点（満点は7000点）、残す記録の数
  // 記録会の10枚。[走る速さ, すき間の幅]。猫の背の高さが1。許される誤差は「幅÷2÷速さ」秒で、0.12秒から0.014秒まで狭まる
  rec:[[5.8,1.4],[6.2,1.15],[6.6,.96],[7,.82],[7.4,.69],[7.8,.58],[8.2,.49],[8.6,.41],[9,.34],[9.4,.27]],
  miss:200                                                            // 写らなかった写真は、この誤差（ミリ秒）として平均に入れる
};
const roundD=(c,i)=>mixN(c.d[0],c.d[1],i/(TANT.rounds-1));
const roundPts=(r,left,i)=>Math.round((r.ok?r.pts??TANT.base+TANT.speed*left:TANT.part*clamp(r.part||0))/10)*10*(i===TANT.rounds-1?TANT.last:1);
const medalOf=p=>TANT.medal.findIndex(m=>p>=m[0]);
const TGAMES=['shut','egg','count','nest','eat','odd','nap'];
const tr=(r,a,b)=>a+r()*(b-a),ti=(r,a,b)=>Math.floor(tr(r,a,b+1)),tpick=(r,a)=>a[Math.floor(r()*a.length)],tmix=(r,a)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// ルーレットに残っているゲーム
const wheelLeft=done=>TGAMES.filter(g=>!done.includes(g));
// ルーレットの減速。押したときの角度 a と速さ v から、T 秒で止まる。n 等分の境目では止めない。{to:止まる角度, i:選ばれた番号}
function wheelStop(a,v,T,n){let to=a+v*T/2;const w=2*Math.PI/n,f=((to%w)+w)%w,m=w*.09;if(f<m)to+=m-f;if(f>w-m)to-=f-(w-m);return{to,i:((Math.floor(to/w)%n)+n)%n}}

/* ---- シャッター ----
   走る道すじは、中央(x=0)を通る瞬間を0秒として逆向きに組み立てる。p=[[速さ, 進む長さ], [0, 止まる秒数], …]。最後の要素はどこまでも続く。
   位置が時刻の式で決まるので、画面の描画間隔より細かく誤差を測れる */
function pathX(p,s){if(s>=0)return s*p[0][0];let x=0,t=-s;for(let i=0;i<p.length;i++){const [v,d]=p[i],T=v?d/v:d;if(i===p.length-1||t<=T)return x-(v?v*t:0);x-=v?d:0;t-=T}return x}
function pathT(p,x){let at=0,t=0;for(let i=0;i<p.length;i++){const [v,d]=p[i];if(!v){t+=d;continue}if(i===p.length-1||at+d>=x)return -(t+(x-at)/v);at+=d;t+=d/v}return -t}   // 左へ x だけ手前にいる時刻
const shotTol=(v,w)=>w/2/v*1000;                                      // 許される誤差（ミリ秒）
function judgeShot(e,v,w){const x=Math.abs(e)*v/1000,a=Math.abs(e);return{e,ok:x<=w/2+1e-9,part:x<w/2+.34,rank:x>w/2+1e-9?x<w/2+.34?'はしだけ写りました':'写っていません':a<5?'決定的瞬間':a<15?'お見事':a<35?'すばらしい':a<70?'いい写真':'写りました',pts:x<=w/2+1e-9?Math.max(60,Math.round(500-a*4)):0}}
const secs=e=>(Math.round(Math.abs(e)/10)/100).toFixed(2);           // 0.01秒きざみの表示
const early=e=>Math.abs(e)<5?'ぴったり':e<0?'早い':'遅い';
const recMean=l=>l.length?l.reduce((s,q)=>s+(q.ok?Math.abs(q.e):Math.max(TANT.miss,q.e===null?0:Math.min(500,Math.abs(q.e)))),0)/l.length:0;
function shutSet(r,d,i){const v=5+2.6*d+tr(r,-.4,.4)+i*.25,w=mixN(1.45,.5,d)*(1-.08*i);return{v,w,cover:mixN(.7,1.9,d),dir:r()<.5?1:-1,who:(i+(r()<.5?1:0))%2?'kuro':'cha',path:[[v,99]]}}

/* ---- お皿のかけら ---- 形は、中心から外周までの距離を EN 方向ぶん並べた物で表す */
const EN=96;
function shard(c){const R=new Array(EN),n=c.length,P=c.map(([a,q])=>[a,q*Math.cos(a/EN*2*Math.PI),q*Math.sin(a/EN*2*Math.PI)]);
  for(let k=0;k<n;k++){const A=P[k],B=P[(k+1)%n],m=(B[0]-A[0]+EN)%EN||EN;for(let i=0;i<m;i++){const h=(A[0]+i)/EN*2*Math.PI,ux=Math.cos(h),uy=Math.sin(h),dx=B[1]-A[1],dy=B[2]-A[2],q=ux*dy-uy*dx;R[(A[0]+i)%EN]=i?(A[1]*dy-A[2]*dx)/q:Math.hypot(A[1],A[2])}}return R}
function apart(A,B,turn){let best=9;for(let s=0;s<(turn?EN:1);s++){let d=0;for(let i=0;i<EN;i++)d+=Math.abs(A[i]-B[(i+s)%EN]);best=Math.min(best,d/EN)}return best}
function eggSet(r,d){const turn=d>.3,K=d<.5?8:10,st=EN/K,newC=()=>{let hi=r()<.5;return Array.from({length:K},(_,i)=>{hi=r()<.72?!hi:hi;return[Math.round(i*st+tr(r,-.22,.22)*st+EN)%EN,hi?tr(r,.56,.7):tr(r,.33,.45)]})},C=newC(),right=shard(C),all=[right],need=mixN(.075,.036,d);
  let n=0;while(all.length<4&&n++<400){let c;const m=r();if(d<.2||n>300)c=newC();else if(d>.45&&m<.25)c=C.map(([a,q])=>[(EN-a)%EN,q]).reverse();
    else{c=C.map(q=>q.slice());for(const i of tmix(r,[...c.keys()]).slice(0,d<.45?3:2))c[i][1]=c[i][1]>.5?tr(r,.33,.43):tr(r,.57,.7)}
    const R=shard(c);if(R.every(Number.isFinite)&&all.every(q=>apart(q,R,turn)>need))all.push(R)}
  const o=tmix(r,[0,1,2,3].slice(0,all.length));return{hole:right,parts:o.map(i=>({R:all[i],rot:turn?tr(r,.5,5.8):0,ok:i===0})),answer:o.indexOf(0),look:ti(r,0,3)}}

/* ---- 何匹のこった ---- ev=[{t, k:どちらの猫か, in:入るか, s:左右}] */
function countSet(r,d){const n=Math.round(mixN(5,12,d)),gap=mixN(1.02,.52,d),ev=[],now={cha:0,kuro:0};let t=.4;
  for(let i=0;i<n;i++){const tot=now.cha+now.kuro,can=['cha','kuro'].filter(k=>now[k]>0),out=tot>0&&(tot>=7||i>1&&r()<.42),k=out?tpick(r,can):r()<.5?'cha':'kuro';now[k]+=out?-1:1;ev.push({t,k,in:!out,s:r()<.5?-1:1});t+=d>.45&&r()<.3?gap*.38:gap*tr(r,.85,1.2)}
  const ask=d>.5?tpick(r,['cha','kuro','all']):'all',ans=ask==='all'?now.cha+now.kuro:now[ask],lo=Math.max(0,ans-ti(r,0,3));return{ev,end:t+.7,fly:mixN(1.05,.75,d),ask,ans,now,opts:[0,1,2,3].map(i=>lo+i)}}

/* ---- 箱シャッフル ---- at[k]=その子がいる箱の番号、steps=[[場所a, 場所b, 見せかけか],…]を順に入れ替える */
function nestSet(r,d){const n=d<.35?3:d<.75?4:5,steps=[],m=Math.round(mixN(5,11,d)),two=d>.5,start=tmix(r,[...Array(n).keys()]).slice(0,2),slot=[...Array(n).keys()];let last='';
  for(let i=0;i<m;i++){let a,b;do{a=ti(r,0,n-1);b=ti(r,0,n-1)}while(a===b||[a,b].sort().join()===last);last=[a,b].sort().join();const fake=d>.4&&r()<.14;steps.push([a,b,fake]);if(!fake)[slot[a],slot[b]]=[slot[b],slot[a]]}
  const ask=two?tpick(r,['cha','kuro']):'kuro',at={kuro:start[0],...(two?{cha:start[1]}:{})};return{n,at,steps,sec:mixN(.62,.27,d),ask,ans:slot.indexOf(at[ask]),slot}}

/* ---- 煮干しの早食い ---- 左右の親指で1匹ずつ。×の札が出ている間は食べてはいけない */
class EatRule{constructor(r,d){this.r=r;this.d=d;this.T=11;this.t=0;this.need=Math.round(mixN(22,34,d));this.b={};for(const [k,o] of [['cha',0],['kuro',1.7]])this.b[k]={n:0,stun:0,bad:0,warn:0,next:d>.25?2.2+o+r()*1.2:99};this.ev=[]}
  tap(k){const b=this.b[k];if(b.stun>0||b.n>=this.need)return;if(b.bad>0){b.stun=.9;b.n=Math.max(0,b.n-2);this.ev.push(['bad',k]);return}b.n++;this.ev.push([b.n>=this.need?'full':'eat',k])}
  step(dt){this.t+=dt;for(const k in this.b){const b=this.b[k];b.stun=Math.max(0,b.stun-dt);b.bad=Math.max(0,b.bad-dt);if(b.warn>0){b.warn-=dt;if(b.warn<=0){b.warn=0;b.bad=mixN(.8,1.05,this.d)}}if((b.next-=dt)<=0&&b.n<this.need){b.warn=.3;b.next=tr(this.r,3.2,4.6);this.ev.push(['warn',k])}}}
  get win(){return this.b.cha.n>=this.need&&this.b.kuro.n>=this.need}}

/* ---- ちがう子さがし ---- lv=選ばれ始める難しさ */
// ちがい方の一覧。lv〜hi は出てくる難しさの範囲。ちがいの強さは amt（1がいちばん目立つ）で、難しいほど小さくなる
const ODD=[{k:'sleep',lv:0,hi:.5,t:'目を閉じている'},{k:'other',lv:0,hi:.6,t:'逆にかたむいている'},{k:'beak',lv:.2,hi:.75,t:'鼻先が黄色い'},{k:'gape',lv:.25,hi:1,t:'口を開けている'},{k:'fluff',lv:.3,hi:1,t:'ふくらんでいる'},{k:'small',lv:.35,hi:1,t:'少し小さい'},{k:'cap',lv:.4,hi:1,t:'頭の色がちがう'},{k:'late',lv:.45,hi:1,t:'動きが遅れている'}],ODDS=3;
function oddSet(r,d,used=[]){d=Math.min(1,d);const l=ODD.filter(o=>o.lv<=d+.05&&o.hi>=d&&!used.includes(o.k)),o=tpick(r,l),[c,w]=d<.4?[6,3]:d<.6?[7,3]:d<.8?[7,4]:[8,4];return{kind:o.k,text:o.t,amt:mixN(1,.7,clamp((d-.28)/.72)),cols:c,rows:w,n:c*w,ans:ti(r,0,c*w-1),who:r()<.5?'cha':'kuro'}}

/* ---- いっしょにおやすみ ---- 目を閉じている時間帯を並べる。両方が閉じている間だけが正解 */
function napSet(r,d){const L={cha:[],kuro:[]},len=mixN(.95,.46,d);let t=1,first=true,dry=0;while(t<26){const both=dry>=2||!first&&r()<.45;first=false;
    if(both){dry=0;const a=tr(r,-.22,.22);L.cha.push([t+Math.max(0,a),t+Math.max(0,a)+len+tr(r,0,.2)]);L.kuro.push([t+Math.max(0,-a),t+Math.max(0,-a)+len+tr(r,0,.2)])}
    else{dry++;const k=r()<.5?'cha':'kuro',o=k==='cha'?'kuro':'cha',c=len*tr(r,.6,1);L[k].push([t,t+c]);if(r()<.4+d*.4)L[o].push([t+c+.12,t+c+.12+len*.6])}
    t+=len*1.7+tr(r,.35,.8)}
  return{L,T:17,need:d<.4?2:3}}
const napShut=(l,t)=>l.some(([a,b])=>t>=a&&t<b);
const napOk=(s,t)=>['cha','kuro'].every(k=>s.L[k].some(([a,b])=>t>=a+.03&&t<b+.14));   // 開き始めた直後までは正解にする
