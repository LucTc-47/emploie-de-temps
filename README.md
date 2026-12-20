# Emploi de temps

Application web de démonstration pour gérer les emplois du temps universitaires, les séances, les reports et les versions de planning. L’interface est en français et les données sont simulées dans le navigateur.

## Fonctionnalités

- Connexion par comptes de démonstration et accès adapté aux rôles.
- Consultation hebdomadaire des emplois du temps et des séances.
- Gestion des plannings, des disponibilités, des annulations et des reports.
- Gestion des comptes, des notifications et du journal d’audit.
- Export des données de planning en Excel et impression au format PDF.
- Persistance des données de démonstration dans le stockage local du navigateur.

> Cette version n’a ni backend ni authentification réelle. N’y stockez pas de données sensibles et ne l’utilisez pas comme service de production.

## Technologies

- React 19 et TypeScript
- TanStack Start et TanStack Router
- Vite et Nitro
- Tailwind CSS 4 et composants Radix UI
- Vitest et Testing Library

## Prérequis

- Node.js 22.12 ou ultérieur
- npm
- Git

## Installation et lancement

```powershell
git clone https://github.com/LucTc-47/emploie-de-temps.git
cd emploie-de-temps
npm ci
npm run dev
```

Ouvrez ensuite <http://127.0.0.1:8080/>. Sans session active, l’application affiche d’abord la page de connexion.

Les comptes de démonstration sont disponibles sur la page de connexion. Le mot de passe de démonstration est `demo`; le code de double authentification simulé est `123456`.

## Variables d’environnement

Aucune variable d’environnement n’est nécessaire pour le fonctionnement local. `.env.example` est fourni à titre de référence. Ne commitez jamais de fichier `.env` ou de secret.

## Structure du projet

```text
src/
  components/   Interface et composants partagés
  domain/       Modèles métier et gestion du temps
  hooks/        Hooks React
  lib/          Utilitaires
  repositories/ Dépôts et données de démonstration
  routes/       Routes TanStack Start
  services/     Règles métier, contraintes et exports
  test/         Tests automatisés
docs/           Spécification fonctionnelle et technique
public/         Ressources statiques
```

La spécification produit complète est conservée dans [`docs/project-specification.md`](./docs/project-specification.md).

## Scripts disponibles

| Commande | Description |
| --- | --- |
| `npm run dev` | Lance le serveur de développement |
| `npm run build` | Produit le build de production |
| `npm run build:dev` | Produit un build en mode développement |
| `npm run preview` | Prévisualise le build |
| `npm test` | Exécute les tests une fois |
| `npm run test:watch` | Exécute les tests en mode surveillance |
| `npm run lint` | Vérifie le code avec ESLint |
| `npm run format` | Formate les fichiers avec Prettier |

## Aperçu

Aucune capture d’écran n’est incluse pour le moment. Lancez l’application en local pour consulter l’interface.

## Contribuer

1. Créez une issue pour décrire le changement ou le problème.
2. Créez une branche dédiée à partir de `main`.
3. Gardez les règles métier dans `src/services` et les accès aux données dans `src/repositories`.
4. Ajoutez ou mettez à jour les tests concernés.
5. Avant d’ouvrir une pull request, exécutez `npm test` et `npm run build`, puis vérifiez `npm run lint`.
6. Décrivez le comportement modifié et les vérifications effectuées dans la pull request.

Ne poussez pas directement sur `main`. Les contributions doivent passer par une pull request relue.

## Style et commits

- Respectez le formatage existant et les diagnostics ESLint.
- Préférez des changements ciblés et des tests portant sur le comportement ajouté ou corrigé.
- Utilisez des messages de commit courts au format Conventional Commits, par exemple `feat: ajouter le filtre par groupe` ou `fix: corriger le retour à la connexion`.

## Licence

Aucune licence n’a encore été choisie pour ce projet. Tous droits réservés tant qu’un fichier de licence n’a pas été ajouté. Choisissez une licence avant d’autoriser la réutilisation publique du code.

## Crédits

Le projet utilise React, TanStack, Vite, Nitro, Tailwind CSS, Radix UI, Lucide, Vitest et les bibliothèques listées dans [`package.json`](./package.json).
