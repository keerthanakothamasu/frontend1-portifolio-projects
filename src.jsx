import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';

const links = {storefront:'Storefront', 'job-tracker':'Job Tracker', 'campus-events':'Campus Events'};
const route = location.pathname.split('/')[1];
function useSaved(key, initial) {
  const [value,setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? initial; } catch { return initial; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },[key,value]);
  return [value,setValue];
}
function Header({name, children}) {
  return <header><a className="brand" href={'/'+route+'/'}>{name}</a><nav aria-label="Portfolio projects">{Object.entries(links).map(([url,label]) => <a href={'/'+url+'/'} aria-current={url===route?'page':undefined} key={url}>{label}</a>)}</nav>{children}</header>;
}
function Modal({title,children,onClose}) {
  const dialog=useRef(null);
  useEffect(() => {dialog.current.showModal();},[]);
  return <dialog ref={dialog} onCancel={onClose}><div className="row"><h2>{title}</h2><button className="quiet" onClick={onClose} aria-label="Close dialog">✕</button></div>{children}</dialog>;
}
const rupees = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
function Store() {
  const [data,setData]=useState(null), [error,setError]=useState(false), [attempt,retry]=useState(0);
  const [cart,setCart]=useSaved('fieldwork-cart',{}), [cartOpen,showCart]=useState(false);
  const [params,setParams]=useState(() => new URLSearchParams(location.search));
  useEffect(() => {
    const controller=new AbortController();
    setError(false);
    fetch('/api/products',{signal:controller.signal}).then(response => {
      if(!response.ok) throw Error('Catalog unavailable');
      return response.json();
    }).then(setData).catch(error => {if(error.name!=='AbortError') setError(true);});
    return () => controller.abort();
  },[attempt]);
  useEffect(() => {
    const sync=()=>setParams(new URLSearchParams(location.search));
    window.addEventListener('popstate',sync);
    return ()=>window.removeEventListener('popstate',sync);
  },[]);
  function change(key,value) {
    const next=new URLSearchParams(params);
    if(value) next.set(key,value); else next.delete(key);
    history[key==='product'?'pushState':'replaceState'](null,'','/storefront/'+(next.size?'?'+next:''));
    setParams(next);
  }
  const category=params.get('category')||'', search=params.get('q')||'', sort=params.get('sort')||'';
  const products=data??[], current=products.find(p=>p.id===params.get('product'));
  const filtered=products.filter(p=>(!category||p.category===category)&&p.name.toLowerCase().includes(search.toLowerCase()));
  if(sort) filtered.sort((a,b)=>sort==='low'?a.price-b.price:b.price-a.price);
  function quantity(id,delta){setCart(existing=>({...existing,[id]:Math.max(0,(existing[id]||0)+delta)}));}
  const inCart=products.filter(p=>cart[p.id]>0);
  const count=Object.values(cart).reduce((a,b)=>a+b,0);
  return <div className="store"><Header name="Fieldwork."><button onClick={()=>showCart(true)}>Bag ({count})</button></Header>
  <main><section className="hero commerce"><div><p className="eyebrow">THE EVERYDAY EDIT</p><h1>Good things<br/>to carry.</h1><p>Everyday essentials for wherever you’re headed.</p><a className="button" href="#catalog">Shop the edit ↓</a></div><img src="/images/bag.jpg" alt="Everyday backpack"/></section>
  <section id="catalog"><div className="row sectionhead"><h2>Shop essentials</h2><span aria-live="polite">{data&&filtered.length+' products'}</span></div>
  <div className="filters"><label>Search products<input type="search" value={search} onChange={e=>change('q',e.target.value)} placeholder="Search the catalog"/></label><label>Category<select value={category} onChange={e=>change('category',e.target.value)}><option value="">All categories</option>{['Footwear','Bags','Accessories'].map(c=><option key={c}>{c}</option>)}</select></label><label>Sort by<select value={sort} onChange={e=>change('sort',e.target.value)}><option value="">Featured</option><option value="low">Price low to high</option><option value="high">Price high to low</option></select></label></div>
  {error?<p role="alert">The catalog couldn’t load. <button onClick={()=>retry(attempt+1)}>Retry</button></p>:!data?<p role="status">Loading products…</p>:!filtered.length?<p>No products match those filters.</p>:<div className="grid">{filtered.map(p=><article className="card" key={p.id}><button className="image-button" onClick={()=>change('product',p.id)} aria-label={'View '+p.name}><img src={p.image} alt={p.name}/></button><div className="cardbody"><p className="eyebrow">{p.category}</p><div className="row"><h3><button className="link-button" onClick={()=>change('product',p.id)}>{p.name}</button></h3><strong>{rupees.format(p.price)}</strong></div><button onClick={()=>quantity(p.id,1)} aria-label={'Add '+p.name+' to bag'}>Add to bag</button></div></article>)}</div>}</section></main>
  {current&&<Modal title={current.name} onClose={()=>change('product','')}><img className="detail-img" src={current.image} alt={current.name}/><p>{current.description}</p><div className="row"><strong>{rupees.format(current.price)}</strong><button onClick={()=>{quantity(current.id,1);change('product','');showCart(true);}}>Add to bag</button></div></Modal>}
  {cartOpen&&<Modal title="Your bag" onClose={()=>showCart(false)}>{!inCart.length?<p>Your bag is empty.</p>:<><ul className="bag">{inCart.map(p=><li className="row" key={p.id}><div><strong>{p.name}</strong><p>{rupees.format(p.price*cart[p.id])}</p></div><div className="actions"><button aria-label={'Decrease '+p.name} onClick={()=>quantity(p.id,-1)}>−</button><span>{cart[p.id]}</span><button aria-label={'Increase '+p.name} onClick={()=>quantity(p.id,1)}>+</button></div></li>)}</ul><div className="row"><strong>Subtotal</strong><strong>{rupees.format(inCart.reduce((total,p)=>total+p.price*cart[p.id],0))}</strong></div></>}</Modal>}
  </div>;
}

const stages=['Applied','Interviewing','Offer','Closed'];
const seed=[
  {id:'demo1',company:'Studio North',role:'Front-End Intern',status:'Interviewing',date:'2026-12-03'},
  {id:'demo2',company:'Papertrail',role:'Web Developer Intern',status:'Applied',date:'2026-12-01'},
  {id:'demo3',company:'Layers Labs',role:'UI Engineering Intern',status:'Applied',date:'2026-12-02'}
];
function Tracker() {
  const [records,setRecords]=useSaved('application-tracker',seed);
  const [search,setSearch]=useState(''), [status,setStatus]=useState(''), [view,setView]=useState('board'), [draft,edit]=useState(null);
  const shown=records.filter(r=>(!status||r.status===status)&&[r.company,r.role].some(v=>v.toLowerCase().includes(search.toLowerCase())));
  function update(record){setRecords(current=>current.some(r=>r.id===record.id)?current.map(r=>r.id===record.id?record:r):[...current,record]);}
  function save(event) {
    event.preventDefault();
    const form=event.currentTarget;
    const data=Object.fromEntries(new FormData(form));
    for(const key of ['company','role']){
      data[key]=data[key].trim();
      if(!data[key]) {form.elements[key].setCustomValidity('Enter a value.');form.reportValidity();return;}
    }
    update({...data,id:draft.id??crypto.randomUUID()});edit(null);
  }
  function card(r) {
    return <article className="application" key={r.id}><h3>{r.role}</h3><p>{r.company}</p><p><time>{r.date||'Date not set'}</time></p><label>Application status<select aria-label={'Status for '+r.company+' '+r.role} value={r.status} onChange={event=>update({...r,status:event.target.value})}>{stages.map(s=><option key={s}>{s}</option>)}</select></label><button className="quiet" aria-label={'Edit '+r.company+' application'} onClick={()=>edit(r)}>Edit</button></article>;
  }
  return <div className="tracker"><Header name="Applyboard."/><main><div className="row tracker-title"><div><h1>Applications</h1><p>Track your search from first application to offer.</p></div><button onClick={()=>edit({company:'',role:'',status:'Applied',date:''})}>+ New application</button></div>
  <div className="stats">{stages.map(s=><button key={s} aria-pressed={status===s} onClick={()=>setStatus(status===s?'':s)}><span>{s}</span><strong>{records.filter(r=>r.status===s).length}</strong></button>)}</div>
  <div className="filters"><label>Search applications<input type="search" placeholder="Company or role" value={search} onChange={e=>setSearch(e.target.value)}/></label><label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All stages</option>{stages.map(s=><option key={s}>{s}</option>)}</select></label><div className="switch"><button aria-pressed={view==='board'} onClick={()=>setView('board')}>Board</button><button aria-pressed={view==='list'} onClick={()=>setView('list')}>List</button></div></div>
  {view==='board'?<div className="board">{stages.filter(s=>!status||s===status).map(s=><section className="column" key={s}><h2>{s}</h2>{shown.filter(r=>r.status===s).map(card)}{!shown.some(r=>r.status===s)&&<p className="empty">No applications</p>}</section>)}</div>:<div className="grid">{shown.length?shown.map(card):<p>No applications match your filters.</p>}</div>}</main>
  {draft&&<Modal title={draft.id?'Edit application':'New application'} onClose={()=>edit(null)}><form onSubmit={save}><label>Company<input name="company" defaultValue={draft.company} required onInput={e=>e.target.setCustomValidity('')}/></label><label>Role<input name="role" defaultValue={draft.role} required onInput={e=>e.target.setCustomValidity('')}/></label><label>Status<select name="status" defaultValue={draft.status}>{stages.map(s=><option key={s}>{s}</option>)}</select></label><label>Application date<input name="date" type="date" defaultValue={draft.date}/></label><div className="row">{draft.id?<button type="button" className="quiet" onClick={()=>{if(confirm('Delete this application?')){setRecords(records.filter(r=>r.id!==draft.id));edit(null);}}}>Delete</button>:<span/>}<button>Save application</button></div></form></Modal>}</div>;
}

const events=[
  {id:'design',name:'Design for the Web',category:'Workshop',date:'16 JAN',schedule:'Saturday, 16 January 2027 · 10:00 AM',venue:'Innovation Lab',image:'/images/workshop.jpg',description:'Work in small teams to turn a sketch into an accessible web page. Bring your laptop and a design idea.'},
  {id:'community',name:'Campus Club Fair',category:'Community',date:'19 JAN',schedule:'Tuesday, 19 January 2027 · 12:00 PM',venue:'Central Quad',image:'/images/campus.jpg',description:'Meet student clubs, explore volunteering opportunities, and find a group to join for the semester.'},
  {id:'music',name:'Open Mic Night',category:'Arts',date:'22 JAN',schedule:'Friday, 22 January 2027 · 5:00 PM',venue:'Student Auditorium',image:'/images/music.jpg',description:'Spend an evening with student musicians, poets, and comedians at the campus auditorium.'}
];
function Campus() {
  const [category,setCategory]=useState('All events');
  const selected=events.find(event=>event.id===location.pathname.split('/')[2]);
  const [step,setStep]=useState(null);
  const [draft,saveDraft]=useSaved('campus-registration-'+(selected?.id??'none'),{name:'',email:''});
  const [registration,saveRegistration]=useSaved('campus-confirmed-'+(selected?.id??'none'),null);
  function review(event){
    event.preventDefault();
    if(!draft.name.trim()){event.currentTarget.elements.name.setCustomValidity('Enter your name.');event.currentTarget.reportValidity();return;}
    setStep('review');
  }
  return <div className="campus"><Header name="CampusLink."/><main>{selected?<><a className="back" href="/campus-events/">← All events</a><section className="hero campus-hero"><div><p className="eyebrow">{selected.category} · {selected.date}</p><h1>{selected.name}</h1><p>{selected.description}</p><p><strong>{selected.schedule}</strong><br/>{selected.venue}</p>{registration?<p role="status">Demo registration confirmed for {registration}.</p>:<button onClick={()=>setStep('details')}>Register for this event</button>}</div><img src={selected.image} alt=""/></section></>:<><section className="hero campus-hero"><div><h1>Find your next campus event.</h1><p>Explore workshops, club meetups, and student performances.</p><a href="#events" className="button">Browse events ↓</a></div><img src="/images/workshop.jpg" alt="Students working together around a table"/></section><section id="events"><div className="row sectionhead"><h2>Upcoming events</h2></div><div className="pills" aria-label="Event categories">{['All events','Workshop','Community','Arts'].map(c=><button aria-pressed={c===category} key={c} onClick={()=>setCategory(c)}>{c}</button>)}</div><div className="grid">{events.filter(e=>category==='All events'||e.category===category).map(event=><article className="card" key={event.id}><a href={'/campus-events/'+event.id+'/'} aria-label={'View '+event.name}><img src={event.image} alt=""/></a><div className="cardbody"><p className="eyebrow">{event.date} · {event.category}</p><h3>{event.name}</h3><p>{event.venue}</p><a href={'/campus-events/'+event.id+'/'}>Event details →</a></div></article>)}</div></section></>}
  </main>{step&&<Modal title={step==='details'?'Registration details':'Review registration'} onClose={()=>setStep(null)}><p>{selected.name} · Demo booking</p>{step==='details'?<form onSubmit={review}><label>Full name<input name="name" autoComplete="name" value={draft.name} onChange={e=>{e.target.setCustomValidity('');saveDraft({...draft,name:e.target.value});}} required/></label><label>Email<input name="email" type="email" autoComplete="email" value={draft.email} onChange={e=>saveDraft({...draft,email:e.target.value})} required/></label><button>Review details</button></form>:<><dl><dt>Name</dt><dd>{draft.name.trim()}</dd><dt>Email</dt><dd>{draft.email}</dd></dl><div className="row"><button className="quiet" onClick={()=>setStep('details')}>Back</button><button onClick={()=>{saveRegistration(draft.name.trim());saveDraft({name:'',email:''});setStep(null);}}>Confirm demo registration</button></div></>}</Modal>}</div>;
}

const screens={storefront:[Store,'Fieldwork Storefront'],'job-tracker':[Tracker,'Applyboard Job Tracker'],'campus-events':[Campus,'CampusLink Events']};
const [App,title]=screens[route]??[()=> <main><h1>Front-end projects</h1>{Object.entries(links).map(([url,label])=><p key={url}><a href={'/'+url+'/'}>{label}</a></p>)}</main>,'Front-end projects'];
document.title=title;
createRoot(document.getElementById('root')).render(<App/>);
