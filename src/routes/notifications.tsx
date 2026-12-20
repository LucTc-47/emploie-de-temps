import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { NotificationsScreen } from '@/components/campus/account';
import { metadata } from '@/components/campus/common';

const searchSchema = z.object({ channel: z.string().default('tous').catch('tous'), lecture: z.string().default('tous').catch('tous') });
export const Route = createFileRoute('/notifications')({
  validateSearch: searchSchema,
  head: () => metadata('Notifications', 'Notifications dans l’application et courriels simulés avec état d’envoi et de lecture.'),
  component: NotificationsScreen,
});
