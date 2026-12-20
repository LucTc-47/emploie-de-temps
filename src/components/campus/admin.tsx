import { useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { Building2, Check, DoorOpen, Save, ShieldCheck, UserCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { useCampus } from './context';
import { RoleGate } from './layout';
import { Failure, PageHeading, Status, message } from './common';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { roleLabels, type AccountStatus, type Room } from '@/domain/model';

const sections = [
  { id: 'comptes', label: 'Comptes et rôles', icon: UserCheck },
  { id: 'structure', label: 'Structure académique', icon: Building2 },
  { id: 'salles', label: 'Salles et disponibilités', icon: DoorOpen },
];
const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];

export function AdministrationScreen() {
  const { db, user, service } = useCampus();
  const search = useSearch({ from: '/administration' });
  const navigate = useNavigate({ from: '/administration' });
  const section = sections.some(item => item.id === search.section) ? search.section : 'comptes';
  const [target, setTarget] = useState<{ id: string; status: 'ACTIF' | 'REJETE' | 'DESACTIVE' } | null>(null);
  const [reason, setReason] = useState('');
  const [roomId, setRoomId] = useState('');
  const [roomName, setRoomName] = useState('');
  const [roomType, setRoomType] = useState('');
  const [capacity, setCapacity] = useState(0);
  const [equipment, setEquipment] = useState('');
  const [active, setActive] = useState(true);
  const [roomDays, setRoomDays] = useState<Record<number, { enabled: boolean; from: number; to: number }>>({});
  const [faculty, setFaculty] = useState(db.structure.faculty);
  const [year, setYear] = useState(db.structure.year);
  const [semester, setSemester] = useState(db.structure.semester);
  const [departments, setDepartments] = useState(db.structure.departments.join(', '));
  const [fields, setFields] = useState(db.structure.fields.join(', '));
  const [levels, setLevels] = useState(db.structure.levels.join(', '));
  const [error, setError] = useState('');
  if (!user) return null;

  const changeStatus = (event: React.FormEvent) => {
    event.preventDefault();
    if (!target) return;
    try {
      service.accountStatus(user.id, target.id, target.status, reason);
      toast.success('Statut du compte mis à jour.');
      setTarget(null);
      setReason('');
      setError('');
    } catch (cause) {
      setError(message(cause));
    }
  };
  const openRoom = (room: Room) => {
    setRoomId(room.id);
    setRoomName(room.name);
    setRoomType(room.type);
    setCapacity(room.capacity);
    setEquipment(room.equipment.join(', '));
    setActive(room.active);
    setRoomDays(Object.fromEntries(days.map((_, day) => {
      const window = db.availability.find(item => item.kind === 'room' && item.resource === room.id && item.day === day);
      return [day, { enabled: !!window, from: window?.from ?? 8, to: window?.to ?? 18 }];
    })));
    setError('');
  };
  const saveRoom = (event: React.FormEvent) => {
    event.preventDefault();
    try {
      service.saveRoom(user.id, roomId, roomName, roomType, capacity, equipment.split(',').map(item => item.trim()).filter(Boolean), active, Object.entries(roomDays).map(([key,value])=>({day:Number(key),...value})));
      toast.success('Salle et disponibilités enregistrées.');
      setRoomId('');
      setError('');
    } catch (cause) {
      setError(message(cause));
    }
  };
  const saveStructure = (event: React.FormEvent) => {
    event.preventDefault();
    try {
      service.saveStructure(user.id, faculty, year, semester, departments.split(','), fields.split(','), levels.split(','));
      toast.success('Structure académique enregistrée.');
      setError('');
    } catch (cause) {
      setError(message(cause));
    }
  };

  return (
    <RoleGate roles={['ADMIN']}>
      <PageHeading title="Administration" description="Validation des enseignants, structure académique, salles et disponibilités. L’administrateur ne publie pas les plannings ordinaires." />
      <div className="tabs mb-5 px-0" role="tablist" aria-label="Sections d’administration">{sections.map(item => <button key={item.id} className={`tab ${section === item.id ? 'active' : ''}`} role="tab" aria-selected={section === item.id} onClick={() => { void navigate({ to: '.', search: { section: item.id } }); setError(''); }}><item.icon size={14} className="inline mr-2" />{item.label}</button>)}</div>
      <Failure error={error} />
      {section === 'comptes' && <section className="panel">
        <div className="panel-heading"><h2>Comptes et rôles</h2><span className="text-[11px] text-muted-foreground">Les enseignants s’inscrivent eux-mêmes</span></div>
        <div className="info-box m-4">Un compte en attente peut être validé ou rejeté. Un compte enseignant actif peut être désactivé. Aucun compte n’est supprimé.</div>
        <div className="table-wrap"><table><thead><tr><th>Nom</th><th>Matricule</th><th>Rôle</th><th>Département ou groupe</th><th>Statut</th><th>Actions</th></tr></thead><tbody>{db.accounts.map(account => <tr key={account.id}><td><strong className="font-medium">{account.name}</strong><small className="block text-muted-foreground mt-1">{account.email}</small></td><td className="mono">{account.matricule}</td><td>{roleLabels[account.role]}</td><td>{account.department}{account.group && ` · ${db.groups.find(group => group.id === account.group)?.name ?? account.group}`}</td><td><Status value={account.status} /></td><td><div className="actions">{account.role === 'ENSEIGNANT' && account.status === 'EN_ATTENTE' && <><button className="btn" onClick={() => { setTarget({ id: account.id, status: 'ACTIF' }); setReason('Validation de l’inscription enseignant'); }}><Check /> Valider</button><button className="btn danger" onClick={() => { setTarget({ id: account.id, status: 'REJETE' }); setReason(''); }}><X /> Rejeter</button></>}{account.role === 'ENSEIGNANT' && account.status === 'ACTIF' && <button className="btn danger" onClick={() => { setTarget({ id: account.id, status: 'DESACTIVE' }); setReason(''); }}>Désactiver</button>}</div></td></tr>)}</tbody></table></div>
      </section>}
      {section === 'structure' && <section className="panel">
        <div className="panel-heading"><h2>Structure académique</h2><ShieldCheck size={18} /></div>
        <form className="form-area space-y-4" onSubmit={saveStructure}>
          <div className="form-grid"><label className="field">Faculté<input value={faculty} onChange={event => setFaculty(event.target.value)} required /></label><label className="field">Année universitaire<input value={year} onChange={event => setYear(event.target.value)} required /></label></div>
          <label className="field">Semestre en cours<input value={semester} onChange={event => setSemester(event.target.value)} required /></label>
          <label className="field">Départements, séparés par des virgules<textarea rows={2} value={departments} onChange={event => setDepartments(event.target.value)} /></label>
          <label className="field">Filières, séparées par des virgules<textarea rows={2} value={fields} onChange={event => setFields(event.target.value)} /></label>
          <label className="field">Niveaux, séparés par des virgules<input value={levels} onChange={event => setLevels(event.target.value)} /></label>
          <div className="info-box">Les valeurs déjà utilisées ne peuvent pas être supprimées. Vous pouvez les corriger uniquement en conservant leur présence ou ajouter de nouvelles valeurs.</div>
          <button className="btn primary" type="submit"><Save /> Enregistrer la structure</button>
        </form>
      </section>}
      {section === 'salles' && <section className="panel">
        <div className="panel-heading"><h2>Salles et équipements</h2><span className="mono muted">{db.rooms.length} salles</span></div>
        <div className="table-wrap"><table><thead><tr><th>Salle</th><th>Type</th><th>Capacité</th><th>Équipements</th><th>Disponibilités</th><th>État</th><th>Action</th></tr></thead><tbody>{db.rooms.map(room => <tr key={room.id}><td className="font-medium">{room.name}</td><td>{room.type}</td><td className="mono">{room.capacity}</td><td>{room.equipment.join(', ')}</td><td>{db.availability.filter(item => item.kind === 'room' && item.resource === room.id).map(item => `${days[item.day]} ${String(item.from).padStart(2, '0')}:00-${String(item.to).padStart(2, '0')}:00`).join(' · ')}</td><td><Status value={room.active ? 'ACTIF' : 'DESACTIVE'} /></td><td><button className="btn" onClick={() => openRoom(room)}>Modifier</button></td></tr>)}</tbody></table></div>
      </section>}

      <Dialog open={!!target} onOpenChange={open => { if (!open) setTarget(null); }}><DialogContent className="dialog-content"><DialogTitle>{target?.status === 'ACTIF' ? 'Valider l’inscription' : target?.status === 'REJETE' ? 'Rejeter l’inscription' : 'Désactiver le compte'}</DialogTitle><DialogDescription>Le motif est conservé dans le journal d’audit.</DialogDescription><form onSubmit={changeStatus} className="space-y-4"><label className="field">Motif<textarea value={reason} onChange={event => setReason(event.target.value)} rows={3} required /></label><button className={`btn ${target?.status === 'ACTIF' ? 'primary' : 'danger'}`} type="submit">Confirmer le changement de statut</button></form></DialogContent></Dialog>
      <Dialog open={!!roomId} onOpenChange={open => { if (!open) setRoomId(''); }}><DialogContent className="dialog-content max-h-[90vh] overflow-y-auto"><DialogTitle>Modifier la salle</DialogTitle><DialogDescription>Les contraintes des séances publiées sont revérifiées. Une salle n’est jamais supprimée.</DialogDescription><form onSubmit={saveRoom} className="space-y-4"><div className="form-grid"><label className="field">Nom<input value={roomName} onChange={event => setRoomName(event.target.value)} required /></label><label className="field">Type<input value={roomType} onChange={event => setRoomType(event.target.value)} required /></label></div><label className="field">Capacité<input type="number" min={1} value={capacity} onChange={event => setCapacity(Number(event.target.value))} required /></label><label className="field">Équipements, séparés par des virgules<input value={equipment} onChange={event => setEquipment(event.target.value)} /></label><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={active} onChange={event => setActive(event.target.checked)} /> Salle active</label><h3 className="font-sans text-sm font-semibold">Disponibilités hebdomadaires</h3>{days.map((day, index) => { const value = roomDays[index] ?? { enabled: false, from: 8, to: 18 }; return <div className="room-day" key={day}><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={value.enabled} onChange={event => setRoomDays(current => ({ ...current, [index]: { ...value, enabled: event.target.checked } }))} /> {day}</label><label className="field">De<input aria-label={`Début salle ${day}`} type="number" min={0} max={23} value={value.from} onChange={event => setRoomDays(current => ({ ...current, [index]: { ...value, from: Number(event.target.value) } }))} disabled={!value.enabled} /></label><label className="field">À<input aria-label={`Fin salle ${day}`} type="number" min={1} max={24} value={value.to} onChange={event => setRoomDays(current => ({ ...current, [index]: { ...value, to: Number(event.target.value) } }))} disabled={!value.enabled} /></label></div>; })}<Failure error={error} /><button className="btn primary" type="submit"><Save /> Enregistrer la salle</button></form></DialogContent></Dialog>
    </RoleGate>
  );
}
