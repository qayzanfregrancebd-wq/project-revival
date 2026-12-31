import { createContext, useContext, type ReactNode } from 'react';
import { getRouteApi, Link } from '@tanstack/react-router';
import { contentText, safeContentLink, type WebsiteContent } from '@/lib/website-content';
const rootApi=getRouteApi('__root__');
const PreviewContent=createContext<WebsiteContent | null>(null);
export function WebsiteContentPreview({content,children}:{content:WebsiteContent;children:ReactNode}) { return <PreviewContent.Provider value={content}>{children}</PreviewContent.Provider>; }
export function useWebsiteContent() { const override=useContext(PreviewContent); const data=rootApi.useLoaderData(); return override ?? data.websiteContent; }
export function useContent(section:string) { const content=useWebsiteContent(); return (key:string,fallback='')=>contentText(content,section,key,fallback); }
export function ContentLink({href,children,className}:{href:string;children:ReactNode;className?:string}) {
 const safe=safeContentLink(href) ? href : '/';
 if(safe.startsWith('https://')) return <a href={safe} className={className} rel="noopener noreferrer">{children}</a>;
 const url=new URL(safe,'https://qayzan.invalid');
 return <Link to={url.pathname} search={Object.fromEntries(url.searchParams)} hash={url.hash.slice(1)} className={className}>{children}</Link>;
}
