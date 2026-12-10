// Enlaces a plataformas oficiales de One Piece
(()=>{
  const titulo=document.getElementById('seriesTitle');
  const caja=document.createElement('div');
  caja.className='player-actions';
  caja.style.marginBottom='18px';
  [['Crunchyroll','https://www.crunchyroll.com/es/search?q=one%20piece'],
   ['Netflix','https://www.netflix.com/search?q=one%20piece'],
   ['Pluto TV (gratis)','https://pluto.tv']].forEach(([n,u])=>{
    const a=document.createElement('a');
    a.href=u;a.target='_blank';a.rel='noopener';a.textContent='▶ Ver en '+n;
    a.style.cssText='background:#701bd4;color:#fff;border-radius:9px;padding:10px 14px;text-decoration:none';
    caja.appendChild(a);
  });
  document.getElementById('seasonTabs').before(caja);
  const ver=()=>caja.style.display=titulo.textContent==='One Piece'?'flex':'none';
  new MutationObserver(ver).observe(titulo,{childList:true,characterData:true,subtree:true});
  ver();
})();
