CREATE DATABASE IF NOT EXISTS bibliobio2 CHARACTER SET utf8mb4;
USE bibliobio2;
CREATE TABLE utilisateur(id_utilisateur INT AUTO_INCREMENT PRIMARY KEY, nom VARCHAR(80) NOT NULL, prenom VARCHAR(80) NOT NULL,
 email VARCHAR(160) NOT NULL UNIQUE, mot_de_passe_hash VARCHAR(100) NOT NULL,
 role ENUM('étudiant','chercheur','admin') DEFAULT 'étudiant', date_inscription TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE categorie(id_categorie INT AUTO_INCREMENT PRIMARY KEY, nom VARCHAR(80) UNIQUE NOT NULL, description VARCHAR(255));
CREATE TABLE element(id_element INT AUTO_INCREMENT PRIMARY KEY, id_utilisateur INT NOT NULL, id_categorie INT,
 titre VARCHAR(300) NOT NULL, resume TEXT, url VARCHAR(400), date_ajout TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 statut_lecture ENUM('à lire','en cours','lu') DEFAULT 'à lire', evaluation TINYINT, favori BOOLEAN DEFAULT 0,
 FOREIGN KEY(id_utilisateur) REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE,
 FOREIGN KEY(id_categorie) REFERENCES categorie(id_categorie) ON DELETE SET NULL);
CREATE TABLE publication(id_element INT PRIMARY KEY, annee INT, revue VARCHAR(200), doi VARCHAR(160), pmid VARCHAR(20), mots_cles VARCHAR(300),
 FOREIGN KEY(id_element) REFERENCES element(id_element) ON DELETE CASCADE);
CREATE TABLE ressource(id_element INT PRIMARY KEY, type_ressource ENUM('outil','base de données','jeu de données','tutoriel','dépôt de code') NOT NULL, version VARCHAR(40),
 FOREIGN KEY(id_element) REFERENCES element(id_element) ON DELETE CASCADE);
CREATE TABLE auteur(id_auteur INT AUTO_INCREMENT PRIMARY KEY, nom VARCHAR(100) NOT NULL, prenom VARCHAR(100) NOT NULL DEFAULT '', UNIQUE(nom,prenom));
CREATE TABLE ecrit_par(id_element INT, id_auteur INT, ordre INT, PRIMARY KEY(id_element,id_auteur),
 FOREIGN KEY(id_element) REFERENCES publication(id_element) ON DELETE CASCADE, FOREIGN KEY(id_auteur) REFERENCES auteur(id_auteur));
CREATE TABLE tag(id_tag INT AUTO_INCREMENT PRIMARY KEY, libelle VARCHAR(60) UNIQUE NOT NULL);
CREATE TABLE element_tag(id_element INT, id_tag INT, PRIMARY KEY(id_element,id_tag),
 FOREIGN KEY(id_element) REFERENCES element(id_element) ON DELETE CASCADE, FOREIGN KEY(id_tag) REFERENCES tag(id_tag));
CREATE TABLE note(id_note INT AUTO_INCREMENT PRIMARY KEY, id_element INT NOT NULL, contenu TEXT NOT NULL, date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(id_element) REFERENCES element(id_element) ON DELETE CASCADE);
CREATE TABLE collection(id_collection INT AUTO_INCREMENT PRIMARY KEY, id_utilisateur INT NOT NULL, nom VARCHAR(100) NOT NULL, description VARCHAR(255),
 date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(id_utilisateur) REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE);
CREATE TABLE collection_element(id_collection INT, id_element INT, PRIMARY KEY(id_collection,id_element),
 FOREIGN KEY(id_collection) REFERENCES collection(id_collection) ON DELETE CASCADE, FOREIGN KEY(id_element) REFERENCES element(id_element) ON DELETE CASCADE);
CREATE TABLE partage(id_collection INT, id_utilisateur INT, droit ENUM('lecture','édition') DEFAULT 'lecture', PRIMARY KEY(id_collection,id_utilisateur),
 FOREIGN KEY(id_collection) REFERENCES collection(id_collection) ON DELETE CASCADE, FOREIGN KEY(id_utilisateur) REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE);
INSERT INTO categorie(nom) VALUES('Génomique'),('Protéomique'),('Métagénomique'),('Alignement'),('Outils');
