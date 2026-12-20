import { createFileRoute } from '@tanstack/react-router';
import { PlanningsScreen } from '@/components/campus/plannings';
import { metadata } from '@/components/campus/common';

export const Route = createFileRoute('/plannings')({
  head: () => metadata('Plannings et versions', 'Génération, vérification, ajustement et publication des plannings universitaires.'),
  component: PlanningsScreen,
});
