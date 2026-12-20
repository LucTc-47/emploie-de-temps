import { useState } from 'react';
import { CalendarPlus, Check, FileCheck2, Move, Plus, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useCampus } from './context';
import { RoleGate } from './layout';
import { CalendarView } from './calendar';
import { Failure, PageHeading, Status, message } from './common';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { addHours, dateLabel, time } from '@/domain/time';
import { quality } from '@/services/constraints';
import type { Session } from '@/domain/model';

export function PlanningsScreen() {
  const { db, user, service } = useCampus();
  const [selectedId, setSelectedId] = useState('');
  const [busy, setBusy] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [moving, setMoving] = useState<Session | null>(null);
  const [date, setDate] = useState('');
  const [start, setStart] = useState('08:00');
  const [room, setRoom] = useState('');

  if (!user) return null;
  const plans = service.visiblePlannings(user.id).sort((a, b) => b.version - a.version);
  const selected = plans.find(plan => plan.id === selectedId) ?? plans.find(plan => plan.active) ?? plans[0];
  const score = selected ? quality(selected) : { score: 0, warnings: [] };

  const generate = async () => {
    if (!selected) return;
    setBusy(true);
    setGenerated(false);
    setError('');
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    try {
      const planning = service.generate(user.id, user.department, selected.semester);
      setSelectedId(planning.id);
      setGenerated(true);
      setErrors([]);
      toast.success(`Proposition version ${planning.version} générée.`);
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  };
  const check = () => {
    if (!selected) return;
    try {
      const result = service.check(user.id, selected.id);
      setErrors(result);
      setError('');
      if (!result.length) toast.success('Toutes les contraintes strictes sont respectées.');
    } catch (cause) {
      setError(message(cause));
    }
  };
  const publish = () => {
    if (!selected) return;
    const result = service.check(user.id, selected.id);
    if (result.length) {
      setErrors(result);
      return;
    }
    if (!window.confirm(`Publier la version ${selected.version} ? La version active actuelle sera archivée.`)) return;
    try {
      service.publish(user.id, selected.id);
      setErrors([]);
      toast.success('Nouvelle version publiée. Les notifications ont été traitées.');
    } catch (cause) {
      setError(message(cause));
    }
  };
  const openMove = (session: Session) => {
    setMoving(session);
    setDate(session.start.slice(0, 10));
    setStart(time(session.start));
    setRoom(session.room);
    setError('');
  };
  const move = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected || !moving) return;
    const af = db.assignments.find(item => item.id === moving.assignment);
    if (!af) return;
    const from = `${date}T${start}`;
    try {
      service.adjust(user.id, selected.id, moving.id, { start: from, end: addHours(from, af.duration), room });
      setMoving(null);
      setErrors([]);
      toast.success('Séance déplacée dans le brouillon.');
    } catch (cause) {
      setError(message(cause));
    }
  };

  return (
    <RoleGate roles={['RESPONSABLE']}>
      <PageHeading
        title="Plannings et versions"
        description="Génération, ajustement, vérification et publication par département et semestre. Les versions archivées sont en lecture seule."
        actions={<button className="btn primary" onClick={() => void generate()} disabled={busy || !selected}><Plus /> Générer une proposition</button>}
      />
      {(busy || generated) && <div className="info-box" aria-live="polite"><strong>{busy ? 'Génération des séances en cours' : 'Génération terminée'}</strong><div className="progress-bar"><span style={{ width: busy ? '65%' : '100%' }} /></div><span>{busy ? 'Placement glouton et contrôle des contraintes strictes.' : `${selected?.sessions.length ?? 0} séances dans la proposition.`}</span></div>}
      <Failure error={error} />
      <div className="planning-layout">
        <section className="panel">
          <div className="panel-heading"><h2>Versions</h2><span className="mono muted">{plans.length}</span></div>
          <div className="version-list">
            {plans.map(plan => <button key={plan.id} className={`version-item ${selected?.id === plan.id ? 'active' : ''}`} onClick={() => { setSelectedId(plan.id); setErrors([]); setError(''); }}><span><strong className="mono">Version {plan.version.toString().padStart(2, '0')}</strong><small>{plan.semester} · {plan.sessions.length} séances</small></span><Status value={plan.status} /></button>)}
          </div>
        </section>
        {selected && <section className="panel version-summary">
          <div className="panel-heading"><div><h2>Version {selected.version}</h2><small>{selected.department} · {selected.semester}</small></div><Status value={selected.status} /></div>
          <dl className="summary-list">
            <div><dt>Publication</dt><dd>{selected.publication ? `${dateLabel(selected.publication)} ${time(selected.publication)}` : 'Non publiée'}</dd></div>
            <div><dt>Version active</dt><dd>{selected.active ? 'Oui' : 'Non'}</dd></div>
            <div><dt>Séances</dt><dd>{selected.sessions.length}</dd></div>
            <div><dt>Score de qualité</dt><dd className="mono">{score.score}/100</dd></div>
          </dl>
          <div className="p-4">
            {score.warnings.length ? score.warnings.map(warning => <p className="warning text-xs" key={warning}>{warning}</p>) : <p className="success text-xs">Aucun avertissement de contrainte souple.</p>}
            <p className="text-[10px] text-muted-foreground mt-2">Le score et les avertissements ne bloquent jamais la publication.</p>
          </div>
          {selected.status === 'BROUILLON' && <div className="actions p-4 border-t border-border"><button className="btn" onClick={check}><ShieldCheck /> Vérifier les contraintes</button><button className="btn primary" onClick={publish}><FileCheck2 /> Publier</button></div>}
        </section>}
      </div>
      {errors.length > 0 && <div className="error-box" role="alert"><strong>Vérification impossible : {errors.length} erreur(s).</strong><ul className="list-disc pl-5 mt-2">{errors.slice(0, 20).map(item => <li key={item}>{item}</li>)}</ul></div>}
      {errors.length === 0 && selected?.status === 'BROUILLON' && <div className="info-box flex gap-2"><Check size={16} /> La publication exige une vérification complète. Aucune publication forcée n’est disponible.</div>}
      {selected && <>
        <section className="panel mt-5">
          <div className="panel-heading"><h2>Séances de la version {selected.version}</h2><span className="text-[11px] text-muted-foreground">{selected.status === 'BROUILLON' ? 'Ajustement manuel disponible' : 'Lecture seule'}</span></div>
          {selected.sessions.length ? <div className="table-wrap"><table><thead><tr><th>Date</th><th>Horaire</th><th>Matière</th><th>Groupe</th><th>Enseignant</th><th>Salle</th><th>État</th><th>Action</th></tr></thead><tbody>{selected.sessions.map(session => {
            const af = db.assignments.find(item => item.id === session.assignment);
            return <tr key={session.id}><td>{dateLabel(session.start)}</td><td className="mono">{time(session.start)}-{time(session.end)}</td><td>{db.subjects.find(item => item.id === af?.subject)?.name}</td><td>{db.groups.find(item => item.id === af?.group)?.name}</td><td>{db.accounts.find(item => item.id === af?.teacher)?.name}</td><td>{db.rooms.find(item => item.id === session.room)?.name}</td><td><Status value={session.status} /></td><td>{selected.status === 'BROUILLON' && session.status === 'PLANIFIEE' ? <button className="btn" onClick={() => openMove(session)} aria-label={`Déplacer la séance ${session.id}`}><Move /> Déplacer</button> : <span className="muted">Aucune</span>}</td></tr>;
          })}</tbody></table></div> : <div className="empty">Ce brouillon ne contient aucune séance. La génération crée une nouvelle version à partir des affectations.</div>}
        </section>
        {selected.sessions.length > 0 && <div className="mt-5"><CalendarView planning={selected} compact /></div>}
      </>}
      <Dialog open={!!moving} onOpenChange={open => { if (!open) setMoving(null); }}>
        <DialogContent className="dialog-content">
          <DialogTitle>Déplacer une séance</DialogTitle>
          <DialogDescription>Les conflits enseignant, groupe et salle sont contrôlés avant l’enregistrement.</DialogDescription>
          {moving && <form onSubmit={move} className="space-y-4">
            <div className="info-box">Séance <span className="mono">{moving.id}</span> · Durée conservée : {db.assignments.find(item => item.id === moving.assignment)?.duration} h.</div>
            <div className="form-grid"><label className="field">Date<input type="date" value={date} onChange={event => setDate(event.target.value)} required /></label><label className="field">Heure de début<input type="time" step={3600} value={start} onChange={event => setStart(event.target.value)} required /></label></div>
            <label className="field">Salle<select value={room} onChange={event => setRoom(event.target.value)}>{db.rooms.filter(item => item.active).map(item => <option key={item.id} value={item.id}>{item.name} · {item.capacity} places · {item.equipment.join(', ')}</option>)}</select></label>
            <Failure error={error} />
            <button className="btn primary" type="submit"><CalendarPlus /> Enregistrer le déplacement</button>
          </form>}
        </DialogContent>
      </Dialog>
    </RoleGate>
  );
}
