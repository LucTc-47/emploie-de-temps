import type { ReactNode } from 'react';
import { labels } from '@/domain/model';
export function Status({value}:{value:string}) {return <span className={`status ${value}`}>{labels[value]??value}</span>;}
export function PageHeading({title,description,actions,eyebrow='GESTION ACADÉMIQUE'}:{title:string;description:string;actions?:ReactNode;eyebrow?:string}){return <><div className="eyebrow">{eyebrow}</div><div className="page-heading"><div><h1>{title}</h1><p className="page-description">{description}</p></div>{actions&&<div className="actions">{actions}</div>}</div></>;}
export function Failure({error}:{error:string}){return error?<div className="error-box" role="alert">{error}</div>:null;}
export function message(error:unknown):string{return error instanceof Error?error.message:'L’opération n’a pas pu être effectuée.';}
export function metadata(title:string,description:string){return {meta:[{title:`${title} | Campus`},{name:'description',content:description},{property:'og:title',content:`${title} | Campus`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]};}
