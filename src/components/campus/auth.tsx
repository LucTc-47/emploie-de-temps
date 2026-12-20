import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { ArrowRight, GraduationCap, KeyRound, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useCampus } from './context';
import { Failure, message } from './common';
import { roleLabels, type Account, type Role } from '@/domain/model';

type Mode = 'connexion' | 'inscription' | 'recuperation';
const demoIds = ['e1', 't1', 'r1', 'a1'];

export function AuthScreen() {
  const { db, service, setUser } = useCampus();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('connexion');
  const [email, setEmail] = useState('responsable@universite.cm');
  const [password, setPassword] = useState('demo');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'ETUDIANT' | 'ENSEIGNANT'>('ETUDIANT');
  const [destination, setDestination] = useState('g1');
  const [code, setCode] = useState('');
  const [pending, setPending] = useState<Account | null>(null);
  const [error, setError] = useState('');

  const changeMode = (next: Mode) => {
    setMode(next);
    setError('');
    setPending(null);
    setCode('');
  };
  const finish = (account: Account) => {
    setUser(account);
    toast.success(`Session ouverte : ${roleLabels[account.role]}.`);
    void navigate({ to: '/' });
  };
  const login = (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      const account = service.login(email, password);
      if (account.twoFactor || account.role === 'ADMIN' || account.role === 'RESPONSABLE') setPending(account);
      else finish(account);
    } catch (cause) {
      setError(message(cause));
    }
  };
  const verify = (event: React.FormEvent) => {
    event.preventDefault();
    try {
      if (!pending) return;
      service.secondFactor(pending.id, code);
      finish(pending);
    } catch (cause) {
      setError(message(cause));
    }
  };
  const register = (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      const account = service.register(name, email, password, role, destination);
      if (account.role === 'ETUDIANT') {
        toast.success('Compte étudiant activé.');
        finish(account);
      } else {
        toast.success('Inscription transmise. Le compte est en attente de validation.');
        changeMode('connexion');
      }
    } catch (cause) {
      setError(message(cause));
    }
  };
  const recover = (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      service.recover(email, code, password);
      toast.success('Mot de passe modifié. Vous pouvez vous connecter.');
      changeMode('connexion');
      setPassword('');
    } catch (cause) {
      setError(message(cause));
    }
  };
  const selectRole = (value: 'ETUDIANT' | 'ENSEIGNANT') => {
    setRole(value);
    setDestination(value === 'ETUDIANT' ? 'g1' : (db.structure.departments[0] ?? ''));
  };

  return (
    <div className="login-layout">
      <section className="login-intro" aria-label="Présentation">
        <div className="flex items-center gap-3">
          <div className="brand-mark bg-card text-primary"><GraduationCap size={24} /></div>
          <div className="brand-name">campus.</div>
        </div>
        <div>
          <div className="eyebrow text-card opacity-70">GESTION ACADÉMIQUE</div>
          <h1>Les emplois du temps, leurs versions et leurs reports.</h1>
          <p>Une plateforme locale de démonstration pour les étudiants, les enseignants, les responsables de département et les administrateurs.</p>
        </div>
        <p className="mono text-[11px]">Africa/Douala · Semaine du lundi · Données locales</p>
      </section>
      <main className="login-form">
        <div className="eyebrow">ACCÈS À LA PLATEFORME</div>
        <h1>{pending ? 'Double authentification' : mode === 'connexion' ? 'Connexion' : mode === 'inscription' ? 'Inscription autonome' : 'Récupération du compte'}</h1>
        <p className="page-description mb-6">
          {pending ? `Saisissez le code reçu pour ${pending.name}.` : 'Utilisez un compte de démonstration ou vos identifiants locaux.'}
        </p>

        {!pending && (
          <div className="tabs mb-6 px-0" role="tablist" aria-label="Accès au compte">
            <button className={`tab ${mode === 'connexion' ? 'active' : ''}`} onClick={() => changeMode('connexion')} role="tab" aria-selected={mode === 'connexion'}>Connexion</button>
            <button className={`tab ${mode === 'inscription' ? 'active' : ''}`} onClick={() => changeMode('inscription')} role="tab" aria-selected={mode === 'inscription'}>Inscription</button>
            <button className={`tab ${mode === 'recuperation' ? 'active' : ''}`} onClick={() => changeMode('recuperation')} role="tab" aria-selected={mode === 'recuperation'}>Mot de passe oublié</button>
          </div>
        )}

        {pending ? (
          <form onSubmit={verify} className="space-y-4">
            <div className="info-box">La double authentification est obligatoire pour les administrateurs et les responsables. Code de démonstration : <span className="mono">123456</span>.</div>
            <label className="field">Code à 6 chiffres<input aria-label="Code à 6 chiffres" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={event => setCode(event.target.value)} autoFocus required /></label>
            <Failure error={error} />
            <button className="btn primary" type="submit">Vérifier et ouvrir la session <ArrowRight /></button>
            <button className="btn" type="button" onClick={() => changeMode('connexion')}>Retour</button>
          </form>
        ) : mode === 'connexion' ? (
          <>
            <form onSubmit={login} className="space-y-4">
              <label className="field">Adresse courriel<input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" required /></label>
              <label className="field">Mot de passe<input type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="current-password" required /></label>
              <Failure error={error} />
              <button className="btn primary" type="submit">Se connecter <ArrowRight /></button>
            </form>
            <section className="demo-accounts" aria-labelledby="demo-title">
              <h2 id="demo-title" className="font-sans text-xs font-semibold">Comptes de démonstration</h2>
              <p className="text-[11px] text-muted-foreground">Mot de passe pour tous les comptes : <span className="mono">demo</span></p>
              {demoIds.map(id => {
                const account = db.accounts.find(item => item.id === id);
                if (!account) return null;
                return <button key={id} type="button" onClick={() => { setEmail(account.email); setPassword('demo'); setError(''); }}><span><strong className="block font-medium">{roleLabels[account.role as Role]}</strong><span className="text-[10px] text-muted-foreground">{account.name} · {account.email}</span></span><span className="text-link">Utiliser</span></button>;
              })}
            </section>
          </>
        ) : mode === 'inscription' ? (
          <form onSubmit={register} className="space-y-4">
            <label className="field">Nom complet<input value={name} onChange={event => setName(event.target.value)} autoComplete="name" required /></label>
            <label className="field">Adresse courriel<input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" required /></label>
            <label className="field">Mot de passe<input type="password" value={password} onChange={event => setPassword(event.target.value)} minLength={4} autoComplete="new-password" required /></label>
            <label className="field">Profil<select value={role} onChange={event => selectRole(event.target.value as 'ETUDIANT' | 'ENSEIGNANT')}><option value="ETUDIANT">Étudiant</option><option value="ENSEIGNANT">Enseignant</option></select></label>
            <label className="field">{role === 'ETUDIANT' ? 'Groupe d’inscription' : 'Département'}<select value={destination} onChange={event => setDestination(event.target.value)}>{role === 'ETUDIANT' ? db.groups.map(group => <option key={group.id} value={group.id}>{group.name}</option>) : db.structure.departments.map(department => <option key={department}>{department}</option>)}</select></label>
            <div className="info-box">{role === 'ETUDIANT' ? 'Le compte étudiant est activé immédiatement.' : 'Le compte enseignant reste en attente jusqu’à la validation de l’administrateur. L’administrateur ne choisit pas votre mot de passe.'}</div>
            <Failure error={error} />
            <button className="btn primary" type="submit"><UserPlus /> Créer le compte</button>
          </form>
        ) : (
          <form onSubmit={recover} className="space-y-4">
            <div className="info-box">La récupération est simulée. Utilisez le code <span className="mono">123456</span> puis choisissez un nouveau mot de passe.</div>
            <label className="field">Adresse courriel<input type="email" value={email} onChange={event => setEmail(event.target.value)} required /></label>
            <label className="field">Code de récupération<input inputMode="numeric" pattern="[0-9]{6}" value={code} onChange={event => setCode(event.target.value)} required /></label>
            <label className="field">Nouveau mot de passe<input type="password" value={password} onChange={event => setPassword(event.target.value)} minLength={4} required /></label>
            <Failure error={error} />
            <button className="btn primary" type="submit"><KeyRound /> Modifier le mot de passe</button>
          </form>
        )}
      </main>
    </div>
  );
}
