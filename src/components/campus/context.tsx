import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Account, Database } from '@/domain/model';
import { MockRepository } from '@/repositories/mock';
import { Platform } from '@/services/platform';
interface Context {db:Database;service:Platform;user:Account|null;setUser:(a:Account|null)=>void;ready:boolean;}
const CampusContext=createContext<Context|null>(null);
export function CampusProvider({children}:{children:ReactNode}) {
  const [repo]=useState(()=>new MockRepository());
  const [service]=useState(()=>new Platform(repo));
  const [db,setDb]=useState(repo.read());
  const [userId,setUserId]=useState<string|null>(() => {
    if (typeof window === 'undefined') return null;
    return window.sessionStorage.getItem('campus-session');
  });
  const [ready,setReady]=useState(false);
  useEffect(()=>{const unsub=repo.subscribe(()=>setDb(repo.read()));repo.hydrate();setReady(true);return unsub;},[repo]);
  const setUser=(account:Account|null)=>{
    const id=account?.id ?? null;
    setUserId(id);
    if (typeof window !== 'undefined') {
      if (id) window.sessionStorage.setItem('campus-session', id);
      else window.sessionStorage.removeItem('campus-session');
    }
  };
  const user=db.accounts.find(a=>a.id===userId)??null;
  return <CampusContext.Provider value={{db,service,user,setUser,ready}}>{children}</CampusContext.Provider>;
}
export function useCampus(): Context {const value=useContext(CampusContext);if(!value) throw Error('Contexte de la plateforme introuvable.');return value;}
