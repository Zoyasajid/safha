// One-time: makes the Firestore products match src/data/books.ts (the shop's
// catalogue before books moved to the database): prices, covers, authors, and
// the made-up ISBN / page count / year an early import added. Product ids, SKUs
// and anything else set in the admin are kept. Do not run it again after books
// have been edited in the admin: it would undo those edits.
//
//   node --env-file=.env.local scripts/sync-books.cjs --dry   # preview
//   node --env-file=.env.local scripts/sync-books.cjs         # write
const path=require('path');
const jiti=require('jiti')(__filename,{alias:{'@':path.resolve('src')}});
const {books}=jiti('../src/data/books.ts');
const {cert,initializeApp}=require('firebase-admin/app');const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const db=getFirestore(initializeApp({credential:cert({projectId:process.env.FIREBASE_PROJECT_ID,clientEmail:process.env.FIREBASE_CLIENT_EMAIL,privateKey:process.env.FIREBASE_PRIVATE_KEY.replace(/\n/g,'\n')})}));
const dry=process.argv.includes('--dry');
(async()=>{
 const snap=await db.collection('products').get();
 const bySlug=new Map(snap.docs.map(d=>[d.get('slug'),d]));
 const now=new Date().toISOString();const batch=db.batch();let n=0,missing=[];
 for(const b of books){
  const d=bySlug.get(b.slug);if(!d){missing.push(b.slug);continue}
  const cur=d.data();
  const onSale=b.originalPrice&&b.originalPrice>b.price;
  const cover=b.coverImage||'';
  const images=cover?((cur.images?.[0]?.url===cover)?cur.images:[{id:cur.images?.[0]?.id||d.id+'-cover',url:cover,alt:`${b.title} cover`}]):[];
  const next={
   title:b.title,titleUrdu:b.titleUrdu??FieldValue.delete(),
   shortDescription:b.description.slice(0,160),description:b.description,
   authorId:b.authorId,categoryIds:[...b.categorySlugs],language:b.language,bookType:b.format,
   publisher:b.publisher,isbn:(b.isbn||'').trim(),edition:b.edition,
   publicationDate:Number(b.year)>0?`${b.year}-01-01`:'',pages:Number(b.pages)>0?Number(b.pages):0,
   price:onSale?b.originalPrice:b.price,salePrice:onSale?b.price:FieldValue.delete(),deal:Boolean(onSale),
   stock:Number(b.stock)>0?Number(b.stock):0,images,coverTone:b.coverTone,accent:b.accent,
   featured:!!b.featured,bestseller:!!b.bestseller,newArrival:!!b.newArrival,status:'active',
   rating:Number(b.rating)||0,reviewCount:Number(b.reviewCount)||0,seoDescription:b.description.slice(0,160),
  };
  const changed=Object.keys(next).filter(k=>{const v=next[k];const c=cur[k];return (v instanceof FieldValue)?c!==undefined:JSON.stringify(v)!==JSON.stringify(c)});
  if(!changed.length)continue;
  n++;console.log(b.slug+': '+changed.join(', '));
  const upd={updatedAt:now};changed.forEach(k=>upd[k]=next[k]);
  batch.update(d.ref,upd);
 }
 console.log('\nto update:',n,'| in file but not in db:',missing,'| db docs:',snap.size);
 if(!dry&&n){await batch.commit();console.log('written')}
})().catch(e=>{console.error(e);process.exit(1)})
