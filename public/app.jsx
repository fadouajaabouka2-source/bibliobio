const {useState,useEffect}=React;
const TYPES=['publication','outil','base de données','jeu de données','tutoriel','dépôt de code'];
const ICONES={publication:'📄',outil:'🛠️','base de données':'🗄️','jeu de données':'📊',tutoriel:'🎓','dépôt de code':'💻'};
const type=e=>e.type_ressource||'publication';
async function api(url,body,method=body?'POST':'GET'){
 const r=await fetch('/api/'+url,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+localStorage.token},body:body&&JSON.stringify(body)});
 const d=await r.json(); if(!r.ok) throw new Error(d.error); return d;
}
const Champ=({f,set,k,label,...p})=><label>{label}<input value={f[k]||''} onChange={e=>set({...f,[k]:e.target.value})} {...p}/></label>;
const Choix=({f,set,k,label,opts})=><label>{label}<select value={f[k]||''} onChange={e=>set({...f,[k]:e.target.value})}>{opts.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>;
function Auth({ok}){
 const [neuf,setNeuf]=useState(false),[f,set]=useState({}),[err,setErr]=useState('');
 const p={f,set,required:true};
 return <form className="auth" onSubmit={e=>{e.preventDefault();api(neuf?'register':'login',f).then(ok).catch(x=>setErr(x.message));}}>
  <h1>🧬 BiblioBio</h1><p>Découvrez, organisez et gardez à portée de main les ressources du vivant.</p>
  {neuf&&<><Champ {...p} k="prenom" label="Prénom"/><Champ {...p} k="nom" label="Nom"/><Choix f={f} set={set} k="role" label="Rôle" opts={[['étudiant','Étudiant'],['chercheur','Chercheur / enseignant']]}/></>}
  <Champ {...p} k="email" label="E-mail" type="email"/><Champ {...p} k="password" label="Mot de passe" type="password"/>
  <p role="alert">{err}</p><button>{neuf?'Créer le compte':'Se connecter'}</button>
  <button type="button" className="lien" onClick={()=>setNeuf(!neuf)}>{neuf?'J’ai déjà un compte':'Créer un compte'}</button></form>;
}
const Modal=({titre,close,children})=><div className="voile"><div className="modal" role="dialog" aria-label={titre}><button className="x" aria-label="Fermer" onClick={close}>✕</button><h2>{titre}</h2>{children}</div></div>;
function Formulaire({item,categories,close,done}){
 const [f,set]=useState({...item,type:type(item)}),[err,setErr]=useState('');
 const p={f,set},pub=f.type==='publication';
 const doi=()=>api('doi?doi='+encodeURIComponent(f.doi||'')).then(d=>set({...f,...d})).catch(x=>setErr(x.message));
 const envoi=e=>{e.preventDefault();api('elements'+(f.id_element?'/'+f.id_element:''),{...f,type_ressource:pub?null:f.type},f.id_element?'PUT':'POST').then(done).catch(x=>setErr(x.message));};
 return <Modal titre={f.id_element?'Modifier':'Ajouter à la bibliothèque'} close={close}><form onSubmit={envoi}>
  <Choix {...p} k="type" label="Type" opts={TYPES.map(t=>[t,t])}/>
  {pub&&<div className="ligne"><Champ {...p} k="doi" label="DOI"/><button type="button" className="doux" onClick={doi}>Importer via DOI</button></div>}
  <Champ {...p} k="titre" label="Titre" required/><Champ {...p} k="url" label="Adresse web" type="url"/>
  <Choix {...p} k="id_categorie" label="Catégorie" opts={[['','Aucune'],...categories.map(c=>[c.id_categorie,c.nom])]}/>
  <label>Description ou résumé<textarea value={f.resume||''} onChange={e=>set({...f,resume:e.target.value})}/></label>
  {pub?<><Champ {...p} k="auteurs" label="Auteurs (Nom, Prénom ; Nom, Prénom)"/><Champ {...p} k="annee" label="Année" type="number"/><Champ {...p} k="revue" label="Revue"/><Champ {...p} k="pmid" label="PMID"/><Champ {...p} k="mots_cles" label="Mots-clés"/></>
   :<Champ {...p} k="version" label="Version"/>}
  <Champ {...p} k="tags" label="Tags (séparés par des virgules)"/><button type="button" className="doux" onClick={()=>set({...f,tags:motsCles((f.titre||'')+' '+(f.resume||'')).join(', ')})}>✨ Proposer des tags</button>
  <Choix {...p} k="statut_lecture" label="Statut" opts={['à lire','en cours','lu'].map(s=>[s,s])}/>
  <Champ {...p} k="evaluation" label="Évaluation (1 à 5)" type="number" min="1" max="5"/>
  <p role="alert">{err}</p><button>Enregistrer</button></form></Modal>;
}
function Detail({e,data,close,edit,run}){
 const [note,setNote]=useState(''),[col,setCol]=useState('');
 const lien=/^https?:/i.test(e.url||'');
 return <Modal titre={e.titre} close={close}>
  <p className="meta">{[type(e),e.categorie,e.auteurs,e.revue,e.annee,e.version].filter(Boolean).join(', ')}</p><p>{e.resume||'Pas de résumé.'}</p>
  {e.tags&&<p>Tags : {e.tags}</p>}
  <div className="actions">{lien&&<a className="btn" href={e.url} target="_blank" rel="noreferrer">Ouvrir la ressource</a>}
   {e.pmid&&<a className="btn" href={'https://pubmed.ncbi.nlm.nih.gov/'+encodeURIComponent(e.pmid)} target="_blank" rel="noreferrer">Voir sur PubMed</a>}
   {e.mien?<><button className="doux" onClick={()=>edit(e)}>Modifier</button><button className="lien" onClick={()=>confirm('Supprimer ?')&&run(api('elements/'+e.id_element,undefined,'DELETE')).then(close)}>Supprimer</button></>:null}</div>
  {e.mien?<><h3>Notes</h3>{data.notes.filter(n=>n.id_element===e.id_element).map(n=><p className="note" key={n.id_note}>{n.contenu}</p>)}
   <textarea aria-label="Nouvelle note" value={note} onChange={x=>setNote(x.target.value)}/><button className="doux" onClick={()=>run(api(`elements/${e.id_element}/notes`,{contenu:note})).then(()=>setNote(''))}>Ajouter la note</button>
   <div className="ligne"><Choix f={{col}} set={v=>setCol(v.col)} k="col" label="Ranger dans une collection" opts={[['','Choisir'],...data.collections.filter(c=>c.mienne||c.droit==='édition').map(c=>[c.id_collection,c.nom])]}/>
   <button className="doux" disabled={!col} onClick={()=>run(api(`collections/${col}/elements`,{id_element:e.id_element}))}>Ranger</button></div></>:<p>Partagé avec vous.</p>}
 </Modal>;
}
function Outils(){
 const [t,setT]=useState(''),[prog,setProg]=useState('blastn');
 const x=encodeURIComponent(t.trim());
 const liens=[['Lancer BLAST (séquence)',`https://blast.ncbi.nlm.nih.gov/Blast.cgi?PAGE_TYPE=BlastSearch&PROGRAM=${prog}&QUERY=${x}`],['Chercher dans PubMed','https://pubmed.ncbi.nlm.nih.gov/?term='+x],['Chercher dans UniProt','https://www.uniprot.org/uniprotkb?query='+x],['Chercher dans Ensembl','https://www.ensembl.org/Multi/Search/Results?q='+x]];
 const s=t.replace(/>.*\n|\s/g,'').toUpperCase(),adn=/^[ACGTN]+$/.test(s);
 return <section className="panneau"><h2>Outils</h2><p>Collez une séquence ou tapez un mot-clé, puis choisissez un service.</p>
  <textarea aria-label="Séquence ou mot-clé" rows="5" value={t} onChange={e=>setT(e.target.value)}/>
  {adn&&<p>ADN : {s.length} pb, GC = {(100*(s.match(/[GC]/g)||[]).length/s.length).toFixed(1)} %</p>}
  <Choix f={{prog}} set={v=>setProg(v.prog)} k="prog" label="Programme BLAST" opts={[['blastn','blastn (ADN)'],['blastp','blastp (protéine)']]}/>
  <div className="actions">{liens.map(([n,u])=><a key={n} className="btn" href={u} target="_blank" rel="noreferrer">{n}</a>)}</div></section>;
}
const Barres=({titre,d})=><div className="panneau"><h3>{titre}</h3>{d.map(([k,n])=><div className="barre" key={k}><span>{k}</span><i style={{width:n/Math.max(...d.map(x=>x[1]))*55+'%'}}/><b>{n}</b></div>)}{!d.length&&<p>Ajoutez des références pour voir ce graphique.</p>}</div>;
function App(){
 const [user,setUser]=useState(localStorage.token&&localStorage.prenom),[data,setData]=useState({elements:[],collections:[],categories:[],notes:[]}),
  [page,setPage]=useState('Accueil'),[q,setQ]=useState(''),[cat,setCat]=useState(''),[tri,setTri]=useState(''),[col,setCol]=useState(null),[vu,setVu]=useState(null),[edit,setEdit]=useState(null),[err,setErr]=useState('');
 const sortir=()=>{localStorage.clear();location.reload();};
 const charger=()=>api('data').then(setData).catch(x=>x.message==='Connexion requise'?sortir():setErr(x.message));
 const run=p=>p.then(()=>{setErr('');return charger();}).catch(x=>alert(x.message));
 useEffect(()=>{if(user)charger();},[user]);
 if(!user) return <Auth ok={d=>{localStorage.token=d.token;localStorage.prenom=d.prenom;localStorage.role=d.role;setUser(d.prenom);}}/>;
 const all=data.elements;
 const liste=all.filter(e=>(page!=='Favoris'||e.favori)&&(page!=='Lectures'||e.statut_lecture!=='lu')&&(!col||(e.collections||'').split(',').includes(String(col)))
  &&(!cat||e.categorie===cat)&&(!tri||type(e)===tri)&&[e.titre,e.auteurs,e.annee,e.resume,e.tags,e.mots_cles].join(' ').toLowerCase().includes(q.toLowerCase()));
 const compte=f=>Object.entries(all.reduce((s,e)=>{const k=f(e);if(k)s[k]=(s[k]||0)+1;return s;},{}));
 const bib=()=>{const t=liste.map(e=>`@${e.type_ressource?'misc':'article'}{ref${e.id_element},\n  title={${e.titre}},\n  author={${(e.auteurs||'').replace(/; /g,' and ')}},\n  year={${e.annee||''}},\n  journal={${e.revue||''}},\n  url={${e.url||''}}\n}`).join('\n\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t]));a.download='bibliobio.bib';a.click();};
 const aller=p=>{setPage(p);setCol(null);};
 const ouvert=vu&&all.find(e=>e.id_element===vu);
 return <div className="app"><aside><h1>🧬 BiblioBio</h1>{[['Accueil','🏠'],['Bibliothèque','📚'],['Favoris','♥'],['Lectures','🕘'],['Collections','🗂️'],['Outils','🔬'],...(localStorage.role==='admin'?[['Administration','⚙️']]:[])].map(([p,i])=><button key={p} className={page===p?'actif':''} onClick={()=>aller(p)}>{i} <span>{p}</span></button>)}<button onClick={sortir}>⎋ <span>Quitter</span></button></aside>
  <main><header><input aria-label="Rechercher" placeholder="Rechercher une ressource, un outil, un auteur" value={q} onChange={e=>{setQ(e.target.value);if(page==='Accueil'||page==='Outils'||page==='Collections')aller('Bibliothèque');}}/><button onClick={()=>setEdit({})}>+ Ajouter</button></header>
  <p role="alert">{err}</p>
  {page==='Accueil'&&<><section className="hero"><h2>Bonjour {user}, <em>prêt à explorer ?</em></h2><p>{all.length} référence(s) dans votre bibliothèque.</p></section>
   <div className="grille stats">{[['Publications',all.filter(e=>!e.type_ressource).length],['Ressources',all.filter(e=>e.type_ressource).length],['À lire',all.filter(e=>e.statut_lecture==='à lire').length],['Favoris',all.filter(e=>e.favori).length]].map(([k,n])=><div className="panneau" key={k}><strong>{n}</strong>{k}</div>)}</div>
   <div className="grille deux"><Barres titre="Par type" d={compte(type)}/><Barres titre="Publications par année" d={compte(e=>e.annee)}/></div><h3>Ajouts récents</h3></>}
  {page==='Administration'?<Admin/>:page==='Outils'?<Outils/>:page==='Collections'?<section><h2>Collections</h2><form className="ligne" onSubmit={e=>{e.preventDefault();run(api('collections',{nom:e.target.nom.value}));e.target.reset();}}><input name="nom" required aria-label="Nom de la collection" placeholder="Nouvelle collection"/><button>Créer</button></form>
    <div className="grille">{data.collections.map(c=><article key={c.id_collection}><h3>🗂️ {c.nom}</h3><p>{c.mienne?'Créée par vous':'Partagée ('+c.droit+')'}</p>
     <button className="doux" onClick={()=>{setPage('Bibliothèque');setCol(c.id_collection);}}>Voir le contenu</button>
     {c.mienne?<form onSubmit={e=>{e.preventDefault();const f=e.target;run(api(`collections/${c.id_collection}/partage`,{email:f.email.value,droit:f.droit.value}));}}><input name="email" type="email" required aria-label="E-mail du destinataire" placeholder="E-mail"/><select name="droit" aria-label="Droit"><option>lecture</option><option>édition</option></select><button className="lien">Partager</button></form>:null}</article>)}</div></section>
   :<>{page!=='Accueil'&&<><h2>{col?data.collections.find(c=>c.id_collection===col)?.nom:page}</h2><div className="filtres">{['',...data.categories.map(c=>c.nom)].map(c=><button key={c} className={cat===c?'puce on':'puce'} onClick={()=>setCat(c)}>{c||'Tout'}</button>)}
     <select aria-label="Type" value={tri} onChange={e=>setTri(e.target.value)}><option value="">Tous les types</option>{TYPES.map(t=><option key={t}>{t}</option>)}</select><button className="lien" onClick={bib}>Exporter en BibTeX</button></div></>}
    <div className="grille">{(page==='Accueil'?all.slice(0,3):liste).map(e=><article key={e.id_element}><span className="icone">{ICONES[type(e)]}</span>
      {e.mien?<button className="coeur" aria-label="Favori" aria-pressed={!!e.favori} onClick={()=>run(api(`elements/${e.id_element}/favori`,{}))}>{e.favori?'♥':'♡'}</button>:null}
      <p className="meta">{[e.categorie,type(e)].filter(Boolean).join(', ')}</p><h3>{e.titre}</h3><p className="extrait">{e.resume}</p><p className="meta">{e.statut_lecture}{e.evaluation?', '+e.evaluation+'/5':''}</p>
      <button className="lien" onClick={()=>setVu(e.id_element)}>Découvrir</button></article>)}</div>
    {!all.length&&<p>Votre bibliothèque est vide. Cliquez sur « + Ajouter ».</p>}</>}
  </main>
  <Assistant els={all}/>
  {ouvert&&<Detail e={ouvert} data={data} run={run} close={()=>setVu(null)} edit={e=>{setVu(null);setEdit(e);}}/>}
  {edit&&<Formulaire item={edit} categories={data.categories} close={()=>setEdit(null)} done={()=>{setEdit(null);charger();}}/>}</div>;
}
ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
