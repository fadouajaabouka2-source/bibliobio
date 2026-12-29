function Admin(){
 const [d,setD]=React.useState(null),[err,setErr]=React.useState('');
 const go=b=>api('admin',b).then(x=>{setD(x);setErr('');}).catch(x=>setErr(x.message));
 React.useEffect(()=>{go();},[]);
 if(!d) return <p role="alert">{err||'Chargement…'}</p>;
 return <section><h2>Administration</h2><p role="alert">{err}</p>
  <div className="panneau"><h3>Comptes</h3>{d.comptes.map(u=><div className="actions" key={u.id}><span>{u.prenom} {u.nom} ({u.email})</span>
   <select aria-label="Rôle" style={{width:'auto'}} value={u.role} onChange={e=>go({action:'role',id:u.id,valeur:e.target.value})}>{['étudiant','chercheur','admin'].map(r=><option key={r}>{r}</option>)}</select>
   <button className="lien" onClick={()=>confirm('Supprimer ce compte et ses références ?')&&go({action:'compte',id:u.id})}>Supprimer</button></div>)}</div>
  <div className="panneau"><h3>Catégories</h3><form className="ligne" onSubmit={e=>{e.preventDefault();go({action:'categorie',valeur:e.target.nom.value});e.target.reset();}}><input name="nom" required aria-label="Nouvelle catégorie" placeholder="Nouvelle catégorie"/><button>Ajouter</button></form>
   {d.categories.map(c=><button className="puce" key={c.id} onClick={()=>confirm('Supprimer la catégorie '+c.nom+' ?')&&go({action:'supCategorie',id:c.id})}>{c.nom} ✕</button>)}</div>
  <div className="panneau"><h3>Modération des partages</h3>{d.partages.map(p=><div className="actions" key={p.id}><span>{p.nom} : {p.n} destinataire(s)</span><button className="lien" onClick={()=>go({action:'retirer',id:p.id})}>Retirer le partage</button></div>)}{!d.partages.length&&<p>Aucune collection partagée.</p>}</div></section>;
}
const VIDES='avec dans pour sont cette leur plus entre from with that this which using have been their are and the des les une aux par sur qui que est'.split(' ');
function motsCles(t){
 const n={};(t.toLowerCase().match(/\p{L}{4,}/gu)||[]).filter(m=>!VIDES.includes(m)).forEach(m=>n[m]=(n[m]||0)+1);
 return Object.keys(n).sort((a,b)=>n[b]-n[a]).slice(0,5);
}
function repondre(question,els){
 const t=question.toLowerCase(),mots=motsCles(t).filter(m=>!['résume','resume','résumé','similaire','ressources','ressource','trouve','cherche','mots','clés'].includes(m));
 const score=e=>mots.filter(m=>[e.titre,e.resume,e.tags,e.categorie,e.auteurs].join(' ').toLowerCase().includes(m)).length;
 const best=els.filter(score).sort((a,b)=>score(b)-score(a));
 if(/à lire|lecture/.test(t)) return 'À lire : '+(els.filter(e=>e.statut_lecture!=='lu').map(e=>e.titre).join(' ; ')||'rien');
 if(!best.length) return 'Je n’ai rien trouvé. Citez un titre ou un sujet présent dans votre bibliothèque.';
 const e=best[0];
 if(/r[ée]sum/.test(t)) return e.titre+' : '+(e.resume?e.resume.split(/(?<=\.)\s/).slice(0,2).join(' '):'aucun résumé enregistré.');
 if(/mots.cl/.test(t)) return 'Mots-clés proposés : '+motsCles(e.titre+' '+(e.resume||'')).join(', ');
 if(/similaire/.test(t)){const tags=(e.tags||'').split(', ').filter(Boolean);
  const s=els.filter(x=>x!==e&&((x.categorie&&x.categorie===e.categorie)||tags.some(g=>(x.tags||'').split(', ').includes(g))));
  return 'Proches de '+e.titre+' : '+(s.map(x=>x.titre).join(' ; ')||'aucune');}
 return 'Dans votre bibliothèque : '+best.slice(0,5).map(x=>x.titre).join(' ; ');
}
function Assistant({els}){
 const [ouvert,set]=React.useState(false),[msgs,setM]=React.useState([]),[t,setT]=React.useState(''),[attente,setA]=React.useState(false);
 const fin=React.useRef(null);
 React.useEffect(()=>{fin.current?.scrollIntoView({block:'nearest'});},[msgs,ouvert]);
 const envoyer=async texte=>{
  if(!texte.trim()||attente)return;
  const h=[...msgs,['moi',texte]];setM(h);setT('');setA(true);
  let rep;
  try{rep=(await api('assistant',{messages:h})).texte;}
  catch(x){rep='Mode hors ligne ('+x.message+'). '+repondre(texte,els);}
  setM([...h,['bot',rep]]);setA(false);
 };
 const idees=['Que dois-je lire en premier ?','Explique la différence entre alignement global et local','Quel outil choisir pour la métagénomique ?'];
 return <div className="assistant">{ouvert&&<div className="panneau chat"><h3>Assistant BiblioBio</h3>
  <div className="fil" aria-live="polite">{!msgs.length&&idees.map(i=><button key={i} className="puce" onClick={()=>envoyer(i)}>{i}</button>)}
   {msgs.map(([qui,m],i)=><p key={i} className={qui} style={{whiteSpace:'pre-wrap'}}>{m}</p>)}{attente&&<p className="bot">Je réfléchis…</p>}<span ref={fin}/></div>
  <textarea aria-label="Votre question" rows="2" placeholder="Posez votre question" value={t} onChange={e=>setT(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();envoyer(t);}}}/>
  <div className="actions"><button disabled={attente} onClick={()=>envoyer(t)}>Envoyer</button><button className="lien" onClick={()=>setM([])}>Effacer</button></div></div>}
  <button onClick={()=>set(!ouvert)}>✨ Assistant IA</button></div>;
}
