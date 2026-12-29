module.exports=(app,q,h,stop)=>{
 const admin=h(async(req,res)=>{
  const [u]=await q('SELECT role FROM utilisateur WHERE id_utilisateur=?',[req.uid]);
  if(u?.role!=='admin') stop(403,'Réservé à l’administrateur');
  const {action,id,valeur}=req.body||{};
  if(action==='role'){if(id===req.uid)stop(400,'Impossible de changer votre propre rôle');await q('UPDATE utilisateur SET role=? WHERE id_utilisateur=?',[valeur,id]);}
  if(action==='compte'){if(id===req.uid)stop(400,'Impossible de supprimer votre compte');await q('DELETE FROM utilisateur WHERE id_utilisateur=?',[id]);}
  if(action==='categorie'){if(!valeur)stop(400,'Nom requis');await q('INSERT IGNORE INTO categorie(nom) VALUES(?)',[valeur]);}
  if(action==='supCategorie') await q('DELETE FROM categorie WHERE id_categorie=?',[id]);
  if(action==='retirer') await q('DELETE FROM partage WHERE id_collection=?',[id]);
  res.json({
   comptes:await q('SELECT id_utilisateur AS id,prenom,nom,email,role FROM utilisateur'),
   categories:await q('SELECT id_categorie AS id,nom FROM categorie ORDER BY nom'),
   partages:await q('SELECT c.id_collection AS id,c.nom,COUNT(*) AS n FROM partage JOIN collection c USING(id_collection) GROUP BY c.id_collection,c.nom')});
 });
 app.get('/api/admin',admin); app.post('/api/admin',admin);
};
