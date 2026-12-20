import type { Database, Session, Planning, Assignment, Slot } from '@/domain/model';
import { dayIndex, hour, instant } from '@/domain/time';
export function overlap(a: Slot, b: Slot): boolean { return instant(a.start) < instant(b.end) && instant(b.start) < instant(a.end); }
export function sessionErrors(db: Database, session: Session, sessions: Session[]): string[] {
  if(session.status==='ANNULEE' || session.status==='NON_REALISEE') return [];
  const errors: string[]=[]; const af=db.assignments.find(a=>a.id===session.assignment); const room=db.rooms.find(r=>r.id===session.room);
  if(!af || !room) return ['Affectation ou salle introuvable.'];
  const teacher=db.accounts.find(a=>a.id===af.teacher); const group=db.groups.find(g=>g.id===af.group);
  if(!teacher || !group || teacher.status!=='ACTIF' || teacher.department!==af.department || group.department!==af.department) errors.push('Affectation pédagogique incohérente.');
  if(!room.active) errors.push('Salle désactivée.');
  if(room.capacity < (group?.size ?? 0)) errors.push('Capacité de la salle insuffisante.');
  if(af.equipment.some(e=>!room.equipment.includes(e))) errors.push('Équipements requis indisponibles.');
  if((instant(session.end)-instant(session.start))/3600000 !== af.duration) errors.push('Durée de séance incorrecte.');
  for(const [kind,resource] of [['teacher',af.teacher],['room',room.id]] as const) {
    const windows=db.availability.filter(a=>a.kind===kind && a.resource===resource && a.day===dayIndex(session.start)).sort((a,b)=>a.from-b.from);
    let covered=hour(session.start); for(const w of windows) if(w.from<=covered && w.to>covered) covered=w.to;
    if(session.start.slice(0,10)!==session.end.slice(0,10) || covered<hour(session.end)) errors.push(kind==='teacher'?'Enseignant indisponible sur toute la durée.':'Salle indisponible sur toute la durée.');
  }
  for(const other of sessions) { if(other.id===session.id || other.status==='ANNULEE' || other.status==='NON_REALISEE' || !overlap(session,other)) continue; const oa=db.assignments.find(a=>a.id===other.assignment); if(oa?.teacher===af.teacher) errors.push('Chevauchement enseignant.'); if(oa?.group===af.group) errors.push('Chevauchement groupe.'); if(other.room===session.room) errors.push('Chevauchement salle.'); }
  return [...new Set(errors)];
}
export function volumes(af: Assignment, sessions: Session[]) { const relevant=sessions.filter(s=>s.assignment===af.id); const realized=relevant.filter(s=>s.status==='REALISEE').length*af.duration; const planned=relevant.filter(s=>s.status==='PLANIFIEE').length*af.duration; const canceled=relevant.filter(s=>s.status==='ANNULEE' && !relevant.some(r=>r.replaces===s.id)).length*af.duration; return {expected:af.volume,realized,planned,canceled,remaining:Math.max(0,af.volume-realized-planned)}; }
export function verify(db: Database, planning: Planning): string[] { const errors=planning.sessions.flatMap(s=>sessionErrors(db,s,planning.sessions).map(e=>`${s.id} : ${e}`)); for(const s of planning.sessions) {const af=db.assignments.find(a=>a.id===s.assignment); if(!af || af.department!==planning.department || af.semester!==planning.semester) errors.push(`${s.id} : Affectation hors du planning.`);} for(const af of db.assignments.filter(a=>a.department===planning.department)) {const v=volumes(af,planning.sessions);if(v.realized+v.planned>v.expected) errors.push(`${af.id} : Volume horaire dépassé.`);} return [...new Set(errors)]; }
export function deadlineError(now: string, start: string): string | null { return instant(start)<instant(now)+86400000 ? 'Le remplacement doit commencer au moins 24 h après la validation du report.' : null; }
export function quality(planning: Planning) { const late=planning.sessions.filter(s=>hour(s.start)<8 || hour(s.end)>17).length; const days=new Map<string,number[]>(); for(const s of planning.sessions.filter(s=>s.status==='PLANIFIEE')) {const key=s.start.slice(0,10);days.set(key,[...(days.get(key)??[]),hour(s.start)]);} const warnings=[]; if(late) warnings.push(`${late} séance(s) tôt ou tard dans la journée.`); if([...days.values()].some(hours=>Math.max(...hours)-Math.min(...hours)>6)) warnings.push('Certaines journées comportent des pauses longues.'); return {score:Math.max(0,100-late*3-warnings.length*5),warnings}; }
