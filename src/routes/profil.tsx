import { createFileRoute } from '@tanstack/react-router';
import { ProfileScreen } from '@/components/campus/account';
import { metadata } from '@/components/campus/common';
export const Route = createFileRoute('/profil')({ head: () => metadata('Mon profil', 'Informations du compte local, inscriptions et double authentification simulée.'), component: ProfileScreen });
