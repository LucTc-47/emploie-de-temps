import type { Database } from '@/domain/model';
import { seed } from './seed';
export interface Repository { read(): Database; commit(data: Database): void; subscribe(listener: () => void): () => void; }
export class MockRepository implements Repository {
  private data: Database;
  private listeners = new Set<() => void>();
  constructor(data: Database = seed()) { this.data = data; }
  hydrate(): void { const saved = localStorage.getItem('campus-planning-v1'); if(saved) {try {this.data = JSON.parse(saved) as Database;} catch {this.data=seed();}} this.emit(); }
  read(): Database { return this.data; }
  commit(data: Database): void { if(typeof window !== 'undefined') localStorage.setItem('campus-planning-v1',JSON.stringify(data)); this.data = data; this.emit(); }
  subscribe(listener: () => void): () => void { this.listeners.add(listener); return ()=>{this.listeners.delete(listener);}; }
  private emit(): void { this.listeners.forEach(listener=>listener()); }
}
