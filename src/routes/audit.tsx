import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { AuditScreen } from '@/components/campus/audit';
import { metadata } from '@/components/campus/common';

const searchSchema = z.object({ q: z.string().default('').catch(''), action: z.string().default('').catch(''), actor: z.string().default('').catch('') });
export const Route = createFileRoute('/audit')({
  validateSearch: searchSchema,
  head: () => metadata('Journal d’audit', 'Historique filtrable des actions, cibles, motifs et données avant et après.'),
  component: AuditScreen,
});
