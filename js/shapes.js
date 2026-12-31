/* 小物の形。煮干し、金の魚、肉球など、いくつかのミニゲームで使い回す物をここで作る。
   fuse / at3 / lerpC は bean-view.js、sculpt / ell は bird.js の道具を借りる（どれも、呼ばれるのは全部読み込んだ後）。 */
// 魚。頭が +x、長さ約 L。top=背の色、side=横腹、belly=腹、fin=ひれ
function fishParts(L=1,{top='#4d6270',side='#aab9c2',belly='#eef2f2',fin='#7d8e98',fat=1,seg=24}={}){
  const b=new THREE.SphereGeometry(.5,seg,seg*.6|0),p=b.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),t=x+.5,k=(.34+.2*Math.sin(Math.PI*Math.min(1,t*.8+.12)))*(t<.35?.3+t*2:1)*.62*fat;p.setXYZ(i,x*.8+.1,p.getY(i)*k,p.getZ(i)*k*.52)}b.computeVertexNormals();
  const a=lin(top),c=lin(side),d=lin(belly),f=lin(fin),o=new THREE.Color(),h=.16*fat,q=new THREE.PlaneGeometry(1,1,1,4),r=q.attributes.position;for(let i=0;i<r.count;i++){const y=r.getY(i)*2,far=r.getX(i)<0;r.setXYZ(i,far?-.5+.11*(1-Math.abs(y)):-.27,far?y*.17*fat:y*.035*fat,0)}
  const tri=(x0,y0,x1,y1,x2,y2)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([x0,y0,0,x1,y1,0,x2,y2,0],3));g.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1],3));g.setIndex([0,1,2]);return g};
  const w=new THREE.SphereGeometry(.026*fat,10,8),e=new THREE.SphereGeometry(.016*fat,8,6),s=at3(0,0,0,0,0,0,L),at=m=>s.clone().multiply(m),out=[[b,s,(x,y)=>{const t=y/h;return t>.1?o.copy(c).lerp(a,clamp((t-.1)*3)):o.copy(c).lerp(d,clamp((.1-t)*2.2))}],[q,s,()=>o.copy(f)],[tri(.2,.09*fat,-.08,.085*fat,-.04,.19*fat),s,()=>o.copy(f)],[tri(.05,-.08*fat,-.12,-.06*fat,-.1,-.15*fat),s,()=>o.copy(f)]];
  for(const z of [1,-1])out.push([w,at(at3(.35,.02*fat,z*.045*fat)),'#f8f5e6'],[e,at(at3(.355,.02*fat,z*.06*fat)),'#15110f']);return out}
// 肉球。大きなふくらみ1つと指の4つ。原点が中心、+z が表
function pawParts(s=1){const u=new THREE.SphereGeometry(1,18,12),c='#ffffff',L=[[u,at3(0,-.13*s,0,0,0,0,.25*s,.19*s,.09*s),c],[u,at3(-.12*s,-.2*s,0,0,0,0,.14*s,.13*s,.08*s),c],[u,at3(.12*s,-.2*s,0,0,0,0,.14*s,.13*s,.08*s),c]];for(const [x,y,r] of [[-.29,.07,.35],[-.11,.23,.1],[.11,.23,-.1],[.29,.07,-.35]])L.push([u,at3(x*s,y*s,0,0,0,r,.085*s,.115*s,.07*s),c]);return L}
// 肉球の絵。c=2次元の描画先
function drawPaw(c,x,y,s,col){c.fillStyle=col;for(const [a,b,w,h,r] of [[0,.13,.25,.19,0],[-.12,.2,.14,.13,0],[.12,.2,.14,.13,0],[-.29,-.07,.085,.115,-.35],[-.11,-.23,.085,.115,-.1],[.11,-.23,.085,.115,.1],[.29,-.07,.085,.115,.35]]){c.beginPath();c.ellipse(x+a*s,y+b*s,w*s,h*s,r,0,7);c.fill()}}
