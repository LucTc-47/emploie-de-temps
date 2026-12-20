import { useState } from 'react';
import { CalendarCheck, Check, Clock3, RotateCcw, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useCampus } from './context';
import { RoleGate } from './layout';
import { Failure, PageHeading, Status, message } from './common';
import { addHours, dateLabel, time } from '@/domain/time';
import type { Slot } from '@/domain/model';

export function ReportsScreen() {
  const { db, user, service } = useCampus();
  const [selectedId, setSelectedId] = useState('');
  const [error, setError] = useState('');
  if (!user) return null;
  if (!['ENSEIGNANT','RESPONSABLE'].includes(user.role)) return <RoleGate roles={['ENSEIGNANT','RESPONSABLE']}>{null}</RoleGate>;
  const reports = service.visibleReports(user.id);
  const report = reports.find(item => item.id === selectedId) ?? reports.find(item => item.status !== 'VALIDE') ?? reports[0];
  const af = db.assignments.find(item => item.id === report?.assignment);
  const slots = user.role === 'ENSEIGNANT' && report ? service.slots(user.id, report.id) : [];
  const minimum = addHours(db.now, 24);

  const choose = (slot: Slot) => {
    if (!report) return;
    setError('');
    try {
      service.selectSlot(user.id, report.id, slot);
      toast.success('Créneau sélectionné. Vérifiez le délai avant validation.');
    } catch (cause) {
      setError(message(cause));
    }
  };
  const validate = () => {
    if (!report?.selected) return;
    const confirmed = window.confirm(`Valider le remplacement du ${dateLabel(report.selected.start)} à ${time(report.selected.start)} ? Une nouvelle version sera publiée automatiquement.`);
    if (!confirmed) return;
    setError('');
    try {
      service.validateReport(user.id, report.id);
      toast.success('Report validé. La nouvelle version est publiée.');
    } catch (cause) {
      setError(`${message(cause)} L’ancienne version reste active et le report est revenu en attente.`);
    }
  };

  return (
    <RoleGate roles={['ENSEIGNANT', 'RESPONSABLE']}>
      <PageHeading title="Reports de séances" description="Une séance annulée conserve son volume horaire. Le report reste en attente sans limite de durée." />
      <div className="reports-layout">
        <section className="panel">
          <div className="panel-heading"><h2>Reports</h2><span className="mono muted">{reports.length}</span></div>
          {reports.length ? reports.map(item => {
            const assignment = db.assignments.find(value => value.id === item.assignment);
            return <button key={item.id} className={`report-item ${report?.id === item.id ? 'active' : ''}`} onClick={() => { setSelectedId(item.id); setError(''); }}><div><strong>{db.subjects.find(value => value.id === assignment?.subject)?.name}</strong><p>{db.groups.find(value => value.id === assignment?.group)?.name}</p><p>{dateLabel(db.plannings.flatMap(plan => plan.sessions).find(value => value.id === item.session)?.start ?? db.now)}</p></div><Status value={item.status} /></button>;
          }) : <div className="empty">Aucun report dans votre périmètre.</div>}
        </section>
        <section className="panel report-detail">
          {report && af ? <>
            <div className="panel-heading"><div><h2>{db.subjects.find(item => item.id === af.subject)?.name}</h2><small>Report <span className="mono">{report.id}</span></small></div><Status value={report.status} /></div>
            <div className="p-5">
              <dl className="summary-list mb-5">
                <div><dt>Enseignant</dt><dd>{db.accounts.find(item => item.id === af.teacher)?.name}</dd></div>
                <div><dt>Groupe</dt><dd>{db.groups.find(item => item.id === af.group)?.name}</dd></div>
                <div><dt>Durée</dt><dd className="mono">{af.duration} h</dd></div>
                <div><dt>Motif conservé</dt><dd>{report.reason}</dd></div>
                {report.validation && <div><dt>Validation</dt><dd>{dateLabel(report.validation)} à {time(report.validation)}</dd></div>}
              </dl>
              {report.status === 'VALIDE' ? <div className="info-box flex gap-2"><Check size={17} /> Remplacement publié. Le volume annulé n’est pas compté deux fois.</div> : user.role === 'RESPONSABLE' ? <div className="info-box">L’enseignant responsable choisit et valide seul le créneau. Le responsable reçoit une notification informative après publication automatique.</div> : <>
                <div className="rule-box"><Clock3 size={18} /><div><strong>Règle des 24 heures</strong><p>Validation avec l’horloge de démonstration : {dateLabel(db.now)} à {time(db.now)}.</p><p>Début minimal autorisé : <span className="mono">{dateLabel(minimum)} {time(minimum)}</span>.</p><p>Le calcul est revérifié pendant la transaction de validation.</p></div></div>
                {report.noSlots ? <div className="info-box"><strong>Aucun créneau compatible.</strong><p>Ce report reste en attente. Les disponibilités ou les ressources doivent évoluer avant de proposer un remplacement.</p></div> : <>
                  <h3 className="font-sans text-sm font-semibold mt-5">Créneaux compatibles proposés</h3>
                  <p className="text-[11px] text-muted-foreground mb-3">Chevauchements, disponibilités, capacité, équipements et durée sont contrôlés.</p>
                  <div className="slot-grid">{slots.map(slot => <button key={`${slot.start}-${slot.room}`} className={`slot ${report.selected?.start === slot.start && report.selected.room === slot.room ? 'selected' : ''}`} onClick={() => choose(slot)} disabled={report.status === 'CRENEAU_SELECTIONNE'}><span className="font-medium">{dateLabel(slot.start)}</span><span className="mono">{time(slot.start)}-{time(slot.end)}</span><span>{db.rooms.find(item => item.id === slot.room)?.name}</span>{report.selected?.start === slot.start && report.selected.room === slot.room && <Check size={15} />}</button>)}</div>
                  {!slots.length && <div className="empty">Aucun créneau compatible sur les quatorze prochains jours.</div>}
                </>}
                {report.selected && <div className="selection-summary"><div><span className="eyebrow">CRÉNEAU SÉLECTIONNÉ</span><h3>{dateLabel(report.selected.start)}</h3><p className="mono">{time(report.selected.start)}-{time(report.selected.end)} · {db.rooms.find(item => item.id === report.selected?.room)?.name}</p></div><button className="btn primary" onClick={validate}><CalendarCheck /> Confirmer et publier</button></div>}
              </>}
              <Failure error={error} />
            </div>
          </> : <div className="empty">Sélectionnez un report.</div>}
        </section>
      </div>
      {user.role === 'ENSEIGNANT' && <section className="simulation-panel" aria-label="Simulation des incidents"><strong><RotateCcw size={14} className="inline mr-2" />Simulation</strong><label><input type="checkbox" checked={db.simulation.failure} onChange={event => service.simulation('failure', event.target.checked)} /> Simuler une panne en cours de transaction</label><label><input type="checkbox" checked={db.simulation.unavailable} onChange={event => service.simulation('unavailable', event.target.checked)} /> Rendre le créneau indisponible avant la validation</label><label><input type="checkbox" checked={db.simulation.emailFailure} onChange={event => service.simulation('emailFailure', event.target.checked)} /> Simuler un échec d’envoi de courriel</label></section>}
      <div className="info-box flex gap-2 mt-5"><ShieldCheck size={17} /><span>La validation verrouille la version active, revérifie toutes les contraintes, publie une version complète et archive l’ancienne. En cas d’échec, les données précédentes sont conservées.</span></div>
    </RoleGate>
  );
}
