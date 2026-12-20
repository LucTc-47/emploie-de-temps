import { beforeEach, describe, expect, it } from 'vitest';
import { MockRepository } from '@/repositories/mock';
import { seed } from '@/repositories/seed';
import { Platform } from '@/services/platform';
import { deadlineError, overlap, sessionErrors, verify, volumes } from '@/services/constraints';
import { addHours, instant } from '@/domain/time';
import type { Session } from '@/domain/model';

let repo: MockRepository;
let service: Platform;
beforeEach(() => { localStorage.clear(); repo = new MockRepository(seed()); service = new Platform(repo); });
const candidate = (patch: Partial<Session> = {}): Session => ({ id:'candidate', assignment:'af1',room:'s1',start:'2026-12-14T08:00',end:'2026-12-14T10:00',status:'PLANIFIEE',reason:'',replaces:'',...patch });

describe('Contraintes strictes', () => {
  it('les données initiales sont cohérentes et sans conflits', () => {
    for (const planning of repo.read().plannings) expect(verify(repo.read(), planning)).toEqual([]);
  });
  it('les créneaux adjacents ne se chevauchent pas', () => {
    expect(overlap(candidate(), candidate({start:'2026-12-14T10:00',end:'2026-12-14T12:00'}))).toBe(false);
    expect(overlap(candidate(), candidate({start:'2026-12-14T09:00',end:'2026-12-14T11:00'}))).toBe(true);
  });
  it('détecte un chevauchement enseignant, groupe et salle', () => {
    expect(sessionErrors(repo.read(), candidate(), [candidate({id:'other'})])).toEqual(expect.arrayContaining(['Chevauchement enseignant.','Chevauchement groupe.','Chevauchement salle.']));
  });
  it('exige la disponibilité pendant toute la durée', () => {
    const db=repo.read(); db.availability=db.availability.filter(a=>!(a.kind==='teacher'&&a.resource==='t1'&&a.day===0));
    db.availability.push({id:'short',kind:'teacher',resource:'t1',day:0,from:8,to:9});
    expect(sessionErrors(db,candidate(),[])).toContain('Enseignant indisponible sur toute la durée.');
  });
  it('vérifie capacité, équipement et durée', () => {
    const db=repo.read(); const room=db.rooms.find(r=>r.id==='s1'); if(!room) throw Error('Salle manquante'); room.capacity=1;
    expect(sessionErrors(db,candidate(),[])).toContain('Capacité de la salle insuffisante.');
    expect(sessionErrors(db,candidate({assignment:'af2'}),[])).toContain('Équipements requis indisponibles.');
    expect(sessionErrors(db,candidate({end:'2026-12-14T09:00'}),[])).toContain('Durée de séance incorrecte.');
  });
  it('bloque avant 24 heures et autorise exactement 24 heures', () => {
    expect(deadlineError('2026-12-14T08:00','2026-12-15T07:59')).not.toBeNull();
    expect(deadlineError('2026-12-14T08:00','2026-12-15T08:00')).toBeNull();
  });
  it('conserve les heures annulées sans double comptage', () => {
    const af=repo.read().assignments[0]; if(!af) throw Error('Affectation manquante');
    const original=candidate({id:'original',status:'ANNULEE'});
    expect(volumes(af,[original])).toMatchObject({canceled:2,planned:0,remaining:30});
    expect(volumes(af,[original,candidate({replaces:'original'})])).toMatchObject({canceled:0,planned:2,remaining:28});
  });
});

describe('Transactions et versions', () => {
  it('annule le jour même avec un motif sans créer de version', () => {
    const before=repo.read().plannings.length; service.cancel('t1','se1','Participation à un jury');
    expect(repo.read().plannings.length).toBe(before);
    expect(repo.read().plannings.find(p=>p.active)?.sessions.find(s=>s.id==='se1')?.status).toBe('ANNULEE');
    expect(repo.read().reports.find(r=>r.session==='se1')?.status).toBe('EN_ATTENTE');
  });
  it('refuse une annulation par un autre enseignant ou sans motif', () => {
    expect(()=>service.cancel('t2','se1','Motif')).toThrow();
    expect(()=>service.cancel('t1','se1',' ')).toThrow('motif');
  });
  it('publie une version complète après validation autonome du report', () => {
    const slot=service.slots('t1','rep1')[0]; if(!slot) throw Error('Créneau manquant');
    expect(instant(slot.start)-instant(repo.read().now)).toBeGreaterThanOrEqual(86400000);
    const previous=structuredClone(repo.read().plannings.find(p=>p.active)); if(!previous) throw Error('Version manquante');
    service.selectSlot('t1','rep1',slot); expect(repo.read().reports.find(r=>r.id==='rep1')?.status).toBe('CRENEAU_SELECTIONNE');
    service.validateReport('t1','rep1'); const db=repo.read(); const active=db.plannings.filter(p=>p.active&&p.department==='Informatique');
    expect(active).toHaveLength(1); expect(active[0]?.version).toBe(3); expect(active[0]?.sessions.length).toBe(previous.sessions.length+1);
    expect(db.plannings.find(p=>p.id===previous.id)?.status).toBe('ARCHIVE');
    expect(db.plannings.find(p=>p.id===previous.id)?.sessions).toEqual(previous.sessions);
    expect(db.reports.find(r=>r.id==='rep1')?.status).toBe('VALIDE');
    expect(db.notices.some(n=>n.recipient==='r1'&&n.type==='PUBLICATION_AUTOMATIQUE')).toBe(true);
  });
  it.each(['failure','unavailable'] as const)('revient en attente et conserve la version active en cas de %s', key => {
    const slot=service.slots('t1','rep1')[0]; if(!slot) throw Error('Créneau manquant'); service.selectSlot('t1','rep1',slot); service.simulation(key,true);
    const previous=structuredClone(repo.read().plannings); const notices=repo.read().notices.length;
    expect(()=>service.validateReport('t1','rep1')).toThrow();
    expect(repo.read().plannings).toEqual(previous); expect(repo.read().notices).toHaveLength(notices);
    expect(repo.read().reports.find(r=>r.id==='rep1')).toMatchObject({status:'EN_ATTENTE',selected:null});
  });
  it('revérifie les 24 heures avec la date de validation', () => {
    const slot=service.slots('t1','rep1')[0]; if(!slot) throw Error('Créneau manquant'); service.selectSlot('t1','rep1',slot); service.demoClock(addHours(slot.start,-23));
    expect(()=>service.validateReport('t1','rep1')).toThrow('24 h'); expect(repo.read().plannings.find(p=>p.active)?.id).toBe('p2');
  });
  it('un échec de courriel ne remet pas la publication en cause', () => {
    service.simulation('emailFailure',true); const draft=service.generate('r1','Informatique','S1'); service.publish('r1',draft.id);
    expect(repo.read().plannings.find(p=>p.active)?.id).toBe(draft.id);
    const failed=repo.read().notices.find(n=>n.channel==='courriel'&&n.recipient==='r1'&&n.delivery==='ECHEC'); if(!failed) throw Error('Courriel manquant');
    service.simulation('emailFailure',false); service.readNotice('r1',failed.id,true);
    expect(repo.read().notices.find(n=>n.id===failed.id)?.delivery).toBe('ENVOYE');
    expect(repo.read().notices.some(n=>n.recipient==='t1'&&n.type==='PUBLICATION')).toBe(true);
  });
  it('effectue un rollback atomique de l’annulation', () => {
    service.simulation('failure',true); const previous=structuredClone(repo.read());
    expect(()=>service.cancel('t1','se1','Motif')).toThrow(); expect(repo.read()).toEqual(previous);
  });
  it('conserve un report sans créneau en attente sans limite', () => {
    service.demoClock('2030-12-14T08:00'); expect(service.slots('t1','rep2')).toEqual([]);
    expect(repo.read().reports.find(r=>r.id==='rep2')?.status).toBe('EN_ATTENTE');
  });
});

describe('Autorisations et comptes', () => {
  it('l’administrateur ne publie pas et le responsable ne valide pas un report', () => {
    expect(()=>service.publish('a1','p3')).toThrow(); expect(()=>service.validateReport('r1','rep1')).toThrow();
    expect(()=>service.auditRows('e1')).toThrow();
  });
  it('l’étudiant est activé et l’enseignant attend validation', () => {
    const student=service.register('Anna Talla','anna@universite.cm','demo','ETUDIANT','g1');
    expect(student.status).toBe('ACTIF'); expect(service.activeGroup(student.id)).toBe('g1');
    const teacher=service.register('Louis Bikoi','louis@universite.cm','demo','ENSEIGNANT','Mathématiques');
    expect(teacher.status).toBe('EN_ATTENTE'); expect(teacher.department).toBe('Mathématiques');
    expect(()=>service.login(teacher.email,'demo')).toThrow('attente'); service.accountStatus('a1',teacher.id,'ACTIF','Inscription vérifiée');
    expect(service.login(teacher.email,'demo').status).toBe('ACTIF');
  });
  it('refuse les comptes rejetés et désactivés et exige le code correct', () => {
    expect(()=>service.login('enseignant7@universite.cm','demo')).toThrow('rejetée');
    expect(()=>service.login('enseignant8@universite.cm','demo')).toThrow('désactivé');
    expect(()=>service.secondFactor('a1','000000')).toThrow(); expect(()=>service.secondFactor('a1','123456')).not.toThrow();
  });
  it('les étudiants ne voient que les séances de leur inscription active', () => {
    expect(service.activeGroup('e1')).toBe('g1');
    const ids=service.visiblePlannings('e1').flatMap(p=>p.sessions).map(s=>repo.read().assignments.find(a=>a.id===s.assignment)?.group);
    expect(new Set(ids)).toEqual(new Set(['g1']));
  });
});

describe('Préservation des versions et des ressources',()=>{
  it('un ancien brouillon ne rétablit pas une séance annulée',()=>{
    const draft=service.generate('r1','Informatique','S1');service.cancel('t1','se1','Motif');
    expect(()=>service.publish('r1',draft.id)).toThrow('obsolète');
    expect(repo.read().plannings.find(p=>p.active)?.sessions.find(s=>s.id==='se1')?.status).toBe('ANNULEE');
  });
  it('enregistre salle et disponibilités dans une seule transaction',()=>{
    const before=structuredClone(repo.read());
    expect(()=>service.saveRoom('a1','s1','Nouvelle salle','Cours',60,['projecteur'],true,[{day:0,from:12,to:18,enabled:true}])).toThrow('incompatible');
    expect(repo.read()).toEqual(before);
  });
  it('accepte les espaces des listes académiques sans supprimer les valeurs existantes',()=>{
    const s=repo.read().structure;
    expect(()=>service.saveStructure('a1',s.faculty,s.year,s.semester,s.departments.map(x=>' '+x+' '),s.fields,s.levels)).not.toThrow();
    expect(repo.read().structure.departments).toEqual(s.departments);
  });
});
