import { createFileRoute } from '@tanstack/react-router';
import { AuthScreen } from '@/components/campus/auth';
import { metadata } from '@/components/campus/common';

export const Route = createFileRoute('/connexion')({
  head: () => metadata('Connexion', 'Connexion, inscription autonome et récupération des comptes locaux de démonstration.'),
  component: AuthScreen,
});
