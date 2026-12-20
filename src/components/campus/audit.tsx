import { useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { Eye, Filter, ScrollText } from 'lucide-react';
import { useCampus } from './context';
import { RoleGate } from './layout';
import { PageHeading } from './common';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { dateLabel, time } from '@/domain/time';
import type { Audit } from '@/domain/model';

export function AuditScreen() {
  const { db, user, service } = useCampus();
  const search = useSearch({ from: '/audit' });
  const navigate = useNavigate({ from: '/audit' });
  const [detail, setDetail] = useState<Audit | null>(null);
  if (!user) return null;
  if (user.role !== 'ADMIN') return <RoleGate roles={['ADMIN']}>{null}</RoleGate>;
  const rows = service.auditRows(user.id).filter(row => (!search.action || row.action === search.action) && (!search.actor || row.actor === search.actor) && (!search.q || `${row.targetType} ${row.targetId} ${row.reason}`.toLowerCase().includes(search.q.toLowerCase())));
  const actions = [...new Set(db.audit.map(row => row.action))].sort();
  const actors = db.accounts.filter(account => db.audit.some(row => row.actor === account.id));
  const setFilter = (key: 'q' | 'action' | 'actor', value: string) => { void navigate({ to: '.', search: previous => ({ ...previous, [key]: value }) }); };
  return (
    <RoleGate roles={['ADMIN']}>
      <PageHeading title="Journal d’audit" description="Acteur, date, action, cible, motif et données avant et après chaque opération sensible." />
      <section className="panel">
        <div className="audit-filters"><div className="flex items-center gap-2 text-xs font-medium"><Filter size={15} /> Filtres</div><label className="field">Recherche<input aria-label="Recherche dans l’audit" value={search.q} onChange={event => setFilter('q', event.target.value)} placeholder="Cible ou motif" /></label><label className="field">Action<select aria-label="Filtrer par action" value={search.action} onChange={event => setFilter('action', event.target.value)}><option value="">Toutes les actions</option>{actions.map(action => <option key={action}>{action}</option>)}</select></label><label className="field">Acteur<select aria-label="Filtrer par acteur" value={search.actor} onChange={event => setFilter('actor', event.target.value)}><option value="">Tous les acteurs</option>{actors.map(actor => <option key={actor.id} value={actor.id}>{actor.name}</option>)}</select></label></div>
        <div className="table-wrap"><table><thead><tr><th>Date</th><th>Acteur</th><th>Action</th><th>Cible</th><th>Motif</th><th>Détail</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td className="mono">{dateLabel(row.date)}<small className="block text-muted-foreground">{time(row.date)}</small></td><td>{db.accounts.find(account => account.id === row.actor)?.name ?? row.actor}</td><td><span className="audit-action">{row.action}</span></td><td>{row.targetType}<small className="mono block text-muted-foreground">{row.targetId}</small></td><td>{row.reason}</td><td><button className="btn" aria-label={`Voir l’audit ${row.id}`} onClick={() => setDetail(row)}><Eye /> Voir</button></td></tr>)}</tbody></table>{!rows.length && <div className="empty">Aucune ligne ne correspond aux filtres.</div>}</div>
      </section>
      <div className="info-box flex gap-2"><ScrollText size={17} /><span>{rows.length} ligne(s) affichée(s). Les données historiques sont conservées et les mots de passe ne figurent pas dans le journal.</span></div>
      <Dialog open={!!detail} onOpenChange={open => { if (!open) setDetail(null); }}><DialogContent className="dialog-content"><DialogTitle>Détail de l’opération</DialogTitle><DialogDescription>{detail?.action} · {detail?.targetType} <span className="mono">{detail?.targetId}</span></DialogDescription>{detail && <div className="audit-json"><h3>Données avant</h3><pre>{JSON.stringify(detail.before, null, 2) ?? 'Aucune'}</pre><h3>Données après</h3><pre>{JSON.stringify(detail.after, null, 2) ?? 'Aucune'}</pre></div>}</DialogContent></Dialog>
    </RoleGate>
  );
}
