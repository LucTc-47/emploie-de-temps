import { createFileRoute } from '@tanstack/react-router';
import { PedagogyScreen } from '@/components/campus/teaching';
import { metadata } from '@/components/campus/common';
export const Route = createFileRoute('/pedagogie')({ head: () => metadata('Données pédagogiques', 'Groupes, matières et affectations pédagogiques du département.'), component: PedagogyScreen });
