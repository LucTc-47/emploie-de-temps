export type Role = 'ETUDIANT' | 'ENSEIGNANT' | 'RESPONSABLE' | 'ADMIN';
export type AccountStatus = 'EN_ATTENTE' | 'ACTIF' | 'REJETE' | 'DESACTIVE';
export type SessionStatus = 'PLANIFIEE' | 'REALISEE' | 'ANNULEE' | 'NON_REALISEE';
export type PlanningStatus = 'BROUILLON' | 'PUBLIE' | 'ARCHIVE';
export type ReportStatus = 'EN_ATTENTE' | 'CRENEAU_SELECTIONNE' | 'VALIDE';
export interface Account { id: string; email: string; password: string; name: string; role: Role; status: AccountStatus; department: string; group: string; matricule: string; twoFactor: boolean; }
export interface Group { id: string; name: string; department: string; level: string; size: number; }
export interface Room { id: string; name: string; capacity: number; type: string; equipment: string[]; active: boolean; }
export interface Subject { id: string; name: string; code: string; }
export interface Assignment { id: string; subject: string; teacher: string; group: string; department: string; semester: string; volume: number; duration: number; equipment: string[]; }
export interface Session { id: string; assignment: string; room: string; start: string; end: string; status: SessionStatus; reason: string; replaces: string; }
export interface Planning { id: string; department: string; semester: string; version: number; status: PlanningStatus; active: boolean; publication: string; sessions: Session[]; }
export interface Slot { start: string; end: string; room: string; }
export interface Report { id: string; session: string; assignment: string; department: string; status: ReportStatus; reason: string; validation: string; selected: Slot | null; noSlots: boolean; }
export interface Availability { id: string; kind: 'teacher' | 'room'; resource: string; day: number; from: number; to: number; }
export interface Audit { id: string; actor: string; date: string; action: string; targetType: string; targetId: string; reason: string; before: unknown; after: unknown; }
export interface Notice { id: string; recipient: string; type: string; content: string; date: string; channel: 'application' | 'courriel'; delivery: 'ENVOYE' | 'ECHEC'; read: boolean; }
export interface Enrollment { id: string; student: string; group: string; start: string; end: string; status: 'ACTIVE' | 'TERMINEE'; }
export interface Structure { faculty: string; departments: string[]; fields: string[]; levels: string[]; year: string; semester: string; }
export interface Database { accounts: Account[]; groups: Group[]; rooms: Room[]; subjects: Subject[]; assignments: Assignment[]; plannings: Planning[]; reports: Report[]; availability: Availability[]; audit: Audit[]; notices: Notice[]; enrollments: Enrollment[]; structure: Structure; now: string; simulation: { failure: boolean; unavailable: boolean; emailFailure: boolean }; }
export const roleLabels: Record<Role, string> = { ETUDIANT: 'Étudiant', ENSEIGNANT: 'Enseignant', RESPONSABLE: 'Responsable de département', ADMIN: 'Administrateur' };
export const labels: Record<string, string> = { PLANIFIEE: 'Planifiée', REALISEE: 'Réalisée', ANNULEE: 'Annulée', NON_REALISEE: 'Non réalisée', EN_ATTENTE: 'En attente', CRENEAU_SELECTIONNE: 'Créneau sélectionné', VALIDE: 'Validé', BROUILLON: 'Brouillon', PUBLIE: 'Publié', ARCHIVE: 'Archivé', ACTIF: 'Actif', ACTIVE: 'Active', TERMINEE: 'Terminée', REJETE: 'Rejeté', DESACTIVE: 'Désactivé', ENVOYE: 'Envoyé', ECHEC: 'Échec' };
