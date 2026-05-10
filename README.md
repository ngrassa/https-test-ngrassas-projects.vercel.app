# SmartMail AI — SaaS Email Generator

SmartMail AI est un générateur d'emails professionnel basé sur l'intelligence artificielle (Mistral AI). Ce projet est une application SaaS complète, prête pour la production, incluant l'authentification, la gestion des crédits et l'intégration des paiements Stripe.

## 🚀 Fonctionnalités

- **Générateur d'IA Premium** : Génération d'emails structurés avec plusieurs tons (Professionnel, Amical, Exécutif, etc.).
- **Authentification Sécurisée** : Système de login/signup via Supabase Auth.
- **Gestion des Crédits** : Chaque utilisateur dispose de crédits pour générer des emails.
- **Monétisation (Stripe)** : Flux de paiement intégré pour passer au plan Pro (crédits illimités).
- **Historique & Templates** : Sauvegarde des emails générés et accès à des modèles prêts à l'emploi.
- **Design Notion-like** : Interface moderne, épurée, avec support du mode Sombre et Clair.

## 🛠️ Stack Technique

- **Frontend** : HTML5, CSS3 (Vanilla), JavaScript (ES6 Modules).
- **Backend** : Vercel Serverless Functions (Node.js).
- **Base de données** : Supabase (PostgreSQL).
- **IA** : Mistral AI API.
- **Paiements** : Stripe API.

## ⚙️ Configuration

Pour faire fonctionner ce projet localement ou en production :

1.  **Supabase** :
    - Créez un projet sur Supabase.
    - Exécutez le script `supabase_setup.sql` dans l'éditeur SQL.
    - Récupérez votre URL et votre Anon Key.
2.  **Mistral AI** :
    - Récupérez une clé API sur le dashboard Mistral.
3.  **Stripe** :
    - Configurez vos clés secrètes et vos webhooks.
4.  **Variables d'Environnement (Vercel)** :
    Configurez les variables suivantes dans votre dashboard Vercel :
    - `MISTRAL_API_KEY`
    - `SUPABASE_URL`
    - `SUPABASE_SERVICE_ROLE_KEY`
    - `STRIPE_SECRET_KEY`
    - `STRIPE_WEBHOOK_SECRET`

## 📦 Installation

```bash
# Installer les dépendances
npm install

# Déployer sur Vercel
npx vercel --prod
```

## 📄 Licence

Distribué sous la licence MIT. Voir `LICENSE` pour plus d'informations.
