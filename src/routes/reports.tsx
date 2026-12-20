import { createFileRoute } from '@tanstack/react-router';
import { ReportsScreen } from '@/components/campus/reports';
import { metadata } from '@/components/campus/common';

export const Route = createFileRoute('/reports')({
  head: () => metadata('Reports de séances', 'Choix autonome d’un créneau compatible et validation transactionnelle des reports.'),
  component: ReportsScreen,
});
