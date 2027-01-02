import { useWebsiteContent } from '@/hooks/use-website-content';
import { homeSectionIds } from '@/lib/website-content';
import { Hero } from './Hero';
import { Marquee } from './Marquee';
import { SmartStrip } from './SmartStrip';
import { Lifestyle } from './Lifestyle';
import { Collections } from './Collections';
import { MostLoved } from './MostLoved';
import { ExclusiveOffers } from './ExclusiveOffers';
import { PerfumeSection } from '@/components/site/PerfumeSection';
import { Fragment } from 'react';
import { BoisRouge } from './BoisRouge';
import { ShopByScent } from './ShopByScent';
import { Stays } from './Stays';
import { Finale } from './Finale';
const sections: Record<string,()=>React.ReactNode> = {hero:Hero,marquee:Marquee,lifestyle:Lifestyle,collections:Collections,loved:MostLoved,exclusive:ExclusiveOffers,rouge:BoisRouge,scents:ShopByScent,stays:Stays,finale:Finale};
export function HomeContent({only}:{only?:string}) {
 const content=useWebsiteContent();
 return <>{homeSectionIds(content).filter(id=>!only || id===only).map(id=>{const Section=sections[id];// The admin preview (only) shows the strip without the sticky behaviour.
 return Section ? <Fragment key={id}>{id==='marquee' && !only ? <SmartStrip><Section/></SmartStrip> : <Section/>}{id==='exclusive' && !only ? <PerfumeSection/> : null}</Fragment> : null;})}</>;
}
