/* 「夢のさんぽ道」の見た目と進行。規則とステージの表は walk.js */
let walk=null,WS=null;
// ステージごとの空、光、遠くの景色、足場の色
const LOOK={
  book:{sky:[[0,'#7fa9cf'],[.45,'#c4d9dc'],[.72,'#f6e3bf'],[1,'#f3cd98']],far:['#a9b8bd','#8b9f9a'],c:['#8f2f35','#2f5673','#3f6b4d','#b0803a','#5d3f63','#a34f2c','#33475a','#7d6a45'],up:'#5b7f4a'},
  towel:{sky:[[0,'#3f8fcd'],[.5,'#93cbe6'],[.8,'#dff1ee'],[1,'#f7f3df']],far:['#9cc3b0','#74a587'],c:['#f1ece2','#8fc0d6','#f0c25d','#e8958f','#a6c9a0','#d9d3ea','#ffffff','#7ea6c9'],up:'#6b9a58'},
  tin:{sky:[[0,'#121a38'],[.5,'#27315c'],[.8,'#4d4a72'],[1,'#7d5f6b']],far:['#33406f','#1c2346'],c:['#a5333b','#2f6f7a','#d2a748','#55704b','#c9c3b6','#7b4a3a','#39507e','#b8653a'],up:'#4e6b46'}};
SKY.book={sun:'#fff0d8',i:1.6,room:'#ffffff',ex:1,env:1};SKY.towel={sun:'#fffaf0',i:1.75,room:'#ffffff',ex:1,env:1.05};SKY.tin={sun:'#ffd9a6',i:1.35,room:'#ffffff',ex:1,env:.55};
// 角の丸い箱。角の丸みは、箱の大きさによらず同じにする
function rbox(w,h,d,r){const g=new THREE.BoxGeometry(1,1,1,5,5,5),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,H=[w/2,h/2,d/2];r=Math.min(r,...H.map(q=>q*.98));
  for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],f=[n.getX(i),n.getY(i),n.getZ(i)];const q=v.map((t,a)=>{const s=Math.round((t+.5)*5),e=[-H[a],-H[a]+r*.42,-H[a]+r,H[a]-r,H[a]-r*.42,H[a]];return e[s]});
    const c=q.map((t,a)=>clamp(t,-H[a]+r,H[a]-r)),o=q.map((t,a)=>t-c[a]),l=Math.hypot(...o)||1;q.forEach((t,a)=>q[a]=c[a]+o[a]/l*r);p.setXYZ(i,...q);n.setXYZ(i,o[0]/l,o[1]/l,o[2]/l);
    uv.setXY(i,Math.abs(f[0])>.5?q[2]:q[0],Math.abs(f[1])>.5?q[2]:q[1])}
  return g}
// 同じ材質の形をひとつにまとめ、描く回数を減らす
class Pile{constructor(){this.b={}}
  add(k,g,x,y,z,col,ry=0,rz=0){const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0,ry,rz)).setPosition(x,y,z),key=k+'|'+Math.floor(x/14),b=this.b[key]||(this.b[key]={k,P:[],N:[],U:[],K:[],I:[]}),o=b.P.length/3,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=lin(col),v=V(0,0,0);
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);b.P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).transformDirection(m);b.N.push(v.x,v.y,v.z);b.U.push((u?u.getX(i):0)+x*.37,(u?u.getY(i):0)+y*.61);b.K.push(c.r,c.g,c.b)}
    for(let i=0;i<g.index.count;i++)b.I.push(g.index.getX(i)+o);g.dispose()}
  build(mat,to){for(const b of Object.values(this.b)){const g=new THREE.BufferGeometry();for(const [k,a,s] of [['position',b.P,3],['normal',b.N,3],['uv',b.U,2],['color',b.K,3]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,s));g.setIndex(b.I);const q=new THREE.Mesh(g,mat[b.k]);q.castShadow=q.receiveShadow=true;to.add(q)}}}
// どのステージでも使う物は、初めて入るときに一度だけ作る
function buildWalk(){if(!DS){DS=buildDream();DS.g.visible=false}
  const g=new THREE.Group();g.visible=false;scene.add(g);const std=(c,o={})=>new THREE.MeshPhysicalMaterial({color:lin(c),roughness:.6,...o}),mesh=(geo,m,to=g,x=0,y=0,z=0)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;to.add(q);return q};
  const weave=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#e9e9e9';c.fillRect(0,0,w,h);for(let i=0;i<w;i+=4)for(let j=0;j<h;j+=4){const v=200+Math.random()*50|0;c.fillStyle=`rgb(${v},${v},${v})`;c.fillRect(i,j,(i+j)%8?3:4,(i+j)%8?4:3)}},[1.6,1.6]);
  const terry=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#d8d8d8';c.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const v=170+Math.random()*85|0;c.strokeStyle=`rgb(${v},${v},${v})`;c.lineWidth=1.4;const x=Math.random()*w,y=Math.random()*h;c.beginPath();c.arc(x,y,1.6+Math.random()*1.4,0,4.5);c.stroke()}},[1.3,1.3]);
  const page=canvasTex(64,256,(c,w,h)=>{c.fillStyle='#f3e8cf';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=2){c.fillStyle=`rgba(120,90,50,${.05+Math.random()*.28})`;c.fillRect(0,y,w,1)}},[.6,2.2]);
  const paint=canvasTex(256,256,(c,w,h)=>{c.fillStyle='#ececec';c.fillRect(0,0,w,h);for(let i=0;i<260;i++){c.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'120,110,100'},${Math.random()*.09})`;c.beginPath();c.ellipse(Math.random()*w,Math.random()*h,4+Math.random()*30,1+Math.random()*4,Math.random()*3,0,7);c.fill()}},[.5,.5]);
  const wood=WOOD('#ffffff','#7a5a3c',[.45,.45]),straw=canvasTex(256,256,(c,w,h)=>{c.fillStyle='#a87c40';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){const x=Math.random()*w,y=Math.random()*h,a=(Math.random()-.5)*.9+(i%3?0:1.5);c.strokeStyle=['#d9b66c','#c39a52','#8c6430','#ead091','#6f4c22'][i%5];c.lineWidth=1.5+Math.random()*2.4;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*44,y+Math.sin(a)*14);c.stroke()}},[2,2]);
  const vc={color:0xffffff,vertexColors:true},pm=o=>new THREE.MeshPhysicalMaterial({...vc,...o});
  const mat={cover:pm({map:weave,bumpMap:weave,bumpScale:.006,roughness:.72}),page:pm({map:page,roughness:.95}),gold:pm({metalness:.75,roughness:.32}),towel:pm({map:terry,bumpMap:terry,bumpScale:.02,roughness:1}),tin:pm({map:paint,metalness:.35,roughness:.34,clearcoat:.7,clearcoatRoughness:.25}),wood:pm({map:wood,roughness:.62}),plain:pm({roughness:.7})};
  // 薄い足場の部品
  const barkT=WOOD('#8d6a48','#3d2917',[1.2,.6]),bark=std('#ffffff',{map:barkT,bumpMap:barkT,bumpScale:.03,roughness:.9}),leafM=std('#6d9c4a',{roughness:.6,side:THREE.DoubleSide}),leafG=new THREE.PlaneGeometry(.3,.15,4,2);{const p=leafG.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/.15,y=p.getY(i);p.setY(i,y*(1-x*x*.96));p.setZ(i,-Math.abs(y)*.4+.03*x*x)}leafG.translate(.15,0,0);leafG.computeVertexNormals()}
  const cushG=sculpt((x,y,z)=>{const q=Math.pow(Math.pow(Math.abs(x/.72),2.6)+Math.pow(Math.abs(z/.62),2.6),1/2.6);return ell(x,y,z,[0,0,0],[.74,.19*(1.15-.55*q*q),.64])*.7},[-.85,-.3,-.75],[.85,.3,.75],.045);{const p=cushG.attributes.position,u=[];for(let i=0;i<p.count;i++)u.push(p.getX(i),p.getZ(i));cushG.setAttribute('uv',new THREE.Float32BufferAttribute(u,2))}
  // 相手と道具
  const robos=[0,1,2,3].map(()=>{const r=new THREE.Group();r.visible=false;g.add(r);const body=std('#e9e7e2',{roughness:.28,clearcoat:.8}),dark=std('#33343c',{roughness:.4}),lat=(pts,m)=>mesh(new THREE.LatheGeometry(pts.map(([a,b])=>new THREE.Vector2(a,b)),40),m,r);
    lat([[0,.05],[.62,.05],[.68,.09],[.7,.17],[.68,.25],[.63,.3]],dark);lat([[.64,.29],[.6,.34],[.5,.355],[0,.36]],body);const ring=lat([[.2,.361],[.22,.372],[.25,.372],[.27,.361]],std('#b9b6ae',{metalness:.7,roughness:.3}));
    const tower=mesh(new THREE.CylinderGeometry(.12,.13,.035,28),dark,r,.0,.375,-.3),lamp=new THREE.MeshBasicMaterial({color:0x7be08a,toneMapped:false}),eye=[-1,1].map(s=>{const e=mesh(new THREE.SphereGeometry(.055,14,10),lamp,r,.66,.19,s*.18);e.castShadow=false;return e});
    const br=new THREE.Group();br.position.set(.5,.04,.42);r.add(br);for(let i=0;i<3;i++){const b=mesh(new THREE.BoxGeometry(.3,.012,.02),std('#8a8a90'),br);b.rotation.y=i*2.094;b.geometry=b.geometry.clone();b.geometry.translate(.15,0,0)}return{r,lamp,br}});
  const dishW=std('#f7f4ee',{roughness:.18,clearcoat:1}),waterM=std('#9fd3e2',{roughness:.04,transparent:true,opacity:.78,clearcoat:1}),dishes=[0,1,2].map(()=>{const d=new THREE.Group();g.add(d);mesh(new THREE.LatheGeometry([[0,.02],[.42,.02],[.5,.05],[.62,.26],[.66,.29],[.63,.3],[.56,.25],[.46,.09],[0,.08]].map(a=>new THREE.Vector2(...a)),48),dishW,d);const w=mesh(new THREE.CircleGeometry(.575,40),waterM.clone(),d,0,.235,0);w.rotation.x=-Math.PI/2;w.castShadow=false;return{d,w}});
  const featM=new THREE.MeshPhysicalMaterial({color:lin('#f4a3b1'),roughness:.38,clearcoat:.5,emissive:lin('#d76a80'),emissiveIntensity:.4}),pawG=fuse(pawParts(.85)),feats=[0,1,2].map(()=>{const f=new THREE.Group();g.add(f);mesh(pawG,featM,f,0,.4,0);return f});
  const glowT=canvasTex(64,64,(c)=>{const q=c.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,246,214,.95)');q.addColorStop(.35,'rgba(255,236,180,.35)');q.addColorStop(1,'rgba(255,230,170,0)');c.fillStyle=q;c.fillRect(0,0,64,64)}),glow=new Swarm(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:glowT,transparent:true,depthWrite:false,toneMapped:false}),28,g);
  const greens=[0,1].map(()=>{const l=C.leaf?.clone?.()||new THREE.Group(),q=new THREE.Group();for(let i=0;i<7;i++){const a=mesh(leafG,leafM,q);a.scale.setScalar(1.7);a.rotation.set(0,i*.9,.95+.2*Math.sin(i*5),'YXZ')}g.add(q);return q});
  // 金の煮干し。粒を房の形に並べる
  const fishG=fuse(fishParts(1.15)),fishM=std('#f7c640',{metalness:.35,roughness:.25,clearcoat:1,side:THREE.DoubleSide,emissive:lin('#d98a10'),emissiveIntensity:.6}),ears=[0,1].map(()=>{const q=new THREE.Group();q.visible=false;g.add(q);mesh(fishG,fishM,q,0,.1,0);return q});
  const seed=new Swarm(new THREE.SphereGeometry(.085,14,10),std('#f0c65a',{roughness:.3,clearcoat:.7,emissive:lin('#b87a18'),emissiveIntensity:.35}),60,g);seed.m.castShadow=true;
  const leaf=new THREE.Group();g.add(leaf);for(let i=0;i<2;i++){const h=new THREE.Group();leaf.add(h);const l=mesh(leafG,leafM,h,.5,0,0);l.scale.setScalar(1.3);l.rotation.z=1.2}
  // 巣。わらを編んだつぼ形で、中に2匹が入る
  const nest=new THREE.Group();g.add(nest);{const ng=sculpt((x,y,z)=>{const o=ell(x,y,z,[0,1,0],[1.35,1.05,1.05]),i=ell(x,y,z,[0,1.02,.1],[1.14,.86,.9]),hole=ell(x,y,z,[0,1.12,1],[.98,.66,.75]);return Math.max(o+.018*Math.sin(y*30+Math.sin(x*9)*1.3),-i,-hole)},[-1.5,-.2,-1.25],[1.5,2.2,1.25],.062),p=ng.attributes.position,u=[];for(let i=0;i<p.count;i++)u.push(Math.atan2(p.getX(i),p.getZ(i))*1.1,p.getY(i)*1.1);ng.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));mesh(ng,std('#ffffff',{map:straw,bumpMap:straw,bumpScale:.05,roughness:.95,side:THREE.DoubleSide}),nest);
    const sg=new THREE.CylinderGeometry(.012,.008,1,5),sm=std('#d8b267',{roughness:.9});for(let i=0;i<90;i++){const a=Math.random()*6.28,b=Math.random()*2.4-.6,s=mesh(sg,sm,nest,Math.cos(a)*1.3*Math.cos(b*.8),1+Math.sin(b)*1.02,Math.sin(a)*1.0*Math.cos(b*.8));s.scale.y=.4+Math.random()*.7;s.rotation.set(Math.random()*3,Math.random()*3,1.2+Math.random()*.7);if(Math.abs(s.position.x)<.9&&s.position.z>.3&&s.position.y>.45&&s.position.y<1.8)s.visible=false}}
  const sky=mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({toneMapped:false,depthWrite:false}));sky.renderOrder=-9;sky.castShadow=false;
  const far=[0,1].map(i=>{const m=mesh(new THREE.PlaneGeometry(90,i?34:44),new THREE.MeshBasicMaterial({toneMapped:false,transparent:true,depthWrite:false}),g,0,0,i?-11:-17);m.renderOrder=-7+i;m.castShadow=m.receiveShadow=false;return m});
  const wisp=new Swarm(new THREE.PlaneGeometry(.17,1),new THREE.MeshBasicMaterial({map:glowT,transparent:true,opacity:1,depthWrite:false,toneMapped:false}),60,g);
  g.traverse(o=>{const m=o.material;if(m&&'envMapIntensity'in m&&!mats.has(m)){m.userData.e=m.envMapIntensity;mats.add(m)}});envNow=-1;
  return{g,mat,bark,leafM,leafG,cushG,mesh,std,robos,dishes,feats,featM,glow,greens,ears,seed,leaf,nest,sky,far,wisp,tex:{},stage:null,movers:[]}}
// 遠くの景色。小さく描いて引き伸ばし、ぼけた背景にする
function farTex(look,i){const W=WS;return W.tex[look+i]||=canvasTex(512,128,(c,w,h)=>{const L=LOOK[look],s=document.createElement('canvas');s.width=170;s.height=43;const q=s.getContext('2d');q.fillStyle=L.far[i];let a=3+i*8;const rn=()=>(a=(a*7919+13)%10007)/10007;
    if(look==='book')for(let x=0;x<170;){const k=6+rn()*13,t=10+rn()*(i?17:23);q.fillStyle=L.far[i];for(let y=43-t;y<43;y+=4)q.fillRect(x+rn()*2,y,k-rn()*2,3.6);x+=k+rn()*(i?10:4)}
    if(look==='towel'){for(let x=0;x<170;x++){const y=(i?25:17)+Math.sin(x*6.283/170*2)*4+Math.sin(x*6.283/170*5+1)*2.4;q.fillRect(x,y,1.2,43)}if(i){q.fillStyle='#ffffffcc';for(let x=4;x<165;x+=11+rn()*9){q.globalAlpha=.55;q.fillStyle=['#fff','#f3cf83','#eda79f','#a5cde0'][rn()*4|0];q.fillRect(x,16+rn()*2,5+rn()*4,8+rn()*4)}q.globalAlpha=1;q.fillStyle='#ffffff88';q.fillRect(0,15.5,170,.8)}}
    if(look==='tin'){if(!i){q.fillStyle='#e9d9a2';q.globalAlpha=.9;q.beginPath();q.arc(128,9,5,0,7);q.fill();q.globalAlpha=1;q.fillStyle=L.far[0]}for(let x=0;x<170;){const k=7+rn()*12,t=9+rn()*(i?12:19);q.fillRect(x,43-t,k,t);if(rn()<.5)q.fillRect(x+k*.3,43-t-3,k*.4,3);x+=k+rn()*5}if(i)for(let j=0;j<9;j++){q.fillStyle='#ffc873';q.globalAlpha=.65;q.fillRect(rn()*165,30+rn()*9,2,2.4)}q.globalAlpha=1}
    c.imageSmoothingQuality='high';c.globalAlpha=.34;for(const [x,y] of [[0,0],[3,0],[-3,0],[0,2],[0,-2]])for(const o of [-w,0,w])c.drawImage(s,x+o,y,w,h)},[1,1])}
// 1ステージ分の足場を組み立てる。前のステージの物は片づける
function dressWalk(u,look){const W=WS,L=LOOK[look];if(W.stage){W.stage.traverse(o=>{if(o.isMesh&&o.geometry!==W.leafG&&o.geometry!==W.cushG)o.geometry.dispose()});W.g.remove(W.stage)}
  const g=W.stage=new THREE.Group(),P=new Pile();W.g.add(g);W.movers=[];let sd=11+u.n*97;const R1=()=>(sd=(sd*16807)%2147483647)/2147483647,rr=(a,b)=>a+R1()*(b-a),pk=a=>a[R1()*a.length|0],D=2.5,zc=-.35,front=zc+D/2;
  const split=(x0,x1,a,b)=>{const o=[];let x=x0;while(x<x1-.01){let w=rr(a,b);if(x1-x-w<a*.7)w=x1-x;o.push([x,Math.min(x1,x+w)]);x+=w}return o};
  const LOW=-8.5;
  for(const s of u.solids){let y=s.y,row=0,last='';while(y>LOW){
      const inset=row?rr(0,.16):0,x0=s.x0+inset,x1=s.x1-(row?rr(0,.16):0);
      if(look==='book'){const h=rr(.5,.86);for(const [a,b] of split(x0,x1,2.3,4.2)){let c=pk(L.c);if(c===last)c=pk(L.c);last=c;const w=b-a-.02,x=(a+b)/2,zo=row?rr(-.1,.06):0,yc=y-h/2;
          if(R1()<.62||!row&&R1()<.3){P.add('cover',rbox(w,h,D,.1),x,yc,zc+zo,c);const f=front+zo+.004;for(const q of [-1,1])for(const o of [.2,.3])P.add('gold',rbox(.028,h*.93,.012,.004),x+q*(w/2-o),yc,f,'#d8ae58');
            const tw=Math.min(w*.5,1.5);P.add('gold',rbox(tw,.026,.012,.004),x,yc+h*.19,f,'#d8ae58');P.add('gold',rbox(tw,.026,.012,.004),x,yc-h*.19,f,'#d8ae58');for(let i=0,k=x-tw*.36;i<6;i++){const l=tw*rr(.05,.14);if(k+l>x+tw*.4)break;P.add('gold',rbox(l,h*.13,.012,.004),k+l/2,yc,f,'#e6c57c');k+=l+.05}}
          else{for(const q of [-1,1])P.add('cover',rbox(w,.07,D,.028),x,yc+q*(h/2-.035),zc+zo,c);P.add('page',rbox(w-.12,h-.13,D-.14,.02),x,yc,zc+zo,'#ffffff')}}
        y-=h+.006}
      else if(look==='towel'){const h=rr(.42,.6);for(const [a,b] of split(x0,x1,1.9,3)){let c=pk(L.c);if(c===last)c=pk(L.c);last=c;const w=b-a-.03,x=(a+b)/2,zo=row?rr(-.1,.05):0;const st=R1()<.5;for(const q of [.5,-.5]){P.add('towel',rbox(w,h/2+.015,D,.12),x+rr(-.02,.02),y-h/2+q*h/2,zc+zo+rr(-.03,0),c);if(st)for(const o of [.28,.42])P.add('towel',rbox(.07,h/2+.024,D+.012,.12),x+w/2-o,y-h/2+q*h/2,zc+zo,c==='#ffffff'||c==='#f1ece2'?'#7ea6c9':'#fbf7ee')}}y-=h}
      else{P.add('wood',rbox(x1-x0+(row?0:.0),.2,D+.12,.05),(x0+x1)/2,y-.1,zc,row?'#8b6243':'#b98a5c');y-=.2;const h=rr(1.15,1.5);if(y-h>LOW-2)for(const [a,b] of split(x0+.05,x1-.05,.95,1.7)){let c=pk(L.c);if(c===last)c=pk(L.c);last=c;const w=b-a-.1,x=(a+b)/2,hh=h-rr(.03,.3),zo=rr(-.12,.02),k=R1();
            if(k<.72){P.add('tin',rbox(w,hh,D-.3,.1),x,y-h+hh/2,zc+zo,c);P.add('tin',rbox(w+.05,.24,D-.25,.07),x,y-h+hh-.12,zc+zo,c);const f=zc+zo+(D-.3)/2;P.add('plain',rbox(w*.72,hh*.42,.02,.008),x,y-h+hh*.4,f+.004,'#efe6d0');P.add('plain',rbox(w*.4,.05,.02,.008),x,y-h+hh*.47,f+.012,c);P.add('plain',rbox(w*.52,.03,.02,.008),x,y-h+hh*.33,f+.012,'#8a7a62')}
            else{const cy=new THREE.CylinderGeometry(w/2,w/2,hh*.86,30),z=zc+D/2-.25-w/2;P.add('tin',cy,x,y-h+hh*.43,z,'#e8e4da');P.add('wood',new THREE.CylinderGeometry(w*.43,w*.46,.14,30),x,y-h+hh*.9,z,'#c39763')}}
        y-=h}
      row++}
    // 足場の上の小さな草花
    if(look!=='tin')for(let i=0,n=(s.x1-s.x0)*1.1|0;i<n;i++){const x=rr(s.x0+.3,s.x1-.3),z=pk([rr(.45,.75),rr(-1.35,-.75)]);if(look==='book'&&R1()<.75){const q=new THREE.Group();q.position.set(x,s.y,z);for(let j=0;j<5;j++){const l=W.mesh(W.leafG,W.leafM,q);l.scale.setScalar(rr(.6,1.05));l.rotation.set(0,j*1.3+R1(),rr(.7,1.25),'YXZ')}g.add(q)}}}
  // 薄い足場
  for(const f of u.thin){const q=new THREE.Group();q.position.set(f.x,f.y,0);g.add(q);const w=f.w;
    if(f.k==='cushion'){const c=W.mesh(W.cushG,W.cushM||=W.std('#c93a4c',{roughness:.85,map:W.mat.towel.map}),q,0,-.17,0);f.o=c;W.mesh(new THREE.SphereGeometry(.06,14,10),W.std('#f3d9a0',{roughness:.5}),c,0,.19,0)}
    else if(f.k==='twig'){const cv=new THREE.CatmullRomCurve3([V(-w/2-.25,-.16,-.1),V(-w/4,-.1,.03),V(w/6,-.115,-.03),V(w/2+.2,-.09,.05)]),t=new THREE.TubeGeometry(cv,30,.105,12);W.mesh(t,W.bark,q);for(const [a,b] of [[-.32,1],[.12,-1],[.42,1]]){const s=W.mesh(new THREE.CylinderGeometry(.02,.045,.5,8),W.bark,q,a*w,-.05,b*.22-.1);s.rotation.set(b*.9,0,-.3);for(let i=0;i<4;i++){const l=W.mesh(W.leafG,W.leafM,q,a*w+.03*i,.06+.03*i,b*.4-.1);l.rotation.set(0,i*1.55+a*9,.35+.2*(i%2),'YXZ');l.scale.setScalar(1.05)}}
      const h=W.mesh(new THREE.CylinderGeometry(.07,.13,13,10),W.bark,q,w/2+.05,-6.55,-.75);h.rotation.z=-.03;const j=W.mesh(new THREE.CylinderGeometry(.075,.09,.9,10),W.bark,q,w/2+.04,-.13,-.4);j.rotation.x=Math.PI/2}
    else if(f.k==='rope'){for(const s of [-1,1]){W.mesh(new THREE.CylinderGeometry(.075,.085,15,14),W.poleM||=W.std('#c9a862',{roughness:.45,map:W.mat.wood.map}),q,s*(w/2+.12),-7,-.12);W.mesh(new THREE.SphereGeometry(.1,16,12),W.poleM,q,s*(w/2+.12),.5,-.12)}
      const cv=new THREE.CatmullRomCurve3([V(-w/2-.12,-.03,-.03),V(-w/4,-.045,0),V(w/4,-.045,0),V(w/2+.12,-.03,-.03)]);braid(cv,Math.ceil(w*9),.05,q,w*13);const cl=['#ffffff','#f0c25d','#e8958f','#8fc0d6','#a6c9a0'];let x=-w/2+.2;f.cloth=[];while(x<w/2-.55){const cw=Math.min(rr(.6,1.15),w/2-.1-x),ch=rr(.8,1.35),pg=new THREE.PlaneGeometry(cw,ch,8,8);pg.translate(0,-ch/2,0);pg.userData={p0:pg.attributes.position.array.slice(),ch,ph:R1()*6};const m=W.mesh(pg,W['cl'+(sd%5)]||=W.std(cl[sd%5],{roughness:.95,side:THREE.DoubleSide,map:W.mat.cover.map}),q,x+cw/2,-.06,-.02);f.cloth.push(m);for(const e of [-1,1])W.mesh(new THREE.BoxGeometry(.045,.17,.09),W.pegM||=W.std('#d8b47c',{roughness:.7}),q,x+cw/2+e*(cw/2-.09),-.09,0);x+=cw+rr(.1,.3)}}
    else{W.mesh(rbox(w,.12,.95,.045),W.boardM||=W.std('#c59a69',{map:W.mat.wood.map,roughness:.55,clearcoat:.3}),q,0,-.06,0);for(const s of [-1,1]){for(const z of [-.36,.36])W.mesh(new THREE.CylinderGeometry(.022,.022,.9,8),W.ropeM||=W.std('#b88a56',{roughness:.95}),q,s*(w/2-.13),.42,z*.52).rotation.x=-Math.sign(z)*.42;W.mesh(new THREE.CylinderGeometry(.026,.026,14,8),W.ropeM,q,s*(w/2-.13),7.8,0);W.mesh(new THREE.SphereGeometry(.12,20,14),W.beadM||=W.std('#c2152f',{roughness:.25,clearcoat:1}),q,s*(w/2-.13),1.02,0)}}
    f.g=q;W.movers.push(f)}
  P.build(W.mat,g);W.nest.position.set(u.goal+2.1,u.goalY,-.35);
  W.dishes.forEach((d,i)=>{const q=u.dishes[i];d.d.visible=!!q;if(q)d.d.position.set(q.x,q.y,.35)});W.feats.forEach((f,i)=>{const q=u.feathers[i];if(q)f.position.set(q.x,q.y-.1,0)});
  W.tex.sky??={};const s=W.tex.sky[look]||=canvasTex(8,256,(c,w,h)=>{const q=c.createLinearGradient(0,0,0,h);for(const [t,k] of L.sky)q.addColorStop(t,k);c.fillStyle=q;c.fillRect(0,0,w,h)});W.sky.material.map=s;W.sky.material.needsUpdate=true;
  W.far.forEach((m,i)=>{m.material.map=farTex(look,i);const t=m.material.map;t.wrapT=THREE.ClampToEdgeWrapping;t.repeat.set(i?3:2,2);t.offset.y=-1;t.needsUpdate=true;m.material.opacity=i?.9:.7;m.material.needsUpdate=true});W.leafM.color=lin(L.up);
  g.traverse(o=>{const m=o.material;if(m&&'envMapIntensity'in m&&!mats.has(m)){m.userData.e=m.envMapIntensity;mats.add(m)}});envNow=-1}
// 夢の世界とお部屋の切り替え。綿ぼこり、カラス、掃除機は「夢の冒険」の物を借りる
function walkStage(on){if(on&&!WS)WS=buildWalk();
  for(const o of [...C.cage,...C.roomSet])o.visible=on?false:!C.props.includes(o);WS.g.visible=on;DS.g.visible=on;
  if(on)for(const o of DS.g.children){o.userData.was??=o.visible;o.visible=false}else{for(const o of DS.g.children){o.visible=o.userData.was;delete o.userData.was}DS.vac.visible=false;DS.vac.scale.setScalar(1);DS.vac.position.set(0,0,0);DS.g.position.set(0,0,0);DS.bits.length=0;for(const c of DS.crows)c.root.visible=false;for(const p of DS.pegs)p.p.visible=false}
  if(on){DS.dust.m.visible=DS.bit.m.visible=true;DS.bits.length=0}
  const s=sun.shadow.camera,k=on?8:3;Object.assign(s,{left:-k,right:k,top:on?8:3.4,bottom:on?-8:-3.2,far:on?30:16});s.updateProjectionMatrix();if(!on){sun.position.set(-3.4,6.2,5);sun.target.position.set(0,1.9,0);view.fixed=null}
  for(const k in B){B[k].root.scale.setScalar(on?.8:1);B[k].root.visible=true;B[k].air=B[k].run=0}document.body.classList.toggle('walking',on);size()}
function walkCam(dt){const q=walk,u=q.rule,m=u.me,e=$('main'),a=e.clientWidth/e.clientHeight,w=a<1?7.6:clamp(6.9*a,8.5,13.5),h=Math.min(w/a,a<1?12.5:7.4),k=dt<0?1:1-Math.exp(-3.2*dt),c=q.cam;
  q.look=mixN(q.look||0,(u.vac&&!u.end?1.9:m.dir*w*.13)+(m.vx||0)*.12,dt<0?1:1-Math.exp(-2.2*dt));const tx=clamp(m.x+q.look,u.solids[0].x0+w*.45,u.goal+2.6),low=h*.5-2.9,up=m.y-u.safe.y,base=up>0?u.safe.y+Math.max(0,up-(a<1?h*.4:2.9)):m.y,ty=Math.max(low-1.4,base+(a<1?h*.15:.9));   // 高く跳んでも、着地する足場が見えるようにする
  c.x=mixN(c.x,tx,dt<0?1:1-Math.exp(-7*dt));if(m.on||Math.abs(ty-c.y)>h*.16||dt<0)c.y=mixN(c.y,ty,k);view.fixed={c:c.clone(),w,h,up:.1,flat:true};q.w=w;q.h=h;
  sun.position.set(c.x-4,c.y+9.5,9);sun.target.position.set(c.x,c.y,0)}
function walkTick(dt){
  const q=walk,u=q.rule,W=WS,m=u.me,who=u.who;if(!q.stop)u.step(dt);
  for(const [e,a,b,c,d] of u.ev.splice(0)){
    sfx({jump:'leap',flap:'flap',land:a>5?'land':'',bounce:'boing',stomp:'stomp',hurt:'hurt',shield:'shield',seed:'nib',heal:'heal',feather:'plume',leaf:'leafy',shine:'shine',fade:'fadeout',dish:'dish',drop:'fallin',caw:'caw',ride:'rideon',chase:'alarm',rescue:'rescue',win:'home',wake:'over'}[e],who);
    if(e==='stomp'){puffs(b,c+.2,12,a==='dust'?'#b9b1c8':'#3a3846',3);q.shake=.1;if(d>1)q.tell(`続けて${d}回 踏みました`)}
    if(e==='jump'||e==='bounce')puffs(m.x,m.y+.05,4,'#fff6e4',1.2);if(e==='flap')puffs(m.x,m.y+.2,3,who==='cha'?'#e0a05c':'#5a4c3c',1.5);if(e==='land'&&a>7)puffs(m.x,m.y+.05,5,'#efe4d0',1.4);
    if(e==='hurt'&&a!=='fall'){puffs(m.x,m.y+.4,12,who==='cha'?'#e0a05c':'#5a4c3c');q.shake=.3;q.tell(a==='robo'?'お掃除ロボットは横が危険です。上には乗れます':a==='peg'?'洗濯ばさみは踏めません。すき間を抜けましょう':a==='vac'?'掃除機に吸われかけました。走って逃げましょう':'あたってしまいました。上から踏むと消えます')}
    if(e==='drop')q.tell(`${nm(who==='cha'?'kuro':'cha')}が運んでくれています`);if(e==='shield'){puffs(m.x,m.y+.4,10,'#8cc85a');q.tell('猫草が守ってくれました')}
    if(e==='seed')puffs(a,b,2,'#ffd86a',1.4);if(e==='heal')q.tell(`カリカリを${u.count}粒集めて、元気が出ました`);if(e==='feather'){puffs(a,b,18,'#ffc2cc',3);q.tell(`桃色の肉球を見つけました（${u.got.length}/3）`)}
    if(e==='shine'){puffs(a,b,24,'#ffe27a',3.6);q.tell(`金の煮干しです。${WALK.shine}秒間、ふれた相手をはね返します`)}if(e==='fade')q.tell('光がもうすぐ消えます');
    if(e==='leaf'){puffs(a,b,10,'#8cc85a');q.tell('猫草が2回まで守ってくれます')}if(e==='dish'){puffs(a,b+.4,22,'#cfeefa',3.4);q.tell('水の器でひと休み。ここから再開できます')}
    if(e==='ride')q.tell('お掃除ロボットに乗りました');if(e==='chase')q.tell('掃除機が追ってきます。寝床まで走りましょう');if(e==='rescue')q.tell('あなたの声が聞こえて、もう一度飛び立ちました');
    if(e==='win'){for(let i=0;i<4;i++)puffs(u.goal+2+Math.random()*2-1,u.goalY+1.6+Math.random(),14,i%2?'#ffe2a0':'#ffc2cc',3.5);q.tell('2匹の寝床に着きました')}
    if(e==='wake')q.tell('目が覚めそうです');if(e==='end'){q.stop=true;q.done()}}
  // 2匹。地面では四つ足で走り、跳ぶと体を伸ばす
  const put2=(k,x,y,dir,ground,vx,vy,open,z)=>{const b=B[k],fast=Math.abs(vx)>.6;b.run=ground&&fast?1:0;if(b.run)b.stride+=dt*(6+Math.abs(vx)*2.6);b.pos.set(x-(ground&&!fast?0:dir*.08),y+(b.run?Math.abs(Math.sin(b.stride))*.05:ground?0:-.12),z);b.air=ground?0:1;b.flap+=dt*(open&&vy>.5?60:20);
    A[k].set({yaw:dir*(fast||!ground?1.4:.95),tilt:ground?(fast?.42:0):.6-clamp(vy*.05,-.4,.4),hp:ground?(fast?-.36:0):-.5,hy:0,hr:0,roll:0,open:ground?0:1,shut:0,fluff:0,crouch:ground&&!fast?.15:0,tail:ground?(fast?.35:.1):.3,gape:0})};
  const sleep=u.win&&u.end<2.2,o=who==='cha'?'kuro':'cha';
  if(sleep){const gx=u.goal+2.1,k=1-Math.exp(-4*dt);[[who,-.3],[o,.36]].forEach(([n,dx])=>{const b=B[n];q.home??={};const h=q.home[n]??={x:b.pos.x,y:b.pos.y,z:b.pos.z,t:0};h.t=Math.min(1,h.t+dt*1.7);const t=sstep(0,1,h.t);b.pos.set(mixN(h.x,gx+dx,t),mixN(h.y,u.goalY+.42,t)+Math.sin(t*Math.PI)*.8,mixN(h.z,.12,t));b.run=0;b.air=h.t<1?1:0;b.flap+=dt*40;A[n].set({yaw:h.t<1?1.2:dx>0?-.3:.3,tilt:0,hp:h.t<1?0:.25,open:h.t<1?1:0,lie:h.t<1?0:1,fluff:h.t<1?0:.5,shut:h.t<1?0:1,roll:h.t<1?0:dx>0?.1:-.1})})}
  else{put2(who,m.x,m.y,m.dir,!!m.on,m.vx,m.vy,m.open||m.flew,0);const p=u.pal,vx=(p.x-(q.px??p.x))/Math.max(dt,.001);put2(o,p.x,p.y,m.on&&Math.abs(vx)<.6?m.dir:p.dir,!p.air,vx,0,p.air,-.42);q.px=p.x;if(u.end>0&&!u.win)A[who].set({shut:1,hp:.5,fluff:.6})}
  B[who].root.visible=!(m.inv>0&&!m.carry&&!u.end&&Math.sin(clock*34)>.35);
  W.leaf.visible=u.leaf>0;W.leaf.position.set(m.x,m.y+.4,.1);W.leaf.children.forEach((h,i)=>{h.visible=i<u.leaf;h.rotation.set(0,clock*3+i*Math.PI,0)});
  walkCam(dt);const cx=q.cam.x,cy=q.cam.y,see=(x,r=1)=>Math.abs(x-cx)<q.w*.62+r+2;
  // 背景
  const dz=cam.position.z||24;W.sky.position.set(cx,cy,-22);W.sky.scale.set((dz+24)*2.4*Math.tan(.2443)*Math.max(1,cam.aspect)*1.3,(dz+24)*Math.tan(.2443)*2.5,1);W.far.forEach((f,i)=>{f.position.x=cx;f.position.y=(i?-10:-8.6)+cy*(i?.62:.8);f.material.map.offset.x=cx*(i?.62:.35)/90*(i?3:2)*(i?.5:.4)});
  // 足場
  for(const f of W.movers){if(!f.g)continue;const v=f.g.visible=see(f.x,f.w);if(!v)continue;f.g.position.set(f.x,f.y,0);if(f.o)f.o.scale.set(1+.15*f.sq,1-.55*f.sq*Math.cos((1-f.sq)*9),1+.15*f.sq);
    if(f.cloth&&!calm.matches)for(const c of f.cloth){const p=c.geometry.attributes.position,d=c.geometry.userData;for(let i=0;i<p.count;i++){const x=d.p0[i*3],y=d.p0[i*3+1],s=-y/d.ch;p.setZ(i,Math.sin(clock*2.6+d.ph+x*3-y*2.2)*.16*s);p.setX(i,x+Math.sin(clock*1.7+d.ph)*.06*s)}p.needsUpdate=true;c.geometry.computeVertexNormals()}}
  // 拾う物
  W.seed.begin();for(const s of u.seeds)if(see(s.x))W.seed.put(s.x,s.y+Math.sin(clock*3+s.x)*.03,0,1,.6,1.5,clock*2+s.x);W.seed.end();W.glow.begin();
  u.feathers.forEach((f,i)=>{const g=W.feats[i];g.visible=!f.got&&see(f.x);if(g.visible){g.position.y=f.y-.35+Math.sin(clock*2+i)*.09;g.rotation.set(0,Math.sin(clock*1.3)*.7,.15*Math.sin(clock*1.7));W.glow.put(f.x,f.y,-.2,1.9+.2*Math.sin(clock*4))}});
  W.greens.forEach((g,i)=>{const s=u.leaves[i];g.visible=!!s;if(s){g.position.set(s.x,s.y-.3+Math.sin(clock*2)*.06,0);g.rotation.y=clock;W.glow.put(s.x,s.y,-.3,1.4)}});
  W.ears.forEach((g,i)=>{const s=u.ears[i];g.visible=!!s&&see(s.x);if(g.visible){g.position.set(s.x,s.y+.1+Math.sin(clock*2.4)*.08,.1);g.rotation.set(0,clock*1.6,.12);W.glow.put(s.x,s.y+.15,-.3,2.6+.3*Math.sin(clock*5))}});
  // 光っている間は、体を光で包み、粒をまわりに飛ばす。残り2秒で点滅する
  if(u.shine>0&&!u.end&&(u.shine>2||Math.sin(clock*22)>-.2)){W.glow.put(m.x,m.y+.4,-.25,2.9+.25*Math.sin(clock*9));W.glow.put(m.x,m.y+.4,.6,1.5);for(let i=0;i<5;i++){const a=clock*5+i*1.257;W.glow.put(m.x+Math.cos(a)*.62,m.y+.4+Math.sin(a*1.3)*.5,.5,.42)}if(Math.random()<dt*22)puffs(m.x-m.dir*.2,m.y+.2+Math.random()*.4,1,['#ffe27a','#fff6d0','#ffc2cc'][Math.random()*3|0],1)}
  u.dishes.forEach((d,i)=>{const w=W.dishes[i];if(!w)return;w.w.material.color.copy(lin(d.on?'#7fd0ea':'#c9d4d4'));w.w.position.y=.235+Math.sin(clock*3+i)*.006;if(!d.on)W.glow.put(d.x,d.y+.45,-.2,1.5+.15*Math.sin(clock*3))});W.glow.put(u.goal+2.1,u.goalY+1.1,-1.6,5.4);W.glow.end();
  W.wisp.begin();for(const w of u.winds)if(see((w.x0+w.x1)/2,2))for(let i=0;i<13;i++){const r=(i*.618)%1,t=(clock*(.42+.2*r)+r*7)%1,y=mixN(Math.max(w.y0,cy-q.h*.6),w.y1,t);W.wisp.put(mixN(w.x0,w.x1,r)+Math.sin(clock*2+i)*.12,y,.3,1.5*Math.sin(t*Math.PI)+.05,0,.9)}W.wisp.end();
  // 相手
  let ic=0,ip=0,ir=0;DS.dust.begin();for(const f of u.foes){if(!see(f.x))continue;
    if(f.k==='dust')DS.dust.put(f.x,f.y+.37+Math.abs(Math.sin(f.t*5))*.06,.05,.95+.05*Math.sin(f.t*10),Math.sin(f.t*5)*.12,-f.v);
    if(f.k==='robo'&&ir<4){const r=W.robos[ir++];r.r.visible=true;r.r.position.set(f.x,f.y,.05);r.r.rotation.y=f.v>0?0:Math.PI;r.br.rotation.y=clock*14;r.lamp.color.set(f.ride?0x8ad8ff:f.see?0xff4a3a:0x7be08a)}
    if(f.k==='peg'&&ip<4&&f.y>-4){const p=DS.pegs[ip++];p.p.visible=true;p.p.position.set(f.x,f.y,.05);p.p.rotation.set(0,.3,f.up?-Math.PI/2:Math.PI/2);p.p.scale.setScalar(.95);const o=.5+.5*Math.sin(clock*18);p.jaw.forEach((j,i)=>j.rotation.z=(i?1:-1)*.24*o)}
    if(f.k==='crow'&&ic<3){const b=DS.crows[ic++],l=f.st===2?f.dir:Math.sign(m.x-f.x)||-1;b.root.visible=true;b.flap+=dt*(f.st===2?9:17);b.air=1;b.pos.set(f.x,f.y-.1,0);Object.assign(b.want,{yaw:l*1.45,tilt:f.st===1?.4:f.st===2?1.15:.75,hp:-.6,open:f.st===2?.75:1,gape:f.st===1?1:0});b.root.scale.setScalar(.85);b.update(dt)}}
  DS.dust.end();for(;ic<3;ic++)DS.crows[ic].root.visible=false;for(;ip<4;ip++)DS.pegs[ip].p.visible=false;for(;ir<4;ir++)W.robos[ir].r.visible=false;
  const v=u.vac;DS.vac.visible=!!v&&see(v.x,4);if(DS.vac.visible){DS.vac.position.set(v.x-.6,v.y+.35+Math.sin(clock*40)*.015,.1);DS.vac.scale.set(-1.55,1.55,1.55);DS.body.position.set(0,0,-.1);DS.body.rotation.set(0,-.35,0);DS.noz.position.set(-1.35,-.35,.25);DS.glow.visible=!v.stop;DS.glow.scale.setScalar(1+.12*Math.sin(clock*16));
    if(!DS.vac.userData.hose){DS.vac.userData.hose=true;DS.hose.geometry.dispose();DS.hose.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-1,-.35,.25),V(-.65,-.35,.3),V(-.35,.75,.35),V(-.35,.62,.15)]),26,.12,9)}
    DS.air.m.visible=!v.stop;DS.air.begin();if(!v.stop)for(const s of DS.airs){s.d-=dt*1.5;if(s.d<0){s.d=1;s.a=Math.random()*2-1}const a=s.a*.6,r=.6+s.d*4.2;DS.air.put(v.x+1.7+Math.cos(a)*r,v.y+Math.sin(a)*r,.3,1-s.d*.4,a,.5)}DS.air.end()}else{DS.air.m.visible=false;DS.vac.userData.hose=false}
  // 粒
  for(let i=DS.bits.length-1;i>=0;i--){const b=DS.bits[i];b.l-=dt;if(b.l<=0){DS.bits.splice(i,1);continue}b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=1-2*dt;b.vy=b.vy*(1-2*dt)-1.5*dt}DS.bit.begin();DS.bits.forEach((b,i)=>{DS.bit.m.setColorAt(i,b.c);DS.bit.put(b.x,b.y,.5,b.s*Math.min(1,b.l*2.5))});DS.bit.m.instanceColor.needsUpdate=true;DS.bit.end();
  q.shake=Math.max(0,q.shake-dt);if(!calm.matches){view.fixed.c.x+=Math.sin(clock*71)*q.shake*.2;view.fixed.c.y+=Math.cos(clock*63)*q.shake*.2}
  put('#wHp','●'.repeat(Math.max(0,m.hp))+'○'.repeat(Math.max(0,m.max-m.hp)));put('#wSeed',String(u.count));put('#wFe','●'.repeat(u.got.length)+'○'.repeat(3-u.got.length));put('#wBar',Math.round(clamp(m.x/u.goal)*100)+'%','width')}
// 1回遊ぶ。途中でやめた場合は null を返す
function playWalk(who,n,from){return new Promise(ok=>{const s=S.birds[who],u=new WalkRule({who,n,from,power:walkPower(who,s,S.pair)});dressWalk(u,STAGES[n].look);
  walk={rule:u,cam:V(u.me.x,u.me.y,0),shake:0,look:0,stop:false,sky:STAGES[n].look,tell:say,done(){ok({score:u.score,win:!!u.win,got:u.got,save:u.save||from,time:u.t,effect:{mood:30,pair:u.win?3:u.reached?2:1}})},quit(){walk.stop=true;ok(null)}};walkCam(-1);walkKeys?.();sky(1);camera(-1)})}
