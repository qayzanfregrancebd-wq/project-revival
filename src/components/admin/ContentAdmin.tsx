import { PerfumeSettingsPanel } from "./PerfumeAdmin";
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { CONTENT_SECTIONS, contentProblem, valuesFor, type ContentSection, type ContentValues, type WebsiteContent } from '@/lib/website-content';
import { useStore } from '@/hooks/use-store';
import { useWebsiteContent, WebsiteContentPreview } from '@/hooks/use-website-content';
import { HomeContent } from '@/components/home/HomeContent';
import { Footer } from '@/components/site/Footer';
import { Logo } from '@/components/site/Logo';
import { Pic } from '@/components/site/Pic';
import { MediaPicker } from './MediaLibrary';
import { Labeled, Modal } from './ui';

type ContentRow={section:string;draft:ContentValues;published:ContentValues;published_at:string|null};
export function ContentAdmin() {
 const [search,setSearch]=useState('');
 const [selected,setSelected]=useState('hero');
 const list=useQuery({queryKey:['admin','content'],queryFn:async()=>{const {data,error}=await supabase.from('website_content').select('section,draft,published,published_at').order('section');if(error)throw error;return data as ContentRow[];}});
 const filtered=CONTENT_SECTIONS.filter(s=>`${s.page} ${s.label} ${s.fields.map(f=>`${f.label} ${f.value} ${list.data?.find(r=>r.section===s.id)?.draft[f.key] ?? ''}`).join(' ')}`.toLowerCase().includes(search.toLowerCase()));
 const section=CONTENT_SECTIONS.find(s=>s.id===selected);
 const row=list.data?.find(r=>r.section===selected);
 return <div className="grid gap-5">
  <div><h2 className="font-display text-3xl text-cream">Website Content Management</h2><p className="mt-2 text-sm text-muted-foreground">Edit the homepage, header and footer. Save keeps a private draft; Publish makes that section visible to visitors. Existing words stay unchanged until you publish.</p></div>
  <PerfumeSettingsPanel/>
  <Labeled label="Search website content"><input type="search" className="field" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find a heading, picture or section"/></Labeled>
  <div className="flex flex-wrap gap-2" aria-label="Content sections">{filtered.map(s=><button key={s.id} type="button" aria-pressed={s.id===selected} className={`min-h-11 border px-3 text-sm ${s.id===selected?'border-copper text-copper':'border-border text-muted-foreground'}`} onClick={()=>setSelected(s.id)}>{s.page} · {s.label}</button>)}</div>
  {filtered.length===0?<p className="text-muted-foreground">No content matches your search.</p>:null}
  {list.isLoading?<p role="status">Loading content…</p>:null}
  {list.error?<p role="alert" className="text-destructive">Could not load website content. Please reload the page.</p>:null}
  {section && row?<SectionEditor key={`${selected}-${JSON.stringify(row.draft)}`} section={section} row={row}/>:null}
 </div>;
}
function SectionEditor({section,row}:{section:ContentSection;row:ContentRow}) {
 const qc=useQueryClient();const router=useRouter();const live=useWebsiteContent();const {products}=useStore();
 const [values,setValues]=useState(()=>valuesFor(section.id,row.draft));
 const [error,setError]=useState('');const [preview,setPreview]=useState(false);const [picker,setPicker]=useState<string|null>(null);const [confirm,setConfirm]=useState(false);
 const change=(key:string,value:string)=>{setValues(v=>({...v,[key]:value}));setError('');setConfirm(false);};
 const changed=JSON.stringify(values)!==JSON.stringify(valuesFor(section.id,row.draft));
 const refresh=async()=>{await qc.invalidateQueries({queryKey:['admin','content']});await router.invalidate();};
 const save=useMutation({mutationFn:async(publish:boolean)=>{const problem=contentProblem(section,values);if(problem)throw new Error(problem);const {data,error:e}=await supabase.from('website_content').update({draft:values,updated_at:new Date().toISOString()}).eq('section',section.id).select('section');if(e || data.length===0)throw new Error('The content could not be saved. Please try again.');if(publish){const {error:e}=await supabase.rpc('publish_website_content',{_section:section.id});if(e)throw new Error('The draft was saved, but could not be published. Please try again.');}return publish;},onSuccess:async(published)=>{toast.success(published?'Section published':'Draft saved — the live website is unchanged');setConfirm(false);await refresh();},onError:(e:Error)=>setError(e.message)});
 const draftContent:WebsiteContent={...live,[section.id]:values};
 return <div className="grid gap-5 border border-border bg-card p-4 sm:p-6">
  <div className="flex flex-wrap justify-between gap-3"><div><p className="eyebrow">{section.page}</p><h3 className="mt-1 font-display text-3xl text-cream">{section.label}</h3><p className="mt-2 text-xs text-muted-foreground">{row.published_at?`Last published ${new Date(row.published_at).toLocaleString()}`:'Original website content · not yet edited'}{changed?' · Unsaved changes':''}</p></div></div>
  {section.page==='Home'?<div className="grid items-center gap-4 sm:grid-cols-2"><label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={values['_visible']!=='false'} onChange={e=>change('_visible',String(e.target.checked))}/>Show this section</label><Labeled label="Section order" hint="Lower numbers appear first; equal numbers keep their original order."><input type="number" min={1} max={100} className="field" value={values['_order'] ?? String(CONTENT_SECTIONS.filter(s=>s.page==='Home').findIndex(s=>s.id===section.id)+1)} onChange={e=>change('_order',e.target.value)}/></Labeled></div>:null}
  {section.fields.map(f=>f.kind==='image'?<fieldset key={f.key} className="grid gap-2 border border-border p-3"><legend className="px-1 text-xs uppercase tracking-[0.14em] text-muted-foreground">{f.label}</legend><div className="relative aspect-[4/3] max-w-xs overflow-hidden bg-secondary">{values[f.key]?<Pic name={values[f.key] ?? ''} alt={f.label} sizes="320px" className="absolute inset-0 size-full object-contain"/>:<Logo location={section.id} className="absolute inset-0 m-auto h-24"/>}</div><div className="flex flex-wrap gap-2"><button type="button" className="btn-ghost" onClick={()=>setPicker(f.key)}>{`Choose or upload ${f.label.toLowerCase()}`}</button><button type="button" className="btn-ghost" onClick={()=>change(f.key,f.value)}>Restore original</button></div></fieldset>:f.kind==='products'?<fieldset key={f.key} className="grid gap-3 border border-border p-3"><legend>{f.label}</legend><p className="text-xs text-muted-foreground">No selection uses the featured perfumes. Selected products appear in the order below.</p><div className="flex flex-wrap gap-2">{products.map(p=><label key={p.id} className="flex min-h-11 items-center gap-2 border border-border px-3 text-sm"><input type="checkbox" checked={(values[f.key] ?? '').split(',').includes(p.id)} onChange={e=>{const ids=(values[f.key] ?? '').split(',').filter(Boolean);change(f.key,(e.target.checked?[...ids,p.id]:ids.filter(id=>id!==p.id)).join(','));}}/>{p.name}</label>)}</div><ol className="grid gap-2">{(values[f.key] ?? '').split(',').filter(Boolean).map((id,i,ids)=><li key={id} className="flex items-center justify-between gap-3 text-sm"><span>{i+1}. {products.find(p=>p.id===id)?.name ?? 'Unavailable product'}</span><div className="flex gap-2"><button type="button" className="btn-ghost" disabled={i===0} aria-label={`Move ${products.find(p=>p.id===id)?.name} up`} onClick={()=>{const next=[...ids];const prior=next[i-1];if(prior){next[i-1]=id;next[i]=prior;change(f.key,next.join(','));}}}>Up</button></div></li>)}</ol></fieldset>:<Labeled key={f.key} label={f.label}>{f.kind==='paragraph'?<textarea className="field min-h-24" maxLength={5000} value={values[f.key] ?? f.value} onChange={e=>change(f.key,e.target.value)}/>:<input className="field" maxLength={5000} value={values[f.key] ?? f.value} onChange={e=>change(f.key,e.target.value)}/>}</Labeled>)}
  {error?<p role="alert" className="text-sm text-destructive">{error}</p>:null}
  <div className="sticky bottom-0 flex flex-wrap gap-2 border-t border-border bg-card py-4"><button type="button" className="btn-ghost" disabled={save.isPending} onClick={()=>{setValues(valuesFor(section.id,row.draft));setError('');setConfirm(false);}}>Cancel</button><button type="button" className="btn-ghost" onClick={()=>setPreview(true)}>Preview</button><button type="button" className="btn" disabled={save.isPending} onClick={()=>save.mutate(false)}>{save.isPending?'Saving…':'Save draft'}</button><button type="button" className="btn" disabled={save.isPending} onClick={()=>setConfirm(true)}>Publish</button></div>
  {confirm?<div className="border border-copper p-4"><p className="text-sm text-cream">Publish {section.label}? Visitors will see these changes. Other sections will stay as they are.</p><div className="mt-3 flex gap-2"><button type="button" className="btn" disabled={save.isPending} onClick={()=>save.mutate(true)}>Confirm publish</button><button type="button" className="btn-ghost" onClick={()=>setConfirm(false)}>Keep editing</button></div></div>:null}
  <MediaPicker open={picker!==null} onClose={()=>setPicker(null)} onPick={m=>{if(picker)change(picker,m.url);}}/>
  <Modal open={preview} onClose={()=>setPreview(false)} title="Content preview" description="Private preview of this section. Nothing changes for visitors until you publish."><WebsiteContentPreview content={draftContent}>{section.id==='footer'?<Footer/>:section.id==='header'?<div className="grid gap-4"><Logo eager/><h2>{values['brand']} · {values['tagline']}</h2><p>{values['announcement']}</p><ul>{Array.from({length:6},(_,i)=><li key={i}>{values[`nav_${i}_label`]} → {values[`nav_${i}_link`]}</li>)}</ul></div>:values['_visible']==='false'?<p>This section is hidden.</p>:<HomeContent only={section.id}/>}</WebsiteContentPreview></Modal>
 </div>;
}
