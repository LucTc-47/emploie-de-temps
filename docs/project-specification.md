# Classflow Campus Planner

# Spécification fonctionnelle et technique

Cette spécification décrit la plateforme de gestion des emplois du temps universitaires, ses règles métier, ses écrans et ses scénarios de démonstration.

Crée une application web complète en React (TypeScript, Vite, Tailwind, composants shadcn/ui restylés) pour une plateforme de gestion des emplois du temps universitaires. Pas de backend pour l'instant : toutes les données sont des données mock locales. Les règles métier vivent dans une couche src/services, l'accès aux données dans src/repositories (interfaces + implémentation mock en mémoire, persistée dans localStorage), pour pouvoir brancher plus tard une API Laravel/MySQL sans toucher aux composants. Interface entièrement en français, heure sur 24 h, fuseau Africa/Douala, semaine commençant le lundi.

# 1. RÈGLES D'ÉCRITURE (strictes)
- Aucun tiret cadratin ni demi-cadratin, nulle part : ni dans l'interface, ni dans les données mock, ni dans les commentaires, ni dans les messages d'erreur. Si un tiret est nécessaire, utiliser uniquement le trait d'union simple "-" (celui de la touche 6 du clavier AZERTY). Plages d'heures : "08:00-10:00".
- Ton sobre et administratif, phrases courtes, vocabulaire du métier (séance, report, version, planning, affectation). Pas de phrases marketing, pas de "Découvrez", "Bienvenue", "Boostez", pas d'emoji.

# 2. DIRECTION VISUELLE (éviter tout motif "généré par IA")
- Polices (Google Fonts) : Newsreader pour les titres, Instrument Sans pour le texte et l'interface, JetBrains Mono pour les horaires, numéros de version et identifiants.
- Palette chaude et mate : fond papier #F5F2EA, surfaces #FBF9F4, texte #1D2420, accent principal vert profond #1F4D3F, accent secondaire terre cuite #B4532A, ocre #B98A2E, gris ardoise #4A5560. Bordures fines de 1 px, rayon de 4 px, ombres quasi inexistantes.
- Interdits : dégradés, violet/indigo, glassmorphism, halos lumineux, icône d'étincelles, grande section hero avec trois cartes d'icônes identiques, cartes de statistiques arrondies avec flèches de tendance, tout centré, grilles de cartes uniformes, lorem ipsum, faux témoignages.
- Préférer : barre latérale fixe, tableaux denses et lisibles, vraie grille de calendrier hebdomadaire, alignement à gauche, hiérarchie typographique forte, icônes Lucide petites et seulement quand elles portent du sens.
- Couleurs d'état (toujours avec le libellé en texte, jamais la couleur seule) : PLANIFIEE vert, REALISEE gris, ANNULEE terre cuite, NON_REALISEE ocre, EN_ATTENTE ocre, CRENEAU_SELECTIONNE ardoise, VALIDE vert, BROUILLON gris, PUBLIE vert, ARCHIVE gris clair.
- Responsive (tableau, mobile), contrastes AA, navigation au clavier, focus visible, messages d'erreur de formulaire compréhensibles.

# 3. ACTEURS ET ACCÈS (RG14)
Quatre rôles : Étudiant, Enseignant, Responsable de département, Administrateur. Chaque rôle ne voit que ses menus et ses données, et les services refusent les opérations non autorisées (pas seulement le masquage en interface).
- Page de connexion avec liste "Comptes de démonstration" (un compte par rôle, mot de passe "demo").
- Inscription autonome : un étudiant crée son compte, activé automatiquement. Un enseignant crée son compte, qui passe en EN_ATTENTE jusqu'à la validation de l'administrateur (RG12). L'administrateur ne crée pas le compte d'un enseignant et ne choisit pas son mot de passe.
- Statuts de compte : EN_ATTENTE, ACTIF, REJETE, DESACTIVE. Un compte non ACTIF ne peut pas se connecter (message explicite selon l'état).
- Double authentification simulée (code à 6 chiffres, valeur de démo 123456) obligatoire pour Administrateur et Responsable, facultative pour Enseignant et Étudiant (activable dans le profil). Écran de récupération de mot de passe simulé.
- Un sélecteur "Changer de compte de démonstration" dans l'en-tête permet de basculer vite entre rôles.

# 4. DONNÉES MOCK (modèle de classes)
Entités et attributs principaux :
Compte(idCompte, email, motDePasse, statut), Etudiant(matricule, nom, prenom), Enseignant(matricule, statutValidation), ResponsableDepartement(fonction), Role(idRole, libelle) ; Faculte, Departement, Filiere, Niveau, Groupe(idGroupe, libelle), AnneeUniversitaire, Semestre, Inscription(idInscription, dateDebut, dateFin, statut) ; Matiere, Enseignement (l'affectation pédagogique : matière + enseignant + groupe + semestre, avec volumeHoraire et dureeSeance ; un seul enseignant par affectation), Salle(capacite, type, equipements), DisponibiliteEnseignant, DisponibiliteSalle ; Planning(numeroVersion, statut, estActif, datePublication), Seance(dateDebut, dateFin, statut), Report(dateValidation, statut, motif), HistoriqueModification(acteur, dateAction, typeAction, typeCible, idCible, motif, donneesAvant, donneesApres), Notification(type, contenu, date) et NotificationDestinataire(destinataire, canal, etatEnvoi, etatLecture).
Volumes à fournir : 1 faculté, 2 départements (Informatique, Mathématiques), 3 niveaux (L1, L2, L3), 4 groupes, 10 matières, 8 enseignants, 10 salles (capacités et équipements variés : projecteur, laboratoire, prises réseau), 12 affectations, 25 étudiants, un semestre en cours.
Cas de démonstration préchargés : un planning Informatique S1 en version 1 ARCHIVE et version 2 PUBLIE (active), environ 30 séances sur la semaine courante ; un planning Mathématiques en BROUILLON sans aucune séance (autorisé) ; un enseignant EN_ATTENTE, un REJETE, un DESACTIVE ; une séance dans moins de 24 h (pour montrer qu'on peut annuler le jour même) ; un report EN_ATTENTE avec créneaux compatibles ; un report EN_ATTENTE sans aucun créneau compatible (reste en attente, RG03) ; un étudiant avec une ancienne inscription terminée et une inscription active. Quelques notifications et lignes d'audit déjà présentes.
Noms francophones plausibles, données cohérentes, aucun chevauchement dans les données initiales.

# 5. HORLOGE DE DÉMONSTRATION
Un petit panneau "Date simulée" (visible en bas de la barre latérale) fixe l'instant courant, par défaut le lundi 14 décembre 2026 à 08:00, modifiable. Toutes les règles de délai utilisent cette horloge.

# 6. RÈGLES DE GESTION À APPLIQUER DANS LES SERVICES
RG01 Seul l'enseignant responsable annule sa séance, à tout moment (y compris le jour même, aucun préavis), motif obligatoire conservé.
RG02 Toute séance annulée donne un report ; le volume horaire reste à dispenser.
RG03 Un report reste EN_ATTENTE sans limite de durée.
RG04 Début du remplacement >= date de validation du report + 24 h (afficher la règle et le calcul dans l'écran de validation, bloquer et expliquer sinon).
RG05 Aucun chevauchement pour l'enseignant, le groupe ou la salle.
RG06 Contrôle des disponibilités sur toute la durée, de la capacité, des équipements, de la durée de séance et des volumes horaires.
RG07 L'enseignant choisit et valide seul un créneau compatible, sans approbation.
RG08 Après validation réussie, création, vérification et publication automatiques d'une nouvelle version du planning.
RG09 Toute modification d'un planning publié crée une nouvelle version complète ; l'ancienne est archivée et conservée en lecture seule. Une seule version publiée active par couple département-semestre.
RG10 Journal d'audit : acteur, date, action, cible (typeCible + idCible, association polymorphe), motif, données avant/après.
RG11 Notifier les utilisateurs concernés ; le responsable reçoit une notification informative lors d'une publication automatique issue d'un report.
RG12 Inscription étudiant autonome, inscription enseignant validée par l'administrateur.
RG13 Les heures annulées ne sont ni perdues ni comptées deux fois (afficher par affectation : prévu, réalisé, annulé à reporter, planifié, restant).
RG14 Accès limité aux autorisations du rôle.
Contraintes strictes : RG05, RG06 et cohérence des affectations, jamais contournables, jamais de publication forcée. Contraintes souples (réduire les longues pauses, équilibrer les journées, éviter créneaux très tôt ou tard, limiter les modifications inutiles) : affichées sous forme de score et d'avertissements, jamais bloquantes.
Données utilisées par les plannings et l'historique : jamais supprimées, seulement archivées ou désactivées.

# 7. MACHINES À ÉTATS (à respecter exactement)
Séance : PLANIFIEE vers REALISEE, ANNULEE ou NON_REALISEE. La séance annulée est conservée dans l'historique ; le remplacement est une nouvelle séance, pas une modification de l'ancienne. L'annulation change le statut de la séance dans la version publiée (sans créer de version) et crée le report ; la création de version a lieu à la validation du report.
Report : EN_ATTENTE vers CRENEAU_SELECTIONNE (choix d'un créneau proposé), puis VALIDE (uniquement après création, vérification et publication réussies de la nouvelle version), ou retour à EN_ATTENTE si la vérification échoue.
Planning : BROUILLON vers PUBLIE (validation des contraintes strictes) vers ARCHIVE (quand une nouvelle version est publiée). Une version publiée n'est jamais modifiée directement : toute évolution dérive de la dernière version publiée.
Compte enseignant : EN_ATTENTE vers ACTIF ou REJETE ; ACTIF vers DESACTIVE.
"Reportée" est seulement un libellé d'affichage d'une séance annulée qui a un report, pas un statut.

# 8. ÉCRANS PAR RÔLE
Étudiant : emploi du temps de son groupe (vue calendrier hebdomadaire, filtres matière/enseignant/salle), export PDF et Excel, notifications, profil (2FA facultative).
Enseignant : son emploi du temps, ses disponibilités hebdomadaires (grille modifiable), annulation d'une de ses séances avec motif, liste de ses reports avec état, écran "Choisir et valider un report" (créneaux compatibles proposés, vérification de la règle des 24 h, confirmation), suivi des volumes horaires, notifications.
Responsable de département : tableau de bord sobre (plannings du département, version active, reports en cours, alertes de conflits), données pédagogiques (groupes, matières, affectations), génération d'un planning par département et semestre, examen et ajustement manuel d'une proposition (déplacer une séance en glisser-déposer ou via formulaire, conflits signalés en direct, bouton "Vérifier les contraintes"), publication ordinaire, liste des versions (consultation en lecture seule des anciennes), notifications dont les publications automatiques liées aux reports.
Administrateur : validation ou rejet des inscriptions d'enseignants, désactivation d'un compte enseignant, structure académique (facultés, départements, filières, niveaux, années, semestres), salles (capacité, type, équipements, disponibilités), comptes et rôles, paramètres globaux, journal d'audit filtrable, vue de supervision. L'administrateur ne publie pas les plannings ordinaires.
Tous : page "Consultation" avec vue calendrier hebdomadaire, états de séance clairement distingués (planifiée, annulée, reportée), export PDF (impression stylée) et export Excel réel généré côté client (bibliothèque xlsx), contenant période, groupe ou département, numéro de version, date de publication.

# 9. SCÉNARIOS DE DÉMONSTRATION JOUABLES DE BOUT EN BOUT
A. Génération et publication : le responsable choisit département et semestre, lance la génération (algorithme glouton qui respecte les contraintes strictes, avec indicateur de progression), obtient un brouillon, l'ajuste, relance la vérification, publie. Publication : transaction (archivage de l'ancienne version, activation de la nouvelle, audit) puis notifications envoyées après la transaction.
B. Annulation : l'enseignant annule une séance avec motif. Transaction atomique : séance ANNULEE, report EN_ATTENTE, audit. En cas d'échec, annulation de la transaction. Notification des étudiants concernés après la transaction.
C. Validation autonome d'un report : choix d'un créneau (CRENEAU_SELECTIONNE), validation. Dans une transaction : verrouillage de la version active, revérification complète des contraintes et du délai de 24 h, copie de toutes les séances dans une nouvelle version, ajout de la séance de remplacement, conservation de la séance annulée, vérification de la nouvelle version, archivage de l'ancienne, publication, report VALIDE, audit. Si une étape échoue : rollback, ancienne version toujours active, report de retour à EN_ATTENTE. Notifications après la réussite (étudiants, enseignant, notification informative au responsable).
Un petit panneau "Simulation" (réservé au mode démonstration) propose : "Simuler une panne en cours de transaction" (montre le rollback), "Rendre le créneau indisponible avant la validation" (montre la revérification sous verrou), "Simuler un échec d'envoi de courriel" (la publication reste valide, l'état d'envoi passe en échec, nouvelle tentative possible).
Notifications : canaux application et courriel (courriel simulé), avec destinataire, type, contenu, date, canal, état d'envoi et de lecture.

# 10. ARCHITECTURE DU CODE
Modules : auth, structure, pedagogie, ressources, planification, reports, versions, notifications, audit, exports. Les composants ne contiennent aucune règle métier. Un utilitaire de transaction (snapshot, commit, rollback) sert aux services. Tests unitaires (Vitest) sur : détection des chevauchements enseignant/groupe/salle, disponibilités, capacité et équipements, règle des 24 h, comptage des volumes horaires sans double comptage, création de version et unicité de la version publiée active, rollback.

# 11. ORDRE DE CONSTRUCTION
1) design system, layout, polices, données mock, auth et rôles ; 2) calendrier et consultation, exports ; 3) génération, ajustement, publication, versions ; 4) annulation et reports avec transactions ; 5) notifications, audit, administration ; 6) tests. Ne rien ajouter qui ne soit pas décrit ici (pas de paiement, pas de chat, pas de modules inventés).
