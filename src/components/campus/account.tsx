import { useEffect, useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { Bell, CheckCheck, Mail, MailCheck, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useCampus } from './context';
import { Failure, PageHeading, Status, message } from './common';
import { dateLabel, time } from '@/domain/time';
import { roleLabels } from '@/domain/model';

export function NotificationsScreen() {
  const { user, service } = useCampus();
  const search = useSearch({ from: '/notifications' });
  const navigate = useNavigate({ from: '/notifications' });
  const [error, setError] = useState('');
  if (!user) return null;
  const all = service.notices(user.id);
  const notices = all.filter(notice => (search.channel === 'tous' || notice.channel === search.channel) && (search.lecture === 'tous' || (search.lecture === 'non-lues' ? !notice.read : notice.read)));
  const update = (key: 'channel' | 'lecture', value: string) => { void navigate({ to: '.', search: previous => ({ ...previous, [key]: value }) }); };
  const read = (id: string, retry = false) => {
    try {
      service.readNotice(user.id, id, retry);
      if (retry) toast.success('Nouvelle tentative d’envoi effectuée.');
    } catch (cause) {
      setError(message(cause));
    }
  };
  return <>
    <PageHeading title="Notifications" description="Notifications dans l’application et courriels simulés. Un échec de courriel n’annule jamais une publication." actions={all.some(notice => !notice.read) ? <button className="btn" onClick={() => { for (const notice of all.filter(item => !item.read)) read(notice.id); }}><CheckCheck /> Tout marquer comme lu</button> : undefined} />
    <Failure error={error} />
    <div className="tabs mb-5 px-0"><select className="filter-select" aria-label="Canal de notification" value={search.channel} onChange={event => update('channel', event.target.value)}><option value="tous">Tous les canaux</option><option value="application">Application</option><option value="courriel">Courriel simulé</option></select><select className="filter-select" aria-label="État de lecture" value={search.lecture} onChange={event => update('lecture', event.target.value)}><option value="tous">Tous les états</option><option value="non-lues">Non lues</option><option value="lues">Lues</option></select></div>
    <section className="panel"><div className="panel-heading"><h2>Messages reçus</h2><span className="mono muted">{notices.length}</span></div>{notices.length ? notices.map(notice => <article className={`notice-item ${notice.read ? 'read' : ''}`} key={notice.id}><div className="list-icon">{notice.channel === 'application' ? <Bell /> : <Mail />}</div><div className="min-w-0 flex-1"><div className="flex items-center gap-2 flex-wrap"><h3>{notice.type.replaceAll('_', ' ')}</h3><Status value={notice.delivery} />{!notice.read && <span className="status EN_ATTENTE">Non lue</span>}</div><p>{notice.content}</p><small>{dateLabel(notice.date)} à {time(notice.date)} · {notice.channel === 'application' ? 'Application' : 'Courriel simulé'}</small></div><div className="actions">{notice.channel === 'courriel' && notice.delivery === 'ECHEC' && <button className="btn" onClick={() => read(notice.id, true)}><RotateCcw /> Réessayer</button>}{!notice.read && <button className="btn" onClick={() => read(notice.id)}><MailCheck /> Marquer comme lue</button>}</div></article>) : <div className="empty">Aucune notification pour ces filtres.</div>}</section>
  </>;
}

export function ProfileScreen() {
  const { db, user, service } = useCampus();
  const [name, setName] = useState(user?.name ?? '');
  const [twoFactor, setTwoFactor] = useState(user?.twoFactor ?? false);
  const [error, setError] = useState('');
  useEffect(() => { setName(user?.name ?? ''); setTwoFactor(user?.twoFactor ?? false); }, [user?.id, user?.name, user?.twoFactor]);
  if (!user) return null;
  const mandatory = user.role === 'ADMIN' || user.role === 'RESPONSABLE';
  const enrollments = db.enrollments.filter(item => item.student === user.id);
  const save = (event: React.FormEvent) => {
    event.preventDefault();
    try {
      service.updateProfile(user.id, name, twoFactor);
      toast.success('Profil enregistré.');
      setError('');
    } catch (cause) {
      setError(message(cause));
    }
  };
  return <>
    <PageHeading title="Mon profil" description="Identité du compte local et préférences de double authentification." />
    <div className="profile-layout">
      <section className="panel"><div className="panel-heading"><h2>Informations du compte</h2><Status value={user.status} /></div><form className="form-area space-y-4" onSubmit={save}><label className="field">Nom complet<input value={name} onChange={event => setName(event.target.value)} required /></label><div className="form-grid"><label className="field">Adresse courriel<input value={user.email} disabled /></label><label className="field">Matricule<input className="mono" value={user.matricule} disabled /></label></div><div className="form-grid"><label className="field">Rôle<input value={roleLabels[user.role]} disabled /></label><label className="field">Département<input value={user.department || 'Administration'} disabled /></label></div><Failure error={error} /><button className="btn primary" type="submit"><Save /> Enregistrer le profil</button></form></section>
      <div>
        <section className="panel"><div className="panel-heading"><h2>Sécurité</h2><ShieldCheck size={18} /></div><div className="p-5"><label className="flex items-start gap-3 text-xs"><input type="checkbox" checked={mandatory || twoFactor} disabled={mandatory} onChange={event => setTwoFactor(event.target.checked)} /><span><strong className="block font-medium">Double authentification simulée</strong><span className="text-muted-foreground">{mandatory ? 'Obligatoire pour ce rôle.' : 'Facultative pour ce rôle. Code de démonstration : 123456.'}</span></span></label><p className="text-[10px] text-muted-foreground mt-4">Enregistrez le profil après modification de ce choix.</p></div></section>
        {user.role === 'ETUDIANT' && <section className="panel mt-5"><div className="panel-heading"><h2>Inscriptions</h2></div>{enrollments.map(enrollment => <div className="list-item" key={enrollment.id}><div><h3>{db.groups.find(group => group.id === enrollment.group)?.name}</h3><p>{enrollment.start} au {enrollment.end}</p></div><Status value={enrollment.status} /></div>)}</section>}
      </div>
    </div>
  </>;
}
