/* 音。録音素材は使わず、すべてWeb Audioでその場で合成する。曲も新しく作ったもの。
   使い方: sfx('名前') で効果音、sfx(鳴き方, 鳥) で鳴き声。曲と、続けて鳴る音（風、掃除機）は soundTick() が場面から決める。 */
const f0=m=>440*Math.pow(2,(m-69)/12);
class Synth{
  constructor(ctx){this.c=ctx;const c=ctx,g=v=>{const q=c.createGain();q.gain.value=v;return q};
    const lim=c.createDynamicsCompressor();lim.threshold.value=-10;lim.ratio.value=12;lim.attack.value=.003;lim.release.value=.18;
    this.master=g(2);this.se=g(.7);this.bgm=g(.4);this.se.connect(this.master);this.bgm.connect(this.master);this.master.connect(lim);const soft=c.createWaveShaper(),cv=new Float32Array(1025);for(let i=0;i<1025;i++){const x=i/512-1;cv[i]=Math.tanh(x*1.25)*.9}soft.curve=cv;lim.connect(soft);soft.connect(c.destination);
    // 部屋の響き
    const n=c.sampleRate*1.1|0,ir=c.createBuffer(2,n,c.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)}
    this.room=c.createConvolver();this.room.buffer=ir;const wet=g(.16);this.wetIn=g(1);this.wetIn.connect(this.room);this.room.connect(wet);wet.connect(this.master);
    const m=c.sampleRate*2,nb=this.noiseBuf=c.createBuffer(1,m,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<m;i++)d[i]=Math.random()*2-1;
    this.last={};this.loops={}}
  env(t,a,peak,d,to=this.se,wet=0){const g=this.c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(to);if(wet){const w=this.c.createGain();w.gain.value=wet*(to.gain?.value??1);g.connect(w);w.connect(this.wetIn)}return g}
  // 高さが動く音。fs=[[秒,Hz],…]
  tone(t,fs,peak,{type='sine',a=.005,d=.1,to,wet=0,vib=0,vr=0}={}){const o=this.c.createOscillator();o.type=type;o.frequency.setValueAtTime(fs[0][1],t);for(const [s,f] of fs.slice(1))o.frequency.exponentialRampToValueAtTime(f,t+s);
    if(vib){const l=this.c.createOscillator(),q=this.c.createGain();l.frequency.value=vr;q.gain.value=vib;l.connect(q);q.connect(o.frequency);l.start(t);l.stop(t+a+d+.05)}
    o.connect(this.env(t,a,peak,d,to,wet));o.start(t);o.stop(t+a+d+.05)}
  noise(t,f,q,peak,{a=.004,d=.08,type='bandpass',f2,wet=0,to=this.se}={}){const s=this.c.createBufferSource(),b=this.c.createBiquadFilter();s.buffer=this.noiseBuf;s.loop=true;b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+a+d);b.Q.value=q;s.connect(b);b.connect(this.env(t,a,peak,d,to,wet));s.start(t,Math.random()*1.5);s.stop(t+a+d+.05)}
  // 猫の声1つ。のこぎり波（声帯）を、口の開きに合わせて動く2つの山（口の中の響き）に通す。
  // fs=[[秒,高さHz],…]、m=[閉じた口,開いた口,終わり]の1つ目の山Hz。黒の猫は低く、少しやわらかい声にする
  cry(t,k,fs,d,v=1,{m=[420,1050,600],a=.045,vib=0,vr=0,breath=.1}={}){const c=this.c,p=(k==='kuro'?.8:1)*(.97+Math.random()*.06),q=k==='kuro'?.92:1,pk=.3*v*(k==='kuro'?.9:1),g=c.createGain(),w0=c.createGain(),src=c.createGain(),end=t+a+d+.05;
    // 声は、しばらく伸ばしてから消す
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+a);g.gain.linearRampToValueAtTime(pk*.75,t+a+d*.55);g.gain.exponentialRampToValueAtTime(.0004,t+a+d);g.connect(this.se);w0.gain.value=.3*this.se.gain.value;g.connect(w0);w0.connect(this.wetIn);
    for(const [ty,mul,amp] of [['sawtooth',1,.6],['triangle',1,.5],['sawtooth',2.004,.12]]){const o=c.createOscillator(),e=c.createGain();o.type=ty;o.frequency.setValueAtTime(fs[0][1]*p*mul,t);for(const [s,f] of fs.slice(1))o.frequency.exponentialRampToValueAtTime(f*p*mul,t+s);e.gain.value=amp;
      if(vib){const l=c.createOscillator(),w=c.createGain();l.frequency.value=vr;w.gain.value=vib*mul;l.connect(w);w.connect(o.frequency);l.start(t);l.stop(end)}o.connect(e);e.connect(src);o.start(t);o.stop(end)}
    const T=a+d;for(const [mul,Q,amp] of [[1,3.2,1],[2.35,5,.55],[3.6,6,.2]]){const b=c.createBiquadFilter(),e=c.createGain();b.type='bandpass';b.Q.value=Q;b.frequency.setValueAtTime(m[0]*mul*q,t);b.frequency.linearRampToValueAtTime(m[1]*mul*q,t+T*.38);b.frequency.linearRampToValueAtTime(m[2]*mul*q,t+T);e.gain.value=amp*1.5;src.connect(b);b.connect(e);e.connect(g)}
    if(breath)this.noise(t,m[1]*2.2,1.2,breath*.12*v,{a:a*1.5,d:d*.6})}
  // ゴロゴロ。約25回/秒の細かい脈。吸う息と吐く息で、高さと強さを変える。スマートフォンでも聞こえるよう中音も混ぜる
  purr(t,k,d,v=1){const c=this.c,h=k==='kuro'?22:26,g=this.env(t,.12,.5*v,d,this.se);for(const [f,Q,amp] of [[210,1.1,1],[520,1.4,.55]]){const n=c.createBufferSource(),b=c.createBiquadFilter(),am=c.createGain(),l=c.createOscillator(),w=c.createGain();n.buffer=this.noiseBuf;n.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=Q;am.gain.value=.42;l.type='sawtooth';l.frequency.setValueAtTime(h,t);l.frequency.setValueAtTime(h*.86,t+d*.5);w.gain.value=.42;l.connect(w);w.connect(am.gain);n.connect(b);b.connect(am);const e=c.createGain();e.gain.value=amp;am.connect(e);e.connect(g);n.start(t,Math.random());l.start(t);n.stop(t+d+.2);l.stop(t+d+.2)}}
  play(n,k,t=this.c.currentTime+.01){const F=FX[n];if(!F||t-(this.last[n+k]??-9)<(F.gap??.03))return;this.last[n+k]=t;F(this,t,k)}
  // 曲の1音。オルゴール、つまびき、低音、和音
  note(t,m,inst,v=1){const f=f0(m),to=this.bgm;
    if(inst==='box'){this.tone(t,[[0,f]],.2*v,{d:1.5,to,wet:.6});this.tone(t,[[0,f*4.02]],.035*v,{d:.35,to})}
    if(inst==='pluck'){this.tone(t,[[0,f]],.2*v,{type:'triangle',d:.28,to,wet:.3});this.tone(t,[[0,f*2]],.05*v,{d:.12,to})}
    if(inst==='flute'){this.tone(t,[[0,f]],.17*v,{type:'triangle',a:.03,d:.42,to,wet:.5,vib:f*.006,vr:5.5})}
    if(inst==='bass')this.tone(t,[[0,f]],.3*v,{type:'triangle',d:.3,to});
    if(inst==='pad'){this.tone(t,[[0,f]],.055*v,{a:.35,d:2.2,to,wet:.6});this.tone(t,[[0,f*1.004]],.04*v,{type:'triangle',a:.35,d:2,to})}}
  // 鳴り続ける音。強さ0で止まる
  loop(n,v){let l=this.loops[n];if(!l){if(!v)return;const c=this.c,g=c.createGain();g.gain.value=0;g.connect(this.se);const s=c.createBufferSource(),b=c.createBiquadFilter();s.buffer=this.noiseBuf;s.loop=true;s.connect(b);b.connect(g);s.start();
      if(n==='wind'){b.type='bandpass';b.frequency.value=520;b.Q.value=.9;const o=c.createOscillator(),q=c.createGain();o.frequency.value=.7;q.gain.value=220;o.connect(q);q.connect(b.frequency);o.start()}
      else if(HISS[n]){[b.type,b.frequency.value,b.Q.value]=HISS[n];const o=c.createOscillator(),q=c.createGain();o.frequency.value=HISS[n][3];q.gain.value=b.frequency.value*.35;o.connect(q);q.connect(b.frequency);o.start()}
      else{b.type='lowpass';b.frequency.value=n==='vac'?700:2400;b.Q.value=n==='vac'?1:3;if(n==='vac')for(const [f,a] of [[92,.35],[184.6,.16],[371,.06]]){const o=c.createOscillator(),q=c.createGain();o.type='sawtooth';o.frequency.value=f;q.gain.value=a;o.connect(q);q.connect(b);o.start()}}
      l=this.loops[n]={g,v:0}}
    if(l.v!==v){l.v=v;l.g.gain.setTargetAtTime(v,this.c.currentTime,.18)}}
}
const mel=(s,t,ns,st,v=.16)=>ns.forEach((m,i)=>m&&s.tone(t+i*st,[[0,f0(m)]],v,{type:'triangle',d:.34,wet:.6}));
const HISS={sweep:['bandpass',3300,.8,2.6],wipe:['bandpass',1150,1.6,3.4],pour:['highpass',2300,.7,7]};   // ほうき、布、猫砂の音
const FX={
  // --- 鳴き声（k=どちらの猫か）
  nya:(s,t,k)=>s.cry(t,k,[[0,560],[.09,760],[.24,700],[.42,470]],.4),                                      // ニャー
  mi:(s,t,k)=>s.cry(t,k,[[0,820],[.06,1020],[.17,860]],.16,.7,{m:[600,900,700],a:.025}),                    // ミッ
  nyaon:(s,t,k)=>s.cry(t,k,[[0,500],[.12,720],[.42,690],[.8,380]],.78,1,{m:[380,1150,430],vib:9,vr:6}),      // ニャーオン（呼び鳴き）
  goro:Object.assign((s,t,k)=>{s.purr(t,k,.75);s.purr(t+.85,k,.75,.85)},{gap:1.2}),                         // ゴロゴロ
  unya:(s,t,k)=>s.cry(t,k,[[0,480],[.08,640],[.16,520],[.3,600]],.3,.65,{m:[380,760,520],vib:55,vr:24}),     // クルルッ、ウニャ
  sing:(s,t,k)=>s.cry(t,k,[[0,640],[.07,900],[.2,760]],.18,.5,{m:[500,1000,700],a:.02}),
  // --- 動き
  flap:(s,t)=>{for(let i=0;i<5;i++)s.noise(t+i*.052,620-i*30,.9,.5*(1-i*.13),{a:.012,d:.035})},
  hop:(s,t)=>{s.noise(t,1500,2,.09,{d:.025});s.tone(t,[[0,330],[.03,210]],.05,{d:.035})},
  land:(s,t)=>{s.noise(t,900,1.5,.13,{d:.035});s.tone(t,[[0,230],[.05,150]],.11,{d:.06})},
  preen:(s,t)=>{for(let i=0;i<5;i++)s.noise(t+i*.11+Math.random()*.03,4200,1,.07,{a:.015,d:.04})},
  shake:(s,t)=>{for(let i=0;i<9;i++)s.noise(t+i*.036,1500,.7,.24*(1-i*.08),{a:.008,d:.026})},
  peck:(s,t)=>{for(let i=0;i<3;i++){const q=t+i*.13+Math.random()*.03;s.noise(q,3300+Math.random()*900,3,.16,{d:.02});s.tone(q,[[0,1300],[.015,800]],.045,{d:.02})}},
  drink:(s,t)=>s.tone(t,[[0,650],[.05,1150]],.08,{d:.06}),
  jump:(s,t)=>{s.noise(t,700,.9,.16,{a:.01,d:.07});s.tone(t,[[0,190],[.07,330]],.05,{d:.07})},
  lick:(s,t)=>{for(let i=0;i<4;i++)s.noise(t+i*.17+Math.random()*.03,2500,1.3,.06,{a:.03,d:.06,f2:3400})},
  scratch:(s,t)=>{for(let i=0;i<5;i++)s.noise(t+i*.15,1700+(i%2)*500,1.5,.26,{a:.03,d:.08,f2:2600})},                 // 爪とぎ
  yawn:(s,t,k)=>s.cry(t,k,[[0,520],[.2,690],[.7,330]],.65,.32,{m:[420,1250,420],a:.16,breath:.8}),
  brush:Object.assign((s,t)=>s.noise(t,3000,.8,.17,{a:.07,d:.24,f2:4300}),{gap:.12}),
  splash:(s,t)=>{s.noise(t,1700,.6,.2,{a:.01,d:.24,f2:700,wet:.2});for(let i=0;i<4;i++){const f=600+Math.random()*900;s.tone(t+.04+Math.random()*.2,[[0,f],[.05,f*1.7]],.05,{d:.05})}},
  put:(s,t)=>{s.tone(t,[[0,520],[.06,390]],.12,{d:.12,wet:.3});s.noise(t,2500,1.5,.06,{d:.04})},
  tap:(s,t)=>s.tone(t,[[0,880],[.03,700]],.07,{d:.05}),
  drop:(s,t)=>s.noise(t,1900,2,.05,{d:.03}),
  plop:(s,t)=>{s.noise(t,1300,1.6,.08,{d:.03});s.tone(t,[[0,310],[.03,190]],.04,{d:.035})},
  slide:(s,t)=>{s.noise(t,480,.8,.3,{a:.25,d:1.4,f2:330});s.noise(t,2100,1.4,.06,{a:.2,d:1.2})},
  clank:(s,t)=>{for(const [f,v] of [[1240,.07],[1870,.05],[2930,.035]])s.tone(t,[[0,f]],v,{d:.32,wet:.5});s.noise(t,2600,1,.12,{d:.04})},
  spray:(s,t)=>{s.noise(t,5200,.6,.22,{a:.02,d:.3});s.noise(t,700,2,.08,{d:.04})},
  shine:(s,t)=>mel(s,t,[91,96,100],.07,.08),
  bond:(s,t)=>mel(s,t,[72,76,79,84],.11,.13),
  // --- ミニゲームの共通
  meet:(s,t)=>mel(s,t,[79,84],.08,.1),
  warn:(s,t)=>{for(let i=0;i<2;i++)s.tone(t+i*.14,[[0,1050]],.08,{type:'triangle',d:.09})},
  thud:(s,t)=>{s.tone(t,[[0,190],[.09,85]],.26,{d:.13});s.noise(t,700,1,.12,{d:.05})},
  clear:(s,t)=>mel(s,t,[72,76,79,0,77,81,84,0,88],.095),
  over:(s,t)=>mel(s,t,[79,76,72,0,67],.17,.13),
  // --- 夢の冒険
  shot:Object.assign((s,t)=>s.tone(t,[[0,1250],[.04,760]],.04,{type:'triangle',d:.04}),{gap:.11}),
  wave:(s,t,k)=>FX.sing(s,t,k),
  dust:Object.assign((s,t)=>{s.noise(t,850,.8,.2,{d:.1,f2:350});s.tone(t,[[0,420],[.07,700]],.07,{d:.07})},{gap:.05}),
  pop:(s,t)=>{s.noise(t,1100,.7,.3,{d:.22,f2:260,wet:.3});s.tone(t,[[0,300],[.2,90]],.2,{type:'triangle',d:.2})},
  hit:Object.assign((s,t)=>s.noise(t,2600,2,.2,{d:.025}),{gap:.07}),
  weak:Object.assign((s,t)=>s.tone(t,[[0,980],[.05,1500]],.07,{type:'triangle',d:.06}),{gap:.09}),
  hurt:(s,t,k)=>{s.cry(t,k,[[0,980],[.2,430]],.24,.9,{m:[700,1200,500],a:.015});s.tone(t,[[0,260],[.22,80]],.24,{type:'triangle',d:.24});s.noise(t,800,.8,.16,{d:.12})},
  shield:(s,t)=>{s.noise(t,3000,1.2,.14,{d:.12,f2:1200});mel(s,t,[88,83],.05,.09)},
  seed:(s,t)=>mel(s,t,[84,91],.06,.12),
  power:(s,t)=>mel(s,t,[72,79,84,88,91],.055,.13),
  caw:(s,t)=>{for(let i=0;i<2;i++){s.tone(t+i*.3,[[0,560],[.06,690],[.24,430]],.1,{type:'sawtooth',a:.02,d:.22,vib:70,vr:62});s.noise(t+i*.3,1300,2,.1,{a:.02,d:.2})}},
  clack:(s,t)=>{s.noise(t,2100,5,.18,{d:.03});s.tone(t,[[0,760],[.02,520]],.08,{d:.03})},
  rescue:(s,t)=>mel(s,t,[67,72,76,79,84,88],.09,.15),
  alarm:(s,t)=>{for(let i=0;i<3;i++)s.tone(t+i*.42,[[0,220],[.3,330]],.12,{type:'sawtooth',a:.05,d:.3})},
  suck:(s,t)=>s.tone(t,[[0,180],[.8,760]],.12,{type:'sawtooth',a:.2,d:.7}),
  // --- 夢のさんぽ道
  leap:(s,t,k)=>{s.noise(t,900,.9,.2,{a:.01,d:.07});s.tone(t,[[0,240],[.08,430]],.06,{type:'triangle',d:.08})},
  boing:(s,t)=>{s.tone(t,[[0,170],[.1,420],[.3,300]],.2,{type:'triangle',d:.32,vib:30,vr:17});s.noise(t,500,1,.1,{d:.08})},
  stomp:(s,t)=>{s.noise(t,620,.8,.3,{d:.13,f2:240});s.tone(t,[[0,250],[.05,130],[.14,360]],.16,{type:'triangle',d:.14})},
  nib:Object.assign((s,t)=>{s.noise(t,3600,3,.1,{d:.02});s.tone(t,[[0,f0(86+[0,2,4,7,9][s.nib=((s.nib??-1)+1)%5])]],.07,{type:'triangle',d:.12,wet:.4})},{gap:.045}),
  heal:(s,t)=>mel(s,t,[76,81,84],.07,.13),
  plume:(s,t)=>mel(s,t,[81,85,88,93,97],.075,.12),
  shine:(s,t)=>mel(s,t,[69,76,81,85,88,93],.06,.13),
  fadeout:(s,t)=>mel(s,t,[88,85,81],.12,.09),
  leafy:(s,t)=>{s.noise(t,3400,1,.12,{a:.02,d:.14});mel(s,t+.05,[79,86],.07,.1)},
  dish:(s,t)=>{FX.splash(s,t);mel(s,t+.12,[74,78,81],.09,.11)},
  fallin:(s,t,k)=>{s.tone(t,[[0,900],[.5,240]],.1,{type:'triangle',d:.5});s.cry(t,k,[[0,900],[.35,420]],.36,.7,{m:[600,1150,450]})},
  rideon:(s,t)=>mel(s,t,[88,0,88,93],.055,.08),
  home:(s,t)=>{mel(s,t,[69,73,76,81,0,78,81,85,0,83,81,0,88],.13,.15);FX.nya(s,t+1.8,'cha');FX.nya(s,t+2.15,'kuro')},
  // --- コインと猫レース
  coin:(s,t)=>{for(const [d,f] of [[0,1976],[.07,2637]])s.tone(t+d,[[0,f]],.09,{type:'triangle',d:.22,wet:.3})},
  fanfare:(s,t)=>{for(const [d,m,l] of [[0,72,.14],[.16,72,.1],[.32,77,.3],[.68,76,.12],[.84,77,.12],[1,81,.3],[1.36,79,.12],[1.52,81,.12],[1.68,84,.5]]){s.tone(t+d,[[0,f0(m)]],.07,{type:'sawtooth',a:.012,d:l,wet:.4});s.tone(t+d,[[0,f0(m-5)]],.04,{type:'triangle',a:.012,d:l,wet:.4})}},
  start:(s,t)=>{s.noise(t,1900,1,.4,{a:.001,d:.06});s.tone(t,[[0,520],[.05,240]],.16,{type:'square',d:.05});FX.flap(s,t+.05)},
  // --- ねこグランプリ
  tick:Object.assign((s,t)=>{s.tone(t,[[0,1500],[.015,1100]],.05,{type:'triangle',d:.03})},{gap:.05}),
  shutter:(s,t)=>{s.noise(t,4200,1.2,.42,{a:.001,d:.022});s.tone(t,[[0,900],[.012,420]],.13,{type:'square',d:.018});s.noise(t+.062,3000,1.1,.34,{a:.001,d:.035});s.tone(t+.062,[[0,520],[.02,260]],.1,{type:'square',d:.025})},
  patter:Object.assign((s,t)=>{s.noise(t,2300+Math.random()*700,3,.13,{a:.002,d:.018});s.tone(t,[[0,420],[.012,280]],.05,{d:.02})},{gap:.05}),
  pickup:(s,t)=>mel(s,t,[79,86],.06,.13),
  good:(s,t)=>mel(s,t,[84,88],.07,.12),
  perfect:(s,t)=>{mel(s,t,[84,88,91,96],.055,.14);s.noise(t+.05,7000,.8,.05,{a:.05,d:.5,wet:.4})},
  miss:(s,t)=>{s.tone(t,[[0,300],[.16,190]],.15,{type:'triangle',d:.17});s.tone(t+.15,[[0,240],[.2,140]],.15,{type:'triangle',d:.22})},
  right:(s,t)=>mel(s,t,[76,79,84,0,88],.075,.16),
  wrong:(s,t)=>mel(s,t,[67,66,65,0,60],.13,.15),
  clue:(s,t)=>mel(s,t,[74,81,80,86],.09,.12),
  drum:(s,t)=>{for(let i=0;i<14;i++)s.noise(t+i*.045,420+i*12,1.2,.12+.012*i,{a:.003,d:.035})},
  swish:Object.assign((s,t)=>s.noise(t,900,1,.16,{a:.05,d:.13,f2:1900}),{gap:.06}),
  fit:(s,t)=>{s.tone(t,[[0,1700],[.03,1200]],.12,{d:.05});mel(s,t+.05,[84,91],.06,.12)},
  click:(s,t)=>{s.noise(t,2600,3,.25,{a:.001,d:.018});s.tone(t,[[0,700],[.01,400]],.09,{type:'square',d:.015})},
  beat:(s,t)=>{for(const [d,v] of [[0,.5],[.17,.34]])s.tone(t+d,[[0,92],[.09,46]],v,{d:.16})},                      // ゴール前の鼓動
  boom:(s,t)=>{s.tone(t,[[0,130],[.35,38]],.5,{d:.6,wet:.3});s.noise(t,900,.6,.22,{d:.35,f2:200,wet:.4})},
  whoosh:(s,t)=>s.noise(t,500,.9,.24,{a:.12,d:.22,f2:2400,wet:.2}),
  cheer:(s,t)=>{s.noise(t,1500,.5,.16,{a:.25,d:1.6,wet:.5});for(let i=0;i<6;i++)s.cry(t+.1+Math.random()*1.2,i%2?'kuro':'cha',[[0,560],[.09,780],[.3,500]],.28,.35)},
  count:Object.assign((s,t)=>s.tone(t,[[0,1250],[.02,1500]],.05,{type:'triangle',d:.035}),{gap:.045}),
  solve:(s,t)=>mel(s,t,[74,78,81,0,79,83,86,0,85,81,85,0,86,0,90],.1,.16),
  win:(s,t)=>{FX.pop(s,t);s.tone(t+.1,[[0,240],[1.3,42]],.2,{type:'sawtooth',d:1.3});mel(s,t+1.1,[72,0,76,79,84,0,79,84,88,0,0,91],.11,.17)}
};
/* 曲。1つの数字が8分音符1つの音の高さ（MIDI番号）、0は休み。c=1小節ごとの和音（低音, 和音…）、rest=くり返しの間の静けさ（秒） */
const SONGS={
  cage:{bpm:72,v:.8,lead:'box',rest:14,m:[77,0,0,81,84,0,0,0, 82,0,79,0,74,0,0,0, 76,0,0,79,82,0,81,0, 77,0,0,0,0,0,0,0, 81,0,0,84,89,0,0,0, 86,0,82,0,79,0,0,0, 84,0,0,82,79,0,76,0, 77,0,0,0,72,0,0,0],
    c:[[53,60,69],[58,62,70],[48,64,70],[53,60,69],[57,64,72],[58,65,74],[48,64,70],[53,60,69]]},
  night:{bpm:54,v:.55,lead:'box',rest:20,m:[72,0,0,0,69,0,0,0, 65,0,67,0,69,0,0,0, 70,0,0,0,67,0,0,0, 65,0,0,0,0,0,0,0],c:[[53,60,69],[50,57,65],[46,58,67],[53,60,65]]},
  dream:{bpm:136,v:.8,lead:'flute',arp:true,m:[78,0,0,81,0,0,83,0, 81,0,0,0,78,0,76,0, 74,0,0,78,0,0,81,0, 76,0,0,0,0,0,0,0, 78,0,0,81,0,0,86,0, 85,0,83,0,81,0,0,0, 83,0,81,0,78,0,74,0, 76,0,0,0,73,0,0,0, 79,0,0,78,0,0,74,0, 71,0,74,0,79,0,0,0, 78,0,0,76,0,0,74,0, 73,0,76,0,81,0,0,0, 83,0,0,81,0,0,78,0, 76,0,78,0,74,0,0,0, 76,0,0,0,78,0,0,0, 74,0,0,0,0,0,0,0],
    c:[[47,62,66],[50,62,69],[43,62,67],[45,61,64],[47,62,66],[42,61,66],[43,62,67],[45,61,64],[43,62,67],[43,59,67],[50,62,66],[45,61,64],[47,62,66],[43,62,67],[45,61,64],[50,62,66]]},
  walk:{bpm:126,v:.8,lead:'pluck',m:[81,0,0,76,78,0,81,0, 83,0,81,78,76,0,0,0, 74,0,0,78,81,0,78,0, 76,0,0,0,0,0,73,74, 76,0,0,73,69,0,73,0, 74,0,78,0,83,0,81,0, 80,0,76,0,78,0,80,0, 81,0,0,0,0,0,0,0, 85,0,0,83,81,0,78,0, 81,0,78,0,74,0,0,0, 76,0,78,76,73,0,69,0, 71,0,0,0,76,0,0,0, 85,0,83,81,78,0,81,0, 83,0,0,81,78,0,74,0, 76,0,80,0,83,0,80,0, 81,0,0,0,69,0,0,0],
    c:[[45,61,64],[50,62,66],[47,62,66],[52,59,64],[45,61,64],[50,62,66],[52,59,64],[45,61,64],[42,61,66],[50,62,66],[45,61,64],[52,59,68],[42,61,66],[50,62,66],[52,59,68],[45,61,64]]},
  bean:{bpm:132,v:.8,lead:'pluck',m:[79,0,84,0,83,81,79,0, 76,0,79,0,72,0,0,0, 77,0,81,0,79,77,76,0, 74,0,0,0,0,0,74,76, 77,0,76,77,81,0,77,0, 79,0,84,0,88,0,84,0, 86,0,83,0,79,0,81,83, 84,0,0,0,79,0,0,0, 81,0,84,81,77,0,81,0, 79,0,84,79,76,0,79,0, 78,0,81,0,86,0,84,81, 83,0,79,0,0,0,79,81, 82,0,81,79,77,0,74,0, 81,0,79,77,76,0,72,0, 74,0,77,0,81,0,83,0, 84,0,79,0,84,0,0,0],
    c:[[48,64,67],[48,60,64],[53,60,65],[43,59,62],[53,57,60],[48,60,64],[43,59,65],[48,60,64],[53,60,65],[48,60,64],[50,60,66],[43,59,62],[46,58,62],[45,57,60],[43,59,65],[48,60,64]]},
  prix:{bpm:138,v:.8,lead:'pluck',m:[84,0,81,84,86,0,84,0, 81,0,77,0,79,81,0,0, 82,0,79,82,84,0,82,0, 79,0,76,0,72,0,0,0, 81,0,81,82,84,0,89,0, 88,0,86,0,84,0,81,0, 82,0,81,79,77,0,79,0, 77,0,0,0,72,0,74,76, 77,0,0,81,84,0,81,0, 86,0,84,0,81,0,0,0, 82,0,0,86,89,0,86,0, 88,0,86,0,84,0,0,0, 89,0,88,86,84,0,81,0, 82,0,84,86,79,0,0,0, 81,0,84,0,82,0,79,0, 77,0,77,0,77,0,0,0],
    c:[[53,60,65],[50,57,65],[46,58,65],[48,58,64],[53,60,65],[45,60,64],[46,58,62],[48,58,64],[53,60,65],[50,57,65],[43,58,65],[48,58,64],[50,57,65],[43,58,62],[48,58,64],[53,60,65]]},
  wheel:{bpm:112,v:.65,lead:'pluck',m:[77,0,81,0,84,0,81,0, 82,0,86,0,89,0,0,0, 79,0,82,0,86,0,82,0, 84,0,88,0,84,0,0,0],c:[[53,60,65],[46,58,65],[43,58,62],[48,58,64]]},
  final:{bpm:160,v:.8,lead:'flute',arp:true,m:[74,0,74,77,0,74,80,79, 77,0,74,0,72,0,73,0, 74,0,74,77,0,81,80,0, 79,0,77,0,76,0,73,0, 82,0,82,81,0,77,79,0, 81,0,77,0,74,0,0,0, 79,0,77,76,0,73,76,0, 74,0,0,0,69,0,73,0],
    c:[[38,57,62],[38,57,65],[41,57,65],[45,57,61],[46,58,65],[38,57,62],[43,58,62],[45,57,61]]},
  race:{bpm:176,v:.75,lead:'pluck',m:[79,0,79,79,76,0,79,0, 84,0,84,84,79,0,0,0, 81,0,81,81,77,0,81,0, 79,0,76,0,74,0,0,0, 79,0,79,79,76,0,79,0, 84,0,86,0,88,0,84,0, 86,0,84,0,83,0,81,0, 79,0,81,0,83,0,0,0, 81,0,84,0,89,0,88,0, 86,0,84,0,81,0,0,0, 79,0,84,0,88,0,86,0, 84,0,79,0,76,0,0,0, 77,0,81,0,84,0,81,0, 79,0,84,0,88,0,84,0, 86,0,86,83,79,0,83,0, 84,0,0,0,84,0,0,0],
    c:[[48,60,64],[48,60,67],[53,60,65],[43,59,62],[48,60,64],[45,60,64],[50,60,66],[43,59,65],[53,60,65],[50,57,65],[48,64,67],[45,60,64],[50,57,65],[48,60,64],[43,59,65],[48,60,64]]},
  fever:{bpm:168,v:.8,lead:'flute',arp:true,m:[84,0,88,91,0,88,84,0, 86,0,89,93,0,89,86,0, 88,0,91,96,0,91,88,0, 86,83,79,83,86,0,91,0, 89,0,93,89,84,0,89,0, 88,0,91,88,84,0,88,0, 86,0,89,86,83,0,86,0, 84,0,88,0,96,0,0,0],
    c:[[48,60,64],[53,60,65],[48,64,67],[43,59,62],[53,57,60],[48,60,64],[43,59,65],[48,60,64]]},
  boss:{bpm:152,v:.8,lead:'flute',arp:true,m:[76,0,76,79,0,76,82,81, 79,0,76,0,74,0,75,0, 76,0,76,79,0,83,82,0, 81,0,79,0,78,0,75,0, 84,0,84,83,0,79,81,0, 83,0,79,0,76,0,0,0, 81,0,79,78,0,75,78,0, 76,0,0,0,71,0,75,0],
    c:[[40,59,64],[40,59,67],[43,59,67],[47,57,63],[36,60,67],[40,59,64],[45,60,64],[47,57,63]]}
};
class Player{
  constructor(s){this.s=s;this.n=null}
  set(n){if(n===this.n)return;this.n=n;this.i=0;this.t=this.s.c.currentTime+(n==='boss'?.3:.7)}
  tick(ahead=.35){const g=SONGS[this.n];if(!g)return;const now=this.s.c.currentTime,st=30/g.bpm;if(this.t<now-.5)this.t=now+.05;
    while(this.t<now+ahead){const i=this.i,b=i%8,c=g.c[(i>>3)%g.c.length],m=g.m[i],t=this.t,s=this.s;if(m)s.note(t,m,g.lead,g.v);
      if(g.lead==='box'){if(b===0)for(const q of c)s.note(t,q,'pad',g.v)}
      else if(g.arp){s.note(t,[c[0]+12,c[1],c[2],c[1]+12,c[2],c[1],c[2],c[1]+12][b],'pluck',.32*g.v);if(b===0||b===3||b===6)s.note(t,c[0],'bass',.75*g.v)}
      else{if(b===0||b===4)s.note(t,c[0]+(b?7:0),'bass',.7*g.v);if(b===2||b===6)for(const q of c.slice(1))s.note(t,q,'pluck',.3*g.v)}
      this.t+=st;if(++this.i>=g.m.length){this.i=0;this.t+=g.rest||0}}}
}
/* ---- ゲームとのつなぎ ---- */
const SKEY='neko-ikusei-sound',snd={on:true,se:70,bgm:40,s:null,p:null};       // 端末ごとの好みなので、セーブデータとは分けて残す
try{const d=JSON.parse(localStorage.getItem(SKEY));if(d){snd.on=d.on!==false;for(const k of ['se','bgm'])if(Number.isFinite(d[k]))snd[k]=clamp(d[k],0,100)}}catch{}
function soundLevel(){if(snd.s){const t=snd.s.c.currentTime;snd.s.master.gain.setTargetAtTime(snd.on?2:0,t,.03);snd.s.se.gain.setTargetAtTime(Math.pow(snd.se/100,1.5)*1.2,t,.03);snd.s.bgm.gain.setTargetAtTime(Math.pow(snd.bgm/100,1.5)*1.2,t,.03)}}
function soundSave(){try{localStorage.setItem(SKEY,JSON.stringify({on:snd.on,se:snd.se,bgm:snd.bgm}))}catch{}soundLevel()}
// ブラウザは、画面を操作するまで音を出せない。さらにiPhoneでは、ほかの画面から戻ると音の装置が止まったままになることがある。
// 止まった装置を再開させようとせず、画面を離れたら捨てて、戻って触ったときに作り直す
const awake=()=>!!snd.s&&snd.s.c.state==='running'&&!snd.stuck;
function soundDrop(){const s=snd.s;snd.s=snd.p=null;snd.stuck=false;if(s)try{s.c.close().catch(()=>{})}catch{}}
function soundWake(){if(!snd.on||document.hidden)return;const now=performance.now();
  try{if(awake())return;
    if(snd.s&&(snd.stuck||snd.s.c.state==='closed'||now-snd.tried>600))soundDrop();       // 前の操作で再開できなかった装置は捨てる
    if(!snd.s){const X=window.AudioContext||window.webkitAudioContext;if(!X)return;const c=new X();c.onstatechange=()=>window.soundUI?.();snd.s=new Synth(c);snd.p=new Player(snd.s);snd.tried=now;snd.ct=-1;snd.at=now;soundLevel()}
    if(snd.s.c.state!=='running')snd.s.c.resume().catch(()=>{})}
  catch(e){console.warn('音を使えません',e)}}
for(const e of ['pointerup','touchend','keydown','click'])addEventListener(e,soundWake,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)soundDrop();else soundBack()});
addEventListener('pagehide',soundDrop);addEventListener('pageshow',e=>{if(e.persisted)soundBack()});
// 戻った直後に鳴らせるブラウザなら、触らなくても続きが鳴る
function soundBack(){if(snd.tried)soundWake();window.soundUI?.()}
function sfx(n,k){if(snd.on&&awake())snd.s.play(n,k)}
// 鼻先を動かしながら鳴く
function voice(k,n){sfx(n,k);const w=B[k].want;w.gape=n==='goro'?0:n==='mi'?.45:.85;timers.push({t:clock+(n==='nyaon'?.6:n==='mi'?.14:.3),f:()=>{w.gape=0}})}
function soundTick(){const s=snd.s;if(!s||!snd.on||s.c.state!=='running')return;
  // 「動作中」のはずなのに時計が進まないときは、固まったとみなす
  const now=performance.now();if(s.c.currentTime!==snd.ct){snd.ct=s.c.currentTime;snd.at=now;if(snd.stuck){snd.stuck=false;window.soundUI?.()}}else if(now-snd.at>1500&&!snd.stuck){snd.stuck=true;window.soundUI?.()}if(snd.stuck)return;
  const d=dream&&!dream.stop?dream.rule:null,b=d?.boss&&d.boss.hp>0?d.boss:null;
  const wk=walk&&!walk.stop?walk.rule:null;const bn=bean&&!bean.stop?bean.rule:null;const tn=tant&&!tant.stop?tant:null;snd.p.set(race?race.st==='gate'?null:race.st==='run'?race.fin&&race.fin.cut!=='charge'?null:'race':'wheel':film?film.idle?'prix':null:tant?!tn||tn.hush?null:tn.show?'wheel':tn.final?'final':'prix':bean?!bn||bn.end>0?null:bn.fever>0?'fever':'bean':walk?!wk||wk.end>0?null:wk.shine>0?'fever':wk.vac?'boss':'walk':dream?!d||d.end>0?null:b?'boss':'dream':isNight()?'night':'cage');snd.p.tick();
  s.loop('vac',b||wk?.vac&&!wk.vac.stop?.16:0);s.loop('air',b?.st==='suck'?.1:0);s.loop('sweep',cl?.sweep?.34:0);s.loop('wipe',cl?.wipe?cl.wipe*.3:0);s.loop('pour',cl?.pour?.2:0)}
