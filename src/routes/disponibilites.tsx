import { createFileRoute } from '@tanstack/react-router';
import { AvailabilityScreen } from '@/components/campus/teaching';
import { metadata } from '@/components/campus/common';
export const Route = createFileRoute('/disponibilites')({ head: () => metadata('Mes disponibilités', 'Plages hebdomadaires de disponibilité de l’enseignant.'), component: AvailabilityScreen });
