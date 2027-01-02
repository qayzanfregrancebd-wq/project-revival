/** Fixed content fields, using the store's original words as the fallback. */
export type ContentValues = Record<string, string>;
export type WebsiteContent = Record<string, ContentValues>;
export type ContentField = { key: string; label: string; value: string; kind: 'text' | 'paragraph' | 'image' | 'link' | 'products' };
export type ContentSection = { id: string; label: string; page: string; fields: ContentField[] };
const text = (key: string, label: string, value: string): ContentField => ({ key, label, value, kind: 'text' });
const paragraph = (key: string, label: string, value: string): ContentField => ({ key, label, value, kind: 'paragraph' });
const image = (key: string, label: string, value: string): ContentField => ({ key, label, value, kind: 'image' });
const link = (key: string, label: string, value: string): ContentField => ({ key, label, value, kind: 'link' });
// The number is part of each saved field name, so Contact stays 5.
const nav: [number,string,string][] = [[0,'Shop','/shop'],[1,'Decants','/decants'],[2,'Offers','/offers'],[3,'Brands','/brands'],[5,'Contact','/contact']];
export const CONTENT_SECTIONS: ContentSection[] = [
 { id:'header', label:'Header & Navigation', page:'Global', fields:[image('logo','Logo',''),text('brand','Brand name','QAYZAN'),text('tagline','Tagline','Fragrance'),text('announcement','Promotional announcement',''),link('announcement_link','Announcement destination','/offers'),...nav.flatMap(([i,n,path])=>[text(`nav_${i}_label`,`${n} navigation label`,n),link(`nav_${i}_link`,`${n} navigation destination`,path)])] },
 { id:'hero',label:'Hero',page:'Home',fields:[image('background','Background image','scene-hero'),...[
 ['The Art of Fragrance','Discover Your','Signature.',"A fragrance is more than a scent. It's an expression of who you are.",'Explore Collection','/shop','bottle-signature'],
 ['New Arrival','Bois','Rouge.','Bold. Passionate. Timeless.','Explore Now','/product/bois-rouge','bottle-bois-rouge'],
 ['Fresh • Aquatic • Aromatic','Hawas','Ice.','A crisp, icy aquatic made for long, warm days.','View Details','/product/hawas-ice','photo-hawas-ice'],
 ['Warm • Sweet • Gourmand','Khamrah','Qahwa.','A coffee-kissed gourmand with a sweet, lingering trail.','View Details','/product/khamrah-qahwa','photo-khamrah-qahwa']
 ].flatMap((s,i)=>[text(`slide_${i}_eyebrow`,`Slide ${i+1} subtitle`,s[0] ?? ''),text(`slide_${i}_l1`,`Slide ${i+1} heading line 1`,s[1] ?? ''),text(`slide_${i}_l2`,`Slide ${i+1} heading line 2`,s[2] ?? ''),paragraph(`slide_${i}_body`,`Slide ${i+1} description`,s[3] ?? ''),text(`slide_${i}_cta`,`Slide ${i+1} button text`,s[4] ?? ''),link(`slide_${i}_link`,`Slide ${i+1} button destination`,s[5] ?? '/shop'),image(`slide_${i}_image`,`Slide ${i+1} product image`,s[6] ?? '')]),text('secondary_text','Secondary button text',''),link('secondary_link','Secondary button destination','/decants')] },
 { id:'marquee',label:'Announcement Strip',page:'Home',fields:[paragraph('items','Items (one per line)','Designer & Niche\nMiddle Eastern\nPerfume Decants\n3ml · 6ml · 10ml · 15ml · 30ml\nCash on Delivery\nDelivery across Bangladesh')] },
 { id:'lifestyle',label:'Lifestyle',page:'Home',fields:[text('heading','Heading',"More than a fragrance. It's a lifestyle."),image('image_0','First image','scene-wood-smoke'),image('image_1','Second image','scene-bois-rouge')] },
 { id:'collections',label:'Collections',page:'Home',fields:[text('eyebrow','Subtitle','Explore'),text('title','Heading','Collections'),...[
 ['Designer & Niche','Explore premium fragrances','Explore','/shop?category=designer','scene-wood-smoke'],['Middle Eastern','Discover oriental fragrances','Discover','/shop?category=middle_eastern','collection-middle-eastern']
 ].flatMap((s,i)=>[text(`card_${i}_title`,`Collection ${i+1} heading`,s[0] ?? ''),text(`card_${i}_sub`,`Collection ${i+1} description`,s[1] ?? ''),text(`card_${i}_cta`,`Collection ${i+1} button text`,s[2] ?? ''),link(`card_${i}_link`,`Collection ${i+1} destination`,s[3] ?? '/shop'),image(`card_${i}_image`,`Collection ${i+1} background image`,s[4] ?? '')]),image('bottle','Designer bottle image','photo-kenzo-homme'),...[['male','Men','Explore masculine fragrances.'],['female','Women','Discover elegant feminine fragrances.'],['unisex','Unisex','Explore fragrances beyond boundaries.']].flatMap(([g,n,d])=>[text(`gender_${g}_title`,`${n} card heading`,n ?? ''),text(`gender_${g}_sub`,`${n} card description`,d ?? ''),text(`gender_${g}_cta`,`${n} card button text`,'Explore'),image(`gender_${g}_image`,`${n} card image (empty: a perfume picture)`,'')])] },
 { id:'loved',label:'Most Loved Scents',page:'Home',fields:[text('title','Heading','Most Loved Scents'),paragraph('description','Description',''),{key:'products',label:'Products in display order',kind:'products',value:''},image('background','Card background','scene-wood-smoke'),text('details','Details button text','View Details'),text('choose','Size button text','Choose size')] },
 { id:'exclusive',label:'Exclusive Offers',page:'Home',fields:[text('eyebrow','Subtitle','Limited time'),text('title','Heading','Exclusive Offers'),paragraph('description','Description','Savings on our decants, applied by themselves in your bag.'),text('cta','Button text','View all offers'),link('link','Button destination','/offers')] },
 { id:'rouge',label:'New Arrival Banner',page:'Home',fields:[text('eyebrow','Subtitle','New Arrival'),text('title','Heading','Bois Rouge'),text('description','Description','Bold. Passionate. Timeless.'),text('cta','Button text','Explore Now'),link('link','Button destination','/product/bois-rouge'),image('background','Background image','scene-bois-rouge'),image('bottle','Product image','bottle-bois-rouge')] },
 { id:'scents',label:'Shop by Scent',page:'Home',fields:[text('eyebrow','Subtitle','Find yours'),text('title','Heading','Shop by Scent'),text('cta','Button prefix','Shop'),...['Woody','Oriental','Fresh','Gourmand','Floral'].flatMap((n,i)=>[image(`scent_${i}_left`,`${n} left image`,['scene-wood-smoke','collection-middle-eastern','note-lavender','note-amber','scene-bois-rouge'][i] ?? ''),image(`scent_${i}_right`,`${n} right image`,['note-cinnamon','note-amber','scene-hero','collection-decants','note-lavender'][i] ?? '')])] },
 { id:'stays',label:'Fragrance Notes',page:'Home',fields:[text('eyebrow','Subtitle','The Essence of Elegance'),text('line1','Heading line 1','A Fragrance'),text('line2','Heading line 2','That Stays.'),paragraph('description','Description','Crafted with the finest ingredients, Qayzan brings you a scent that lingers, inspires, and defines you.'),image('bottle','Product image','bottle-signature'),text('notes_title','Notes heading','Fragrance Notes'),...['Lavender','Cinnamon','Amber'].flatMap((n,i)=>[text(`note_${i}_name`,`Note ${i+1} name`,n),text(`note_${i}_top`,`Note ${i+1} label`,['Top Notes','Middle Notes','Base Notes'][i] ?? ''),image(`note_${i}_image`,`Note ${i+1} image`,['note-lavender','note-cinnamon','note-amber'][i] ?? '')])] },
 { id:'finale',label:'Closing Statement',page:'Home',fields:[text('heading','Heading','An experience beyond the senses.'),image('bottle','Product image','bottle-bois-rouge')] },
 { id:'footer',label:'Footer & Newsletter',page:'Global',fields:[image('logo','Logo',''),text('description','Description','Your Identity. Your Fragrance.'),text('quick_title','Navigation heading','Quick Links'),...nav.slice(0,4).flatMap(([i,n,path])=>[text(`nav_${i}_label`,`${n} navigation label`,n),link(`nav_${i}_link`,`${n} navigation destination`,path)]),text('care_title','Contact heading','Customer Care'),text('contact','Contact button text','Contact Us'),link('contact_link','Contact destination','/contact'),text('bag','Bag button text','Your Bag'),text('whatsapp','WhatsApp button text','WhatsApp'),text('newsletter_heading','Newsletter heading','Join Our Fragrance Journey'),paragraph('newsletter_description','Newsletter description','Get exclusive offers and updates.'),text('newsletter_button','Newsletter button text','Subscribe'),text('copyright','Copyright text','© {year} QAYZAN. All rights reserved.'),text('delivery','Delivery text','Cash on Delivery across Bangladesh'),text('wordmark','Large wordmark','QAYZAN')] }
];
export function valuesFor(section: string, saved: ContentValues = {}): ContentValues {
 const defaults = CONTENT_SECTIONS.find(s=>s.id===section)?.fields ?? [];
 return Object.fromEntries([...defaults.map(f=>[f.key,f.value]),...Object.entries(saved)]);
}
export function contentText(content: WebsiteContent, section: string, key: string, fallback=''): string {
 const value=content[section]?.[key];
 return typeof value==='string' ? value : CONTENT_SECTIONS.find(s=>s.id===section)?.fields.find(f=>f.key===key)?.value ?? fallback;
}
export function safeContentLink(value: string): boolean {
 if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') && !/[\u0000-\u0020]/.test(value)) return true;
 try { return new URL(value).protocol==='https:'; } catch { return false; }
}
export function contentProblem(section: ContentSection, values: ContentValues): string | null {
 for(const f of section.fields) { const value=values[f.key] ?? f.value; if(f.kind==='link' && value && !safeContentLink(value)) return `${f.label}: use a site path starting with / or a full https:// address.`; if(value.length>5000) return `${f.label} is too long.`; }
 return null;
}
export function homeSectionIds(content: WebsiteContent): string[] {
 return CONTENT_SECTIONS.filter(s=>s.page==='Home' && content[s.id]?.['_visible']!=='false').map((s,i)=>({id:s.id,order:Number(content[s.id]?.['_order'] ?? i+1)})).sort((a,b)=>(Number.isFinite(a.order)?a.order:0)-(Number.isFinite(b.order)?b.order:0)).map(s=>s.id);
}
