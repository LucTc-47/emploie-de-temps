import { createFileRoute } from '@tanstack/react-router';
import { VolumesScreen } from '@/components/campus/teaching';
import { metadata } from '@/components/campus/common';
export const Route = createFileRoute('/volumes')({ head: () => metadata('Volumes horaires', 'Suivi des heures prévues, réalisées, annulées, planifiées et restantes.'), component: VolumesScreen });
