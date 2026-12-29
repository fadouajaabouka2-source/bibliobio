const express=require('express'),mysql=require('mysql2/promise'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken');
const db=mysql.createPool({host:'localhost',user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database:'bibliobio2'});
const SECRET=process.env.JWT_SECRET||require('crypto').randomBytes(32).toString('hex');
const q=async(s,p=[],c=db)=>(await c.query(s,p))[0];
const app=express(); app.use(express.json(),express.static('public'));
const h=f=>(req,res)=>f(req,res).catch(e=>{console.error(e);res.status(e.status||500).json({error:e.status?e.message:'Erreur serveur'})});
const stop=(status,m)=>{throw Object.assign(new Error(m),{status})};
const session=u=>({token:jwt.sign({id:u.id_utilisateur},SECRET,{expiresIn:'7d'}),prenom:u.prenom,role:u.role});
app.post('/api/register',h(async(req,res)=>{
 const {nom,prenom,email,password,role}=req.body;
 if(!nom||!prenom||!email||!password||password.length<6) stop(400,'Tous les champs sont requis (mot de passe : 6 caractères)');
 if((await q('SELECT 1 FROM utilisateur WHERE email=?',[email])).length) stop(409,'E-mail déjà utilisé');
 const r=await q('INSERT INTO utilisateur(nom,prenom,email,mot_de_passe_hash,role) VALUES(?,?,?,?,?)',[nom,prenom,email,await bcrypt.hash(password,10),role==='chercheur'?role:'étudiant']);
 res.json(session({id_utilisateur:r.insertId,prenom,role}));
}));
app.post('/api/login',h(async(req,res)=>{
 const [u]=await q('SELECT * FROM utilisateur WHERE email=?',[req.body.email||'']);
 if(!u||!await bcrypt.compare(req.body.password||'',u.mot_de_passe_hash)) stop(401,'Identifiants incorrects');
 res.json(session(u));
}));
app.use('/api',(req,res,next)=>{try{req.uid=jwt.verify((req.headers.authorization||'').slice(7),SECRET).id;next();}catch{res.status(401).json({error:'Connexion requise'});}});
app.get('/api/data',h(async(req,res)=>{
 const u=req.uid;
 const collections=await q(`SELECT c.*,c.id_utilisateur=? AS mienne,p.droit FROM collection c LEFT JOIN partage p ON p.id_collection=c.id_collection AND p.id_utilisateur=? WHERE c.id_utilisateur=? OR p.id_utilisateur IS NOT NULL`,[u,u,u]);
 const elements=await q(`SELECT e.*,e.id_utilisateur=? AS mien,c.nom AS categorie,p.annee,p.revue,p.doi,p.pmid,p.mots_cles,r.type_ressource,r.version,
  (SELECT GROUP_CONCAT(CONCAT_WS(', ',a.nom,NULLIF(a.prenom,'')) ORDER BY x.ordre SEPARATOR '; ') FROM ecrit_par x JOIN auteur a USING(id_auteur) WHERE x.id_element=e.id_element) AS auteurs,
  (SELECT GROUP_CONCAT(libelle SEPARATOR ', ') FROM element_tag JOIN tag USING(id_tag) WHERE id_element=e.id_element) AS tags,
  (SELECT GROUP_CONCAT(id_collection) FROM collection_element WHERE id_element=e.id_element) AS collections
  FROM element e LEFT JOIN categorie c USING(id_categorie) LEFT JOIN publication p USING(id_element) LEFT JOIN ressource r USING(id_element)
  WHERE e.id_utilisateur=? OR e.id_element IN (SELECT ce.id_element FROM collection_element ce JOIN partage s USING(id_collection) WHERE s.id_utilisateur=?) ORDER BY e.id_element DESC`,[u,u,u]);
 const notes=await q('SELECT n.* FROM note n JOIN element e USING(id_element) WHERE e.id_utilisateur=? ORDER BY id_note',[u]);
 res.json({elements,collections,notes,categories:await q('SELECT * FROM categorie ORDER BY nom')});
}));
const own=async(id,u)=>{if(!(await q('SELECT 1 FROM element WHERE id_element=? AND id_utilisateur=?',[id,u])).length) stop(403,'Action réservée au propriétaire');};
const save=h(async(req,res)=>{
 const b=req.body,u=req.uid; let id=req.params.id;
 if(!b.titre) stop(400,'Le titre est requis');
 if(id) await own(id,u);
 const c=await db.getConnection();
 try{await c.beginTransaction();
  const v=[b.id_categorie||null,b.titre,b.resume||null,b.url||null,b.statut_lecture||'à lire',b.evaluation||null];
  if(id){await q('UPDATE element SET id_categorie=?,titre=?,resume=?,url=?,statut_lecture=?,evaluation=? WHERE id_element=?',[...v,id],c);
   for(const t of ['publication','ressource','element_tag']) await q(`DELETE FROM ${t} WHERE id_element=?`,[id],c);}
  else id=(await q('INSERT INTO element(id_categorie,titre,resume,url,statut_lecture,evaluation,id_utilisateur) VALUES(?)',[[...v,u]],c)).insertId;
  if(b.type_ressource) await q('INSERT INTO ressource VALUES(?,?,?)',[id,b.type_ressource,b.version||null],c);
  else{await q('INSERT INTO publication VALUES(?)',[[id,b.annee||null,b.revue||null,b.doi||null,b.pmid||null,b.mots_cles||null]],c);
   let ordre=0;
   for(const a of (b.auteurs||'').split(';').filter(s=>s.trim())){const [nom,prenom='']=a.split(',').map(s=>s.trim());
    const r=await q('INSERT INTO auteur(nom,prenom) VALUES(?,?) ON DUPLICATE KEY UPDATE id_auteur=LAST_INSERT_ID(id_auteur)',[nom,prenom],c);
    await q('INSERT IGNORE INTO ecrit_par VALUES(?,?,?)',[id,r.insertId,++ordre],c);}}
  for(const t of (b.tags||'').split(',').map(s=>s.trim()).filter(Boolean)){
   const r=await q('INSERT INTO tag(libelle) VALUES(?) ON DUPLICATE KEY UPDATE id_tag=LAST_INSERT_ID(id_tag)',[t],c);
   await q('INSERT IGNORE INTO element_tag VALUES(?,?)',[id,r.insertId],c);}
  await c.commit(); res.json({id});
 }catch(e){await c.rollback();throw e;}finally{c.release();}
});
app.post('/api/elements',save); app.put('/api/elements/:id',save);
app.delete('/api/elements/:id',h(async(req,res)=>{await own(req.params.id,req.uid);await q('DELETE FROM element WHERE id_element=?',[req.params.id]);res.json({});}));
app.post('/api/elements/:id/favori',h(async(req,res)=>{await own(req.params.id,req.uid);await q('UPDATE element SET favori=NOT favori WHERE id_element=?',[req.params.id]);res.json({});}));
app.post('/api/elements/:id/notes',h(async(req,res)=>{await own(req.params.id,req.uid);if(!req.body.contenu)stop(400,'Note vide');await q('INSERT INTO note(id_element,contenu) VALUES(?,?)',[req.params.id,req.body.contenu]);res.json({});}));
app.post('/api/collections',h(async(req,res)=>{if(!req.body.nom)stop(400,'Nom requis');await q('INSERT INTO collection(id_utilisateur,nom) VALUES(?,?)',[req.uid,req.body.nom]);res.json({});}));
const droit=async(id,u)=>{if(!(await q(`SELECT 1 FROM collection c LEFT JOIN partage p ON p.id_collection=c.id_collection AND p.id_utilisateur=? WHERE c.id_collection=? AND (c.id_utilisateur=? OR p.droit='édition')`,[u,id,u])).length) stop(403,'Droit d’édition requis');};
app.post('/api/collections/:id/elements',h(async(req,res)=>{await droit(req.params.id,req.uid);await own(req.body.id_element,req.uid);await q('INSERT IGNORE INTO collection_element VALUES(?,?)',[req.params.id,req.body.id_element]);res.json({});}));
app.post('/api/collections/:id/partage',h(async(req,res)=>{
 if(!(await q('SELECT 1 FROM collection WHERE id_collection=? AND id_utilisateur=?',[req.params.id,req.uid])).length) stop(403,'Réservé au créateur');
 const [u]=await q('SELECT id_utilisateur FROM utilisateur WHERE email=?',[req.body.email||'']); if(!u) stop(404,'Aucun compte avec cet e-mail');
 await q('REPLACE INTO partage VALUES(?,?,?)',[req.params.id,u.id_utilisateur,req.body.droit==='édition'?'édition':'lecture']);res.json({});
}));
app.get('/api/doi',h(async(req,res)=>{
 const r=await fetch('https://api.crossref.org/works/'+encodeURIComponent(req.query.doi||'')); if(!r.ok) stop(404,'DOI introuvable');
 const m=(await r.json()).message;
 res.json({titre:m.title?.[0]||'',auteurs:(m.author||[]).map(a=>[a.family||a.name,a.given].filter(Boolean).join(', ')).join('; '),
  annee:m.issued?.['date-parts']?.[0]?.[0]||'',revue:m['container-title']?.[0]||'',url:m.URL||'',resume:(m.abstract||'').replace(/<[^>]+>/g,'')});
}));
require('./admin')(app,q,h,stop);
require('./assistant')(app,q,h,stop);
app.listen(3000,()=>console.log('BiblioBio : http://localhost:3000'));
