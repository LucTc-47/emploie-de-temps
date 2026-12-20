import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { AdministrationScreen } from '@/components/campus/admin';
import { metadata } from '@/components/campus/common';

const searchSchema = z.object({ section: z.string().default('comptes').catch('comptes') });
export const Route = createFileRoute('/administration')({
  validateSearch: searchSchema,
  head: () => metadata('Administration', 'Comptes, structure académique, salles, équipements et disponibilités.'),
  component: AdministrationScreen,
});
