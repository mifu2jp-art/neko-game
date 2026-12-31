/* Web上に置いたときだけ働く部分。オフラインで遊ぶための準備と、新しい版への更新。
   ファイルとして開いたときや、ほかのページの中に埋め込まれたときは何もしない。 */
(()=>{
  const alone=matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
  window.APP=alone;where();
  if(!/^https?:$/.test(location.protocol)||window.top!==window.self||window.claude||!('serviceWorker'in navigator))return;
  // 端末の空きが少なくなっても、セーブデータを消されにくくする
  navigator.storage?.persist?.().catch(()=>{});
  if(!alone&&/iPhone|iPad/.test(navigator.userAgent)&&!hadLocal)say('共有メニューの「ホーム画面に追加」で、アプリのように遊べます');
  let go=false;const born=performance.now(),swap=w=>{go=true;w.postMessage('swap')};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(go)location.reload()});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    // 起動した直後ならすぐ新しい版に替え、遊んでいる途中なら設定に知らせを出すだけにする
    const found=w=>{if(!navigator.serviceWorker.controller)return;$('#update').hidden=false;$('#bUpdate').onclick=()=>swap(w);if(!busy&&performance.now()-born<4000)swap(w)};
    if(reg.waiting)found(reg.waiting);
    reg.addEventListener('updatefound',()=>{const w=reg.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed')found(w)})});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update().catch(()=>{})});
  }).catch(e=>console.warn('オフラインの準備ができませんでした',e));
})();
