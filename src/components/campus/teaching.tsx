import { useState } from 'react';
import { Check, Clock3, Save } from 'lucide-react';
import { toast } from 'sonner';
import { useCampus } from './context';
import { RoleGate } from './layout';
import { Failure, PageHeading, Status, message } from './common';
import { volumes } from '@/services/constraints';

const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];

export function PedagogyScreen() {
  const { db, user, service } = useCampus();
  if (!user) return null;
  const assignments = service.visibleAssignments(user.id);
  const groups = db.groups.filter(group => assignments.some(af => af.group === group.id));
  const subjects = db.subjects.filter(subject => assignments.some(af => af.subject === subject.id));
  const sessions = db.plannings.filter(plan => plan.active).flatMap(plan => plan.sessions);
  return (
    <RoleGate roles={['RESPONSABLE']}>
      <PageHeading title="Données pédagogiques" description="Groupes, matières et affectations du département. Une affectation associe une matière, un enseignant, un groupe et un semestre." />
      <div className="two-panels">
        <section className="panel"><div className="panel-heading"><h2>Groupes</h2><span className="mono muted">{groups.length}</span></div><div className="table-wrap"><table><thead><tr><th>Groupe</th><th>Niveau</th><th>Effectif</th></tr></thead><tbody>{groups.map(group => <tr key={group.id}><td>{group.name}</td><td>{group.level}</td><td className="mono">{group.size}</td></tr>)}</tbody></table></div></section>
        <section className="panel"><div className="panel-heading"><h2>Matières</h2><span className="mono muted">{subjects.length}</span></div><div className="table-wrap"><table><thead><tr><th>Code</th><th>Matière</th></tr></thead><tbody>{subjects.map(subject => <tr key={subject.id}><td className="mono">{subject.code}</td><td>{subject.name}</td></tr>)}</tbody></table></div></section>
      </div>
      <section className="panel mt-5"><div className="panel-heading"><h2>Affectations pédagogiques</h2><span className="text-[11px] text-muted-foreground">Un seul enseignant par affectation</span></div><div className="table-wrap"><table><thead><tr><th>Matière</th><th>Enseignant</th><th>Groupe</th><th>Semestre</th><th>Volume</th><th>Durée</th><th>Équipements</th></tr></thead><tbody>{assignments.map(af => <tr key={af.id}><td><span className="mono muted mr-2">{db.subjects.find(item => item.id === af.subject)?.code}</span>{db.subjects.find(item => item.id === af.subject)?.name}</td><td>{db.accounts.find(item => item.id === af.teacher)?.name}</td><td>{db.groups.find(item => item.id === af.group)?.name}</td><td>{af.semester}</td><td className="mono">{volumes(af, sessions).expected} h</td><td className="mono">{af.duration} h</td><td>{af.equipment.join(', ')}</td></tr>)}</tbody></table></div></section>
    </RoleGate>
  );
}

interface DayForm { enabled: boolean; from: number; to: number }

export function AvailabilityScreen() {
  const { db, user, service } = useCampus();
  const [forms, setForms] = useState<Record<number, DayForm>>(() => Object.fromEntries(days.map((_, day) => {
    const window = db.availability.find(item => item.kind === 'teacher' && item.resource === user?.id && item.day === day);
    return [day, { enabled: !!window, from: window?.from ?? 8, to: window?.to ?? 18 }];
  })));
  const [error, setError] = useState('');
  if (!user) return null;
  const update = (day: number, patch: Partial<DayForm>) => setForms(current => ({ ...current, [day]: { ...(current[day] ?? { enabled: false, from: 8, to: 18 }), ...patch } }));
  const save = (day: number) => {
    const form = forms[day];
    if (!form) return;
    setError('');
    try {
      service.saveAvailability(user.id, day, form.from, form.to, form.enabled);
      toast.success(`Disponibilité du ${days[day]?.toLowerCase()} enregistrée.`);
    } catch (cause) {
      setError(message(cause));
    }
  };
  return (
    <RoleGate roles={['ENSEIGNANT']}>
      <PageHeading title="Mes disponibilités" description="Plages hebdomadaires utilisées pour la génération et les reports. Une modification ne peut pas rendre une séance publiée incompatible." />
      <Failure error={error} />
      <div className="availability-grid">{days.map((label, day) => {
        const form = forms[day] ?? { enabled: false, from: 8, to: 18 };
        return <section className="availability-day" key={label}><h3>{label}</h3><label className="flex items-center gap-2 text-xs mb-4"><input type="checkbox" checked={form.enabled} onChange={event => update(day, { enabled: event.target.checked })} /> Disponible ce jour</label><label className="field">De<input aria-label={`Début ${label}`} type="number" min={0} max={23} step={0.5} value={form.from} onChange={event => update(day, { from: Number(event.target.value) })} disabled={!form.enabled} /></label><label className="field">À<input aria-label={`Fin ${label}`} type="number" min={1} max={24} step={0.5} value={form.to} onChange={event => update(day, { to: Number(event.target.value) })} disabled={!form.enabled} /></label><button className="btn w-full" onClick={() => save(day)}><Save /> Enregistrer</button></section>;
      })}</div>
      <div className="info-box flex gap-2"><Clock3 size={17} /><span>Les plages couvrent toute la durée de la séance. Les contraintes enseignant, groupe et salle restent strictes.</span></div>
    </RoleGate>
  );
}

export function VolumesScreen() {
  const { db, user, service } = useCampus();
  if (!user) return null;
  const rows = service.hourVolumes(user.id);
  return (
    <RoleGate roles={['ENSEIGNANT']}>
      <PageHeading title="Volumes horaires" description="Suivi par affectation. Une heure annulée reste à dispenser et n’est jamais comptée deux fois après son remplacement." />
      <section className="panel"><div className="panel-heading"><h2>Suivi des enseignements</h2><span className="mono muted">{rows.length} affectations</span></div><div className="table-wrap"><table><thead><tr><th>Matière et groupe</th><th>Prévu</th><th>Réalisé</th><th>Annulé à reporter</th><th>Planifié</th><th>Restant</th><th>Progression</th></tr></thead><tbody>{rows.map(({ assignment, expected, realized, canceled, planned, remaining }) => {
        const done = Math.min(100, Math.round(((realized + planned) / expected) * 100));
        return <tr key={assignment.id}><td><strong className="font-medium">{db.subjects.find(item => item.id === assignment.subject)?.name}</strong><small className="block text-muted-foreground mt-1">{db.groups.find(item => item.id === assignment.group)?.name} · {assignment.semester}</small></td><td className="mono">{expected} h</td><td className="mono">{realized} h</td><td className="mono warning">{canceled} h</td><td className="mono success">{planned} h</td><td className="mono">{remaining} h</td><td><div className="w-24"><div className="flex justify-between text-[10px]"><span>{done} %</span>{canceled > 0 && <Status value="EN_ATTENTE" />}</div><div className="progress-bar"><span style={{ width: `${done}%` }} /></div></div></td></tr>;
      })}</tbody></table></div></section>
      <div className="info-box flex gap-2"><Check size={17} /><span>Restant = prévu - réalisé - planifié. Le remplacement devient une nouvelle séance planifiée ; la séance annulée reste conservée dans l’historique.</span></div>
    </RoleGate>
  );
}
