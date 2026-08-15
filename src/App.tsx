import { createContext, useContext, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, ensureDefaults, type AppLanguage, type AppTheme, type NeedLevel, type Priority, type Transaction, type WalletKind } from './db'
import { ariary, computeBudget, localDateISO, riskLabel, todayISO, walletBalances } from './utils'
import { cancelLocalReminder, nativeNotificationsAvailable, scheduleLocalReminder, syncPendingReminders } from './notifications'
import { categoryLabel, formatDate, needLevelLabel, priorityLabel, translateDynamic, ui, walletKindLabel } from './i18n'

type Tab = 'home' | 'budget' | 'trosa' | 'foyer' | 'plus'
const expenseCategories = ['Nourriture','Marché','Transport','Téléphone','Santé','Maison','Écolage','Loyer','Électricité','Eau','Internet','Loisir','Autre']
const incomeCategories = ['Salaire','Vente','Prime','Travail / Service','Remboursement reçu','Mobile Money reçu','Aide / Cadeau','Autre revenu']
const walletKinds: {value: WalletKind; label: string}[] = [
  {value:'cash',label:'Espèces'},{value:'mvola',label:'MVola'},{value:'orange',label:'Orange Money'},
  {value:'airtel',label:'Airtel Money'},{value:'bank',label:'Banque'},{value:'other',label:'Autre'}
]

const LanguageContext = createContext<AppLanguage>('fr')
const useLang = () => useContext(LanguageContext)


const originalText = new WeakMap<Node,string>()
const originalPlaceholder = new WeakMap<Element,string>()

function LocalizationPass({language}:{language:AppLanguage}) {
  useEffect(()=>{
    document.documentElement.lang = language === 'mg' ? 'mg' : 'fr'

    const localizeTextNode=(node:Node)=>{
      const parent=node.parentElement
      if(!parent || ['SCRIPT','STYLE','TEXTAREA'].includes(parent.tagName) || (parent.tagName==='OPTION' && !parent.hasAttribute('value'))) return

      const current=node.textContent ?? ''
      if(!current.trim()) return

      if(language==='fr'){
        const source=originalText.get(node)
        if(source!==undefined && current!==source) node.textContent=source
        return
      }

      let source=originalText.get(node)
      if(source===undefined){
        source=current
        const translated=ui(current.trim(),'mg')
        if(translated===current.trim()) return
        originalText.set(node,source)
      } else {
        const sourceTrim=source.trim()
        const expected=source.replace(sourceTrim,ui(sourceTrim,'mg'))
        // Si React a remplacé le texte pendant que Malagasy est actif,
        // le nouveau texte français devient la nouvelle source à mémoriser.
        if(current!==expected && current!==source){
          const candidate=current.trim()
          if(ui(candidate,'mg')!==candidate){
            source=current
            originalText.set(node,source)
          }
        }
      }

      const trimmed=source.trim()
      const translated=ui(trimmed,'mg')
      const next=source.replace(trimmed,translated)
      if(node.textContent!==next) node.textContent=next
    }

    const localizePlaceholder=(el:Element)=>{
      const input=el as HTMLInputElement
      const current=input.getAttribute('placeholder') ?? ''
      if(!current) return

      if(language==='fr'){
        const source=originalPlaceholder.get(el)
        if(source!==undefined && current!==source) input.setAttribute('placeholder',source)
        return
      }

      let source=originalPlaceholder.get(el)
      if(source===undefined){
        source=current
        const translated=ui(source,'mg')
        if(translated===source) return
        originalPlaceholder.set(el,source)
      }
      const translated=ui(source,'mg')
      if(current!==translated) input.setAttribute('placeholder',translated)
    }

    const localizeTree=(rootNode:ParentNode)=>{
      const walker=document.createTreeWalker(rootNode,NodeFilter.SHOW_TEXT)
      let node:Node|null
      while((node=walker.nextNode())) localizeTextNode(node)
      rootNode.querySelectorAll?.('input[placeholder]').forEach(localizePlaceholder)
    }

    localizeTree(document.body)

    const observer=new MutationObserver(records=>{
      for(const record of records){
        if(record.type==='characterData'){
          localizeTextNode(record.target)
          continue
        }
        record.addedNodes.forEach(node=>{
          if(node.nodeType===Node.TEXT_NODE) localizeTextNode(node)
          else if(node.nodeType===Node.ELEMENT_NODE) localizeTree(node as ParentNode)
        })
      }
    })
    observer.observe(document.body,{childList:true,characterData:true,subtree:true})

    return ()=>observer.disconnect()
  },[language])

  return null
}


function App() {
  const [tab, setTab] = useState<Tab>('home')
  const prefs = useLiveQuery(()=>db.appPrefs.get(1),[])
  const [unlocked,setUnlocked] = useState(()=>sessionStorage.getItem('tokantranoko-unlocked')==='1')
  const lang:AppLanguage = prefs?.language ?? 'fr'
  const tr=(fr:string,mg:string)=>lang==='mg'?mg:fr
  useEffect(()=>{
    const theme=prefs?.theme??'system'
    const media=matchMedia('(prefers-color-scheme: dark)')
    const apply=()=>{document.documentElement.dataset.theme=theme==='system'?(media.matches?'dark':'light'):theme}
    apply()
    if(theme==='system') media.addEventListener?.('change',apply)
    return ()=>media.removeEventListener?.('change',apply)
  },[prefs?.theme])
  if (prefs && !prefs.onboardingDone) return <Onboarding language={lang} onFinish={async(language)=>{await db.appPrefs.update(1,{language,onboardingDone:true})}}/>
  if (prefs?.pinEnabled && !unlocked) return <LockScreen pinHash={prefs.pinHash} pinSalt={prefs.pinSalt??''} language={lang} onUnlock={()=>{sessionStorage.setItem('tokantranoko-unlocked','1');setUnlocked(true)}}/>
  return <LanguageContext.Provider value={lang}><LocalizationPass language={lang}/><div key={lang} className="app-shell">
    <header className="topbar"><div className="brand-mark">T</div><div className="brand-copy"><h1>Tokantranoko</h1><p>{tr("Votre argent, jusqu'à la prochaine rentrée","Ny volanao, mandra-pidiran’ny vola manaraka")} • v1.0</p></div>{prefs?.pinEnabled&&<button className="header-lock" aria-label={tr('Verrouiller','Hidio')} onClick={()=>{sessionStorage.removeItem('tokantranoko-unlocked');setUnlocked(false)}}>🔒</button>}</header>
    <main className="content">
      {tab === 'home' && <HomePage onNavigate={setTab}/>}{tab === 'budget' && <BudgetPage/>}{tab === 'trosa' && <TrosaPage/>}{tab === 'foyer' && <FoyerPage/>}{tab === 'plus' && <MorePage/>}
    </main>
    <nav className="bottom-nav" aria-label={tr('Navigation principale','Fitetezana')}>
      <NavButton active={tab==='home'} label={tr('Accueil','Fandraisana')} icon="⌂" onClick={()=>setTab('home')}/>
      <NavButton active={tab==='budget'} label={tr('Dépenses','Vola')} icon="Ar" onClick={()=>setTab('budget')}/>
      <NavButton active={tab==='trosa'} label={tr('Dettes','Trosa')} icon="↔" onClick={()=>setTab('trosa')}/>
      <NavButton active={tab==='foyer'} label={tr('Foyer','Tokantrano')} icon="▦" onClick={()=>setTab('foyer')}/>
      <NavButton active={tab==='plus'} label={tr('Plus','Hafa')} icon="＋" onClick={()=>setTab('plus')}/>
    </nav>
  </div></LanguageContext.Provider>
}

function NavButton({active,label,icon,onClick}:{active:boolean;label:string;icon:string;onClick:()=>void}) {
  return <button className={active?'nav-btn active':'nav-btn'} onClick={onClick}><span className="nav-icon">{icon}</span><span>{label}</span></button>
}

function useData() {
  const settings = useLiveQuery(()=>db.settings.get(1),[])
  const wallets = useLiveQuery(()=>db.wallets.toArray(),[]) ?? []
  const transactions = useLiveQuery(()=>db.transactions.orderBy('date').reverse().toArray(),[]) ?? []
  const transfers = useLiveQuery(()=>db.transfers.orderBy('date').reverse().toArray(),[]) ?? []
  const plannedIncomes = useLiveQuery(()=>db.plannedIncomes.toArray(),[]) ?? []
  const savingsGoals = useLiveQuery(()=>db.savingsGoals.toArray(),[]) ?? []
  const debts = useLiveQuery(()=>db.debts.toArray(),[]) ?? []
  const provisions = useLiveQuery(()=>db.provisions.toArray(),[]) ?? []
  const shopping = useLiveQuery(()=>db.shopping.toArray(),[]) ?? []
  const bills = useLiveQuery(()=>db.bills.toArray(),[]) ?? []
  const reminders = useLiveQuery(()=>db.reminders.toArray(),[]) ?? []
  const marketBudgets = useLiveQuery(()=>db.marketBudgets.toArray(),[]) ?? []
  const priceRecords = useLiveQuery(()=>db.priceRecords.orderBy('date').reverse().toArray(),[]) ?? []
  const jiramaRecords = useLiveQuery(()=>db.jiramaRecords.orderBy('date').reverse().toArray(),[]) ?? []
  const familyMembers = useLiveQuery(()=>db.familyMembers.toArray(),[]) ?? []
  const prefs = useLiveQuery(()=>db.appPrefs.get(1),[])
  const budget = useMemo(()=>computeBudget(settings,wallets,transactions,transfers,debts,bills,savingsGoals,jiramaRecords),[settings,wallets,transactions,transfers,debts,bills,savingsGoals,jiramaRecords])
  return {settings,wallets,transactions,transfers,plannedIncomes,savingsGoals,debts,provisions,shopping,bills,reminders,marketBudgets,priceRecords,jiramaRecords,familyMembers,prefs,budget}
}

function HomePage({onNavigate}:{onNavigate:(tab:Tab)=>void}) {
  const lang=useLang()
  const {budget,plannedIncomes,bills,provisions,debts,reminders} = useData()
  const nextIncome = plannedIncomes.filter(i=>!i.received).sort((a,b)=>a.expectedDate.localeCompare(b.expectedDate))[0]
  const lowStocks = provisions.filter(p=>p.dailyUse>0 && p.quantity/p.dailyUse<=3).slice(0,2)
  const pendingBills = bills.filter(b=>!b.paid).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).slice(0,2)
  const openDebts = debts.filter(d=>!d.paid && d.kind==='i_owe').sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).slice(0,1)
  const activeReminders = reminders.filter(r=>!r.done).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).slice(0,1)
  const watchCount=pendingBills.length+lowStocks.length+openDebts.length+activeReminders.length
  const dailyTone=budget.trulyAvailable<0?'danger':budget.daily<5000?'warning':'good'
  const dailyLabel=lang==='mg'
    ? (dailyTone==='danger'?'Mila ahena ny fandaniana':dailyTone==='warning'?'Mitandrema amin’ny fandaniana':'Mbola voafehy tsara')
    : (dailyTone==='danger'?'Budget à rééquilibrer':dailyTone==='warning'?'Marge quotidienne serrée':'Budget sous contrôle')

  return <section className="stack home-dashboard simple-home">
    <section className={`finance-hero ${dailyTone}`}>
      <div className="finance-hero-head">
        <div>
          <span className="finance-label">{lang==='mg'?'Vola tena azonao ampiasaina':'Argent réellement disponible'}</span>
          <strong className="finance-total">{ariary(budget.trulyAvailable)}</strong>
        </div>
        <span className={`finance-state ${dailyTone}`}>{dailyLabel}</span>
      </div>
      <div className="daily-focus">
        <div>
          <span>{lang==='mg'?'Vola azo lanina isan’andro':'Vous pouvez viser / jour'}</span>
          <strong>{ariary(budget.daily)}</strong>
        </div>
        <div>
          <span>{lang==='mg'?'Andro sisa':'Jours restants'}</span>
          <strong>{budget.days}</strong>
        </div>
      </div>
    </section>

    <button className="main-action-card" type="button" onClick={()=>onNavigate('budget')}>
      <span className="main-action-icon">＋</span>
      <span><strong>{lang==='mg'?'Hampiditra vola nivoaka na niditra':'Ajouter une dépense ou un revenu'}</strong><small>{lang==='mg'?'Haingana, tsy mila dingana maro':'Saisie rapide en quelques secondes'}</small></span>
      <b>›</b>
    </button>

    {watchCount>0&&<section className="home-section compact-home-section">
      <div className="section-heading">
        <div><span className="section-kicker">{lang==='mg'?'Zava-dehibe':'À surveiller'}</span><h2>{lang==='mg'?'Mila jerena':'À faire bientôt'}</h2></div>
        <span className="count-badge">{watchCount}</span>
      </div>
      <div className="priority-list">
        {pendingBills.map(b=><div className="priority-row" key={`b${b.id}`}><span className="priority-dot bill"/><div><strong>{b.name}</strong><small>Facture • {b.dueDate}</small></div><b>{ariary(b.amount)}</b></div>)}
        {openDebts.map(d=><div className="priority-row" key={`d${d.id}`}><span className="priority-dot debt"/><div><strong>{d.person}</strong><small>{lang==='mg'?'Trosa':'Dette'} • {d.dueDate}</small></div><b>{ariary(d.amount)}</b></div>)}
        {activeReminders.map(r=><div className="priority-row" key={`r${r.id}`}><span className="priority-dot reminder"/><div><strong>{r.title}</strong><small>{lang==='mg'?'Fampahatsiahivana':'Rappel'} • {r.dueDate}</small></div></div>)}
        {lowStocks.map(p=><div className="priority-row" key={`p${p.id}`}><span className="priority-dot stock"/><div><strong>{p.name}</strong><small>{lang==='mg'?`Mbola eo amin’ny ${(p.quantity/p.dailyUse).toFixed(1)} andro`:`Environ ${(p.quantity/p.dailyUse).toFixed(1)} jour(s) restant(s)`}</small></div></div>)}
      </div>
    </section>}

    {nextIncome&&<section className="next-income-simple">
      <div><span>{lang==='mg'?'Vola andrasana manaraka':'Prochaine rentrée prévue'}</span><strong>{nextIncome.label}</strong><small>{nextIncome.expectedDate}</small></div>
      <b>{ariary(nextIncome.amount)}</b>
    </section>}

    <div className="home-shortcuts">
      <button type="button" onClick={()=>onNavigate('trosa')}><span>↔</span><strong>{lang==='mg'?'Trosa':'Dettes'}</strong></button>
      <button type="button" onClick={()=>onNavigate('foyer')}><span>⌂</span><strong>{lang==='mg'?'Tokantrano':'Maison'}</strong></button>
      <button type="button" onClick={()=>onNavigate('plus')}><span>•••</span><strong>{lang==='mg'?'Hafa':'Plus'}</strong></button>
    </div>
  </section>
}

function BudgetPage() {
  const lang=useLang()
  const {settings,wallets,transactions,transfers,debts,bills,savingsGoals,jiramaRecords,familyMembers,budget} = useData()
  const activeWallets = wallets.filter(w=>w.active && w.id!==undefined)
  const [kind,setKind] = useState<'expense'|'income'>('expense')
  const [category,setCategory] = useState(expenseCategories[0])
  const [amount,setAmount] = useState('')
  const [note,setNote] = useState('')
  const [walletId,setWalletId] = useState<number|''>('')
  const [needLevel,setNeedLevel] = useState<NeedLevel>('important')
  const [familyMemberId,setFamilyMemberId] = useState<number|''>('')
  const [search,setSearch] = useState('')
  const [filterKind,setFilterKind] = useState<'all'|'expense'|'income'>('all')
  const [filterCategory,setFilterCategory] = useState('all')
  const [dateFrom,setDateFrom] = useState('')
  const [dateTo,setDateTo] = useState('')
  const [editingId,setEditingId] = useState<number|null>(null)
  const [editKind,setEditKind] = useState<'expense'|'income'>('expense')
  const [editAmount,setEditAmount] = useState(''); const [editCategory,setEditCategory]=useState(''); const [editNote,setEditNote]=useState(''); const [editNeedLevel,setEditNeedLevel]=useState<NeedLevel>('important'); const [editDate,setEditDate]=useState(todayISO()); const [editWalletId,setEditWalletId]=useState<number|''>(''); const [editFamilyMemberId,setEditFamilyMemberId]=useState<number|''>('')
  const categories = kind==='expense'?expenseCategories:incomeCategories

  const defaultWallet = activeWallets[0]?.id
  const selectedWallet = walletId || defaultWallet || ''
  function changeKind(k:'expense'|'income'){setKind(k);setCategory(k==='expense'?expenseCategories[0]:incomeCategories[0])}
  async function addTransaction(e:FormEvent<HTMLFormElement>){e.preventDefault();const n=Number(amount);const wid=Number(selectedWallet);if(!Number.isFinite(n)||n<=0||!wid)return;await db.transactions.add({kind,amount:n,category,note:note.trim(),date:new Date().toISOString(),walletId:wid,source:'manual',needLevel:kind==='expense'?needLevel:undefined,familyMemberId:familyMemberId?Number(familyMemberId):undefined});setAmount('');setNote('')}
  async function saveSettings(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const reserved=Number(f.get('reservedCharges')||0);await db.settings.put({id:1,currentMoney:0,nextIncomeDate:String(f.get('nextIncomeDate')||todayISO()),reservedCharges:Math.max(0,reserved)})}
  const linkedIds=useMemo(()=>{const s=new Set<number>();debts.forEach(d=>d.settlementTransactionId&&s.add(d.settlementTransactionId));bills.forEach(b=>b.settlementTransactionId&&s.add(b.settlementTransactionId));jiramaRecords.forEach(r=>r.settlementTransactionId&&s.add(r.settlementTransactionId));return s},[debts,bills,jiramaRecords])
  const filtered=useMemo(()=>transactions.filter(t=>{if(filterKind!=='all'&&t.kind!==filterKind)return false;if(filterCategory!=='all'&&t.category!==filterCategory)return false;const day=localDateISO(new Date(t.date));if(dateFrom&&day<dateFrom)return false;if(dateTo&&day>dateTo)return false;const q=search.trim().toLowerCase();return !q||`${t.note} ${t.category} ${t.amount}`.toLowerCase().includes(q)}),[transactions,filterKind,filterCategory,dateFrom,dateTo,search])
  const historyCategories=useMemo<string[]>(()=>Array.from(new Set<string>(transactions.map((t:Transaction)=>String(t.category)))).sort((a,b)=>a.localeCompare(b)),[transactions])
  function startEdit(t:Transaction){if(!t.id||linkedIds.has(t.id)||(t.source&&t.source!=='manual'))return;setEditingId(t.id);setEditKind(t.kind);setEditAmount(String(t.amount));setEditCategory(t.category);setEditNote(t.note);setEditDate(localDateISO(new Date(t.date)));setEditWalletId(t.walletId??defaultWallet??'');setEditNeedLevel(t.needLevel??'important');setEditFamilyMemberId(t.familyMemberId??'')}
  async function saveEdit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!editingId)return;const n=Number(editAmount);const wid=Number(editWalletId);if(n<=0||!wid)return;await db.transactions.update(editingId,{kind:editKind,amount:n,category:editCategory,note:editNote,date:new Date(`${editDate}T12:00:00`).toISOString(),walletId:wid,needLevel:editKind==='expense'?editNeedLevel:undefined,familyMemberId:editFamilyMemberId?Number(editFamilyMemberId):undefined});setEditingId(null)}
  async function del(t:Transaction){if(!t.id||linkedIds.has(t.id)||(t.source&&t.source!=='manual')||!confirm(lang==='mg'?`Hofafana ve ny ${ariary(t.amount)} ?`:`Supprimer ${ariary(t.amount)} ?`))return;await db.transactions.delete(t.id)}
  const nameOf=(id?:number)=>wallets.find(w=>w.id===id)?.name??'Portefeuille'

  return <section className="stack">
    <Card title={lang==='mg'?'Hampiditra vola':'Dépense / Revenu'}><form className="form simple-entry-form" onSubmit={addTransaction}><div className="segmented"><button type="button" className={kind==='expense'?'selected':''} onClick={()=>changeKind('expense')}>{lang==='mg'?'Vola nivoaka':'Dépense'}</button><button type="button" className={kind==='income'?'selected':''} onClick={()=>changeKind('income')}>{lang==='mg'?'Vola niditra':'Revenu'}</button></div><Field label={lang==='mg'?'Ohatrinona?':'Montant'}><input value={amount} onChange={e=>setAmount(e.target.value)} type="number" inputMode="numeric" min="1" placeholder="0 Ar" required/></Field><Field label={lang==='mg'?'Inona no antony?':'Catégorie'}><select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c} value={c}>{categoryLabel(c,lang)}</option>)}</select></Field><Field label={lang==='mg'?'Naloa / noraisina tamin’ny':'Portefeuille'}><select value={selectedWallet} onChange={e=>setWalletId(Number(e.target.value))}>{activeWallets.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></Field><Field label={lang==='mg'?'Fanamarihana (tsy voatery)':'Note (facultatif)'}><input value={note} onChange={e=>setNote(e.target.value)} placeholder={lang==='mg'?'Ohatra: Taxi-be':'Ex. Taxi-be'}/></Field><details className="advanced-details"><summary>{lang==='mg'?'Safidy fanampiny':'Plus d’options'}</summary><div className="advanced-fields"><Field label={lang==='mg'?'Ho an’iza?':'Membre du foyer'}><select value={familyMemberId} onChange={e=>setFamilyMemberId(e.target.value?Number(e.target.value):'')}><option value="">{lang==='mg'?'Fandaniana iombonana':'Dépense commune'}</option>{familyMembers.filter(m=>m.active).map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>{kind==='expense'&&<Field label={lang==='mg'?'Hamehana':'Niveau de besoin'}><select value={needLevel} onChange={e=>setNeedLevel(e.target.value as NeedLevel)}><option value="essential">{lang==='mg'?'Tena ilaina':'Indispensable'}</option><option value="important">{lang==='mg'?'Manan-danja':'Important'}</option><option value="postponable">{lang==='mg'?'Azo ahemotra':'Reportable'}</option></select></Field>}</div></details><button className="primary simple-save">{kind==='expense'?(lang==='mg'?'Tehirizo ny fandaniana':'Enregistrer la dépense'):(lang==='mg'?'Tehirizo ny vola niditra':'Enregistrer le revenu')}</button></form></Card>
    <div className="budget-glance"><div><span>{lang==='mg'?'Vola azo ampiasaina':'Disponible'}</span><strong>{ariary(budget.trulyAvailable)}</strong></div><div><span>{lang==='mg'?'Isan’andro':'Par jour'}</span><strong>{ariary(budget.daily)}</strong></div></div>
    {budget.nextIncomeDatePast&&<div className="status warning">{lang==='mg'?'Efa lasa ny datin’ny vola manaraka. Havaozy io daty io.':'La date de prochaine rentrée est dépassée. Mettez-la à jour.'}</div>}
    <details className="budget-settings advanced-details"><summary>{lang==='mg'?'Hanova ny datin’ny vola manaraka':'Réglages du budget'}</summary><form className="form advanced-fields" onSubmit={saveSettings}><Field label={lang==='mg'?'Daty andrasana hidiran’ny vola':'Prochaine rentrée d’argent'}><input name="nextIncomeDate" type="date" defaultValue={settings?.nextIncomeDate??todayISO()}/></Field><Field label={lang==='mg'?'Vola efa natokana':'Charges déjà réservées'}><input name="reservedCharges" type="number" min="0" defaultValue={settings?.reservedCharges??0}/></Field><button className="secondary">{lang==='mg'?'Tehirizo':'Enregistrer'}</button></form></details>
    <Card title={lang==='mg'?'Tantaran’ny vola':'Historique'}><div className="history-simple-head"><Field label={lang==='mg'?'Hikaroka':'Rechercher'}><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={lang==='mg'?'Anarana, sokajy...':'Note, catégorie...'}/></Field><Field label={lang==='mg'?'Karazana':'Type'}><select value={filterKind} onChange={e=>setFilterKind(e.target.value as typeof filterKind)}><option value="all">{ui('Tous',lang)}</option><option value="expense">{ui('Dépenses',lang)}</option><option value="income">{ui('Revenus',lang)}</option></select></Field></div><details className="advanced-details filter-details"><summary>{lang==='mg'?'Sivana fanampiny':'Filtres avancés'}</summary><div className="advanced-fields"><Field label={lang==='mg'?'Sokajy':'Catégorie'}><select value={filterCategory} onChange={e=>setFilterCategory(e.target.value)}><option value="all">{ui('Tous',lang)}</option>{historyCategories.map(c=><option key={c} value={c}>{categoryLabel(c,lang)}</option>)}</select></Field><div className="grid-2"><Field label={lang==='mg'?'Manomboka':'Du'}><input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)}/></Field><Field label={lang==='mg'?'Hatramin’ny':'Au'}><input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)}/></Field></div><button type="button" className="secondary" onClick={()=>{setSearch('');setFilterKind('all');setFilterCategory('all');setDateFrom('');setDateTo('')}}>{lang==='mg'?'Esory ny sivana':'Réinitialiser'}</button></div></details>
      {editingId!==null&&<form className="edit-panel form" onSubmit={saveEdit}><strong>Modifier le mouvement</strong><div className="segmented"><button type="button" className={editKind==='expense'?'selected':''} onClick={()=>{setEditKind('expense');setEditCategory(expenseCategories[0])}}>Dépense</button><button type="button" className={editKind==='income'?'selected':''} onClick={()=>{setEditKind('income');setEditCategory(incomeCategories[0])}}>Revenu</button></div><Field label="Montant"><input value={editAmount} onChange={e=>setEditAmount(e.target.value)} type="number" min="1"/></Field><Field label="Portefeuille"><select value={editWalletId} onChange={e=>setEditWalletId(Number(e.target.value))}>{activeWallets.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></Field><Field label="Membre du foyer"><select value={editFamilyMemberId} onChange={e=>setEditFamilyMemberId(e.target.value?Number(e.target.value):'')}><option value="">Dépense commune</option>{familyMembers.filter(m=>m.active).map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></Field><Field label="Catégorie"><select value={editCategory} onChange={e=>setEditCategory(e.target.value)}>{(editKind==='expense'?expenseCategories:incomeCategories).map(c=><option key={c} value={c}>{categoryLabel(c,lang)}</option>)}</select></Field>{editKind==='expense'&&<Field label="Niveau de besoin"><select value={editNeedLevel} onChange={e=>setEditNeedLevel(e.target.value as NeedLevel)}><option value="essential">Indispensable</option><option value="important">Important</option><option value="postponable">Reportable</option></select></Field>}<Field label="Date"><input type="date" value={editDate} onChange={e=>setEditDate(e.target.value)}/></Field><Field label="Note"><input value={editNote} onChange={e=>setEditNote(e.target.value)}/></Field><div className="button-row"><button className="primary">Enregistrer</button><button type="button" className="secondary" onClick={()=>setEditingId(null)}>Annuler</button></div></form>}
      <div className="list top-gap">{filtered.slice(0,100).map(t=><div className="transaction-card" key={t.id}><div className="transaction-main"><div><strong>{t.note||t.category}</strong><small>{categoryLabel(t.category,lang)}{t.kind==='expense'?` • ${needLevelLabel(t.needLevel,lang)}`:''} • {nameOf(t.walletId)} • {formatDate(t.date,lang)}</small></div><span className={t.kind==='expense'?'money expense-text':'money income-text'}>{t.kind==='expense'?'-':'+'}{ariary(t.amount)}</span></div>{t.id&&!linkedIds.has(t.id)&&(!t.source||t.source==='manual')&&<div className="transaction-actions"><button className="action-edit" onClick={()=>startEdit(t)}>Modifier</button><button className="action-delete" onClick={()=>del(t)}>Supprimer</button></div>}</div>)}{filtered.length===0&&<Empty text="Aucun mouvement."/>}</div>
    </Card>
  </section>
}

function TrosaPage(){
  const lang=useLang()
  const {debts,wallets}=useData();const [kind,setKind]=useState<'i_owe'|'owed_to_me'>('i_owe');const active=wallets.filter(w=>w.active&&w.id)
  async function add(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const person=String(f.get('person')||'').trim();const amount=Number(f.get('amount'));const wid=Number(f.get('walletId'));if(!person||amount<=0||!wid)return;await db.debts.add({kind,person,amount,dueDate:String(f.get('dueDate')||todayISO()),paid:false,note:String(f.get('note')||''),walletId:wid});e.currentTarget.reset()}
  async function toggle(id:number){await db.transaction('rw',[db.debts,db.transactions],async()=>{const d=await db.debts.get(id);if(!d)return;if(!d.paid){const tid=await db.transactions.add({kind:d.kind==='i_owe'?'expense':'income',amount:d.amount,category:d.kind==='i_owe'?'Trosa payé':'Trosa reçu',note:d.person,date:new Date().toISOString(),walletId:d.walletId??active[0]?.id,source:'debt'});await db.debts.update(id,{paid:true,settlementTransactionId:tid})}else{if(d.settlementTransactionId)await db.transactions.delete(d.settlementTransactionId);await db.debts.update(id,{paid:false,settlementTransactionId:undefined})}})}
  return <section className="stack"><Card title={lang==='mg'?'Hampiditra Trosa':'Ajouter une dette'}><form className="form" onSubmit={add}><div className="segmented"><button type="button" className={kind==='i_owe'?'selected':''} onClick={()=>setKind('i_owe')}>Je dois</button><button type="button" className={kind==='owed_to_me'?'selected':''} onClick={()=>setKind('owed_to_me')}>On me doit</button></div><Field label="Personne"><input name="person" required/></Field><Field label="Montant"><input name="amount" type="number" min="1" required/></Field><Field label="Portefeuille au règlement"><select name="walletId">{active.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></Field><Field label="Échéance"><input name="dueDate" type="date" defaultValue={todayISO()}/></Field><Field label="Note"><input name="note"/></Field><button className="primary">Enregistrer</button></form></Card><Card title={lang==='mg'?'Trosa voasoratra':'Mes dettes et créances'}><div className="list">{debts.map(d=><div className="item-card" key={d.id}><div><strong>{d.person}</strong><small>{d.kind==='i_owe'?'Je dois':'On me doit'} • {d.dueDate}</small></div><div className="item-actions"><strong>{ariary(d.amount)}</strong><button className={d.paid?'chip done':'chip'} onClick={()=>d.id&&toggle(d.id)}>{d.paid?'Réglé':'À régler'}</button></div></div>)}{debts.length===0&&<Empty text={lang==='mg'?'Tsy mbola misy Trosa voasoratra.':'Aucune dette enregistrée.'}/>}</div></Card><div className="notice">{lang==='mg'?'Ny vola tokony haloan’olona aminao dia tsy isaina ho vola azonao ampiasaina raha tsy efa tena voaray.':"Une somme qu'on vous doit n'est ajoutée au budget qu'au moment où vous la marquez comme reçue."}</div></section>
}

function FoyerPage(){
  const lang=useLang()
  const {provisions,shopping,budget,marketBudgets,priceRecords,transactions,familyMembers}=useData()
  const total=shopping.filter(s=>!s.bought).reduce((a,s)=>a+s.estimatedPrice,0)
  const marketBudget=marketBudgets.find(b=>b.active)
  const marketStart=marketBudget?periodStartISO(marketBudget.period):todayISO()
  const marketSpent=transactions.filter(t=>t.kind==='expense'&&t.category==='Marché'&&localDateISO(new Date(t.date))>=marketStart).reduce((sum,t)=>sum+t.amount,0)
  const marketRemaining=(marketBudget?.amount??0)-marketSpent

  async function addFamilyMember(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const name=String(f.get('name')||'').trim();if(!name)return;await db.familyMembers.add({name,role:String(f.get('role')||'').trim(),active:true,createdAt:new Date().toISOString()});e.currentTarget.reset()}
  async function addProvision(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const name=String(f.get('name')||'').trim();if(!name)return;await db.provisions.add({name,quantity:Math.max(0,Number(f.get('quantity')||0)),unit:String(f.get('unit')||''),dailyUse:Math.max(0,Number(f.get('dailyUse')||0))});e.currentTarget.reset()}
  async function addShopping(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const name=String(f.get('name')||'').trim();if(!name)return;await db.shopping.add({name,estimatedPrice:Math.max(0,Number(f.get('estimatedPrice')||0)),priority:String(f.get('priority')) as Priority,bought:false});e.currentTarget.reset()}
  async function saveMarketBudget(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const amount=Number(f.get('amount'));if(amount<=0)return;await db.transaction('rw',db.marketBudgets,async()=>{await db.marketBudgets.toCollection().modify({active:false});await db.marketBudgets.add({name:'Budget marché',amount,period:String(f.get('period')) as 'weekly'|'monthly',active:true,createdAt:new Date().toISOString()})})}
  async function addPrice(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const product=String(f.get('product')||'').trim();const price=Number(f.get('price'));const quantity=Number(f.get('quantity')||1);if(!product||price<=0||quantity<=0)return;await db.priceRecords.add({product,price,quantity,unit:String(f.get('unit')||'unité'),place:String(f.get('place')||'').trim(),date:String(f.get('date')||todayISO())});e.currentTarget.reset()}

  return <section className="stack">
    <Card title="Budget familial"><form className="form compact" onSubmit={addFamilyMember}><Field label="Nom / surnom"><input name="name" placeholder="Ex. Maman, Fara, Papa" required/></Field><Field label="Rôle"><input name="role" placeholder="Ex. Parent, enfant, étudiant..."/></Field><button className="primary">Ajouter un membre</button></form><div className="list top-gap">{familyMembers.map(m=>{const month=todayISO().slice(0,7);const spent=transactions.filter(t=>t.kind==='expense'&&t.familyMemberId===m.id&&localDateISO(new Date(t.date)).startsWith(month)).reduce((a,t)=>a+t.amount,0);return <div className="item-card" key={m.id}><div><strong>{m.name}</strong><small>{m.role||(lang==='mg'?'Olona ao an-tokantrano':'Membre du foyer')} • {lang==='mg'?'amin’ity volana ity':'ce mois'} : {ariary(spent)}</small></div><button className={m.active?'chip done':'chip'} onClick={()=>m.id&&db.familyMembers.update(m.id,{active:!m.active})}>{m.active?'Actif':'Masqué'}</button></div>})}{familyMembers.length===0&&<Empty text="Ajoute les membres du foyer pour suivre les dépenses par personne."/>}</div><p className="muted">Dans Budget, tu peux maintenant associer chaque dépense à un membre ou la laisser comme dépense commune.</p></Card>
    <Card title="Provisions"><form className="form compact" onSubmit={addProvision}><Field label="Produit"><input name="name" required/></Field><div className="grid-2"><Field label="Quantité"><input name="quantity" type="number" step="0.01" min="0" required/></Field><Field label="Unité"><input name="unit" placeholder="kg, L, sac" required/></Field></div><Field label="Consommation / jour"><input name="dailyUse" type="number" step="0.01" min="0"/></Field><button className="primary">Ajouter</button></form><div className="list top-gap">{provisions.map(p=>{const days=p.dailyUse>0?p.quantity/p.dailyUse:Infinity;return <ListRow key={p.id} title={p.name} detail={`${p.quantity} ${p.unit} • ${Number.isFinite(days)?`≈ ${days.toFixed(1)} ${lang==='mg'?'andro':'j'}`:(lang==='mg'?'tsy azo kajiana':'non calculé')}`} badge={days<=3?'Faible':'OK'}/>})}{provisions.length===0&&<Empty text="Aucune provision."/>}</div></Card>

    <Card title="Budget marché"><form className="form compact" onSubmit={saveMarketBudget}><Field label="Plafond"><input name="amount" type="number" min="1" defaultValue={marketBudget?.amount??80000} required/></Field><Field label="Période"><select name="period" defaultValue={marketBudget?.period??'weekly'}><option value="weekly">Par semaine</option><option value="monthly">Par mois</option></select></Field><button className="primary">Enregistrer le budget marché</button></form>{marketBudget?<><div className="shopping-summary"><span>{lang==='mg'?'Vola lany nanomboka':'Dépensé depuis'} {marketStart}</span><strong>{ariary(marketSpent)}</strong><span>Reste</span><strong>{ariary(marketRemaining)}</strong><span className={marketRemaining>=0?'status success':'status danger'}>{marketRemaining>=0?(lang==='mg'?'Mbola ao anatin’ny vola natokana':'Budget respecté'):(lang==='mg'?'Nihoatra ny vola natokana':'Budget dépassé')}</span></div><div className="bar-track"><div className="bar-fill" style={{width:`${Math.min(100,marketBudget.amount>0?marketSpent/marketBudget.amount*100:0)}%`}}/></div><p className="muted">Pour alimenter ce suivi, choisis la catégorie <strong>Marché</strong> lorsque tu saisis une dépense dans Budget.</p></>:<Empty text="Définis ton budget de marché hebdomadaire ou mensuel."/>}</Card>

    <Card title="Suivi des prix"><form className="form compact" onSubmit={addPrice}><Field label="Produit"><input name="product" placeholder="Riz, huile, charbon..." required/></Field><div className="grid-2"><Field label="Prix payé"><input name="price" type="number" min="1" required/></Field><Field label="Quantité"><input name="quantity" type="number" min="0.01" step="0.01" defaultValue="1" required/></Field></div><div className="grid-2"><Field label="Unité"><input name="unit" placeholder="kg, L, sac" defaultValue="kg"/></Field><Field label="Date"><input name="date" type="date" defaultValue={todayISO()}/></Field></div><Field label="Marché / lieu"><input name="place" placeholder="Ex. Analakely, quartier..."/></Field><button className="primary">Enregistrer le prix</button></form><div className="list top-gap">{priceRecords.slice(0,12).map(r=>{const trend=priceChange(r,priceRecords);return <div className="item-card" key={r.id}><div><strong>{r.product}</strong><small>{r.date}{r.place?` • ${r.place}`:''} • {r.quantity} {r.unit}</small></div><div className="item-actions"><strong>{ariary(r.price)}</strong><span className={`chip ${trend.tone}`}>{lang==='mg'?(trend.label==='Nouveau'?'Vaovao':trend.label==='Stable'?'Tsy niova':trend.label):trend.label}</span></div></div>})}{priceRecords.length===0&&<Empty text="Aucun prix enregistré."/>}</div></Card>

    <Card title="Liste de courses"><form className="form compact" onSubmit={addShopping}><Field label="Produit"><input name="name" required/></Field><Field label="Prix estimé"><input name="estimatedPrice" type="number" min="0" required/></Field><Field label="Priorité"><select name="priority"><option value="haute">Haute</option><option value="moyenne">Moyenne</option><option value="basse">Basse</option></select></Field><button className="primary">Ajouter</button></form><div className="shopping-summary"><span>Total restant</span><strong>{ariary(total)}</strong><span className={total<=budget.trulyAvailable?'status success':'status danger'}>{total<=budget.trulyAvailable?(lang==='mg'?'Mahazaka azy ny vola':'Dans le budget'):(lang==='mg'?'Mihoatra ny vola azo ampiasaina':'Dépasse le budget')}</span></div><div className="list">{shopping.map(s=><div className="item-card" key={s.id}><div><strong>{s.name}</strong><small>{lang==='mg'?'Laharam-pahamehana':'Priorité'} {priorityLabel(s.priority,lang)}</small></div><div className="item-actions"><strong>{ariary(s.estimatedPrice)}</strong><button className={s.bought?'chip done':'chip'} onClick={()=>s.id&&db.shopping.update(s.id,{bought:!s.bought})}>{s.bought?(lang==='mg'?'Efa novidina':'Acheté'):(lang==='mg'?'Mbola hovidiana':'À acheter')}</button></div></div>)}{shopping.length===0&&<Empty text="Liste vide."/>}</div></Card>
  </section>
}

function MorePage(){
  const lang=useLang()
  const {wallets,transactions,transfers,plannedIncomes,savingsGoals,bills,reminders,jiramaRecords,familyMembers,prefs,budget}=useData();const [message,setMessage]=useState('');const msg=(fr:string,mg:string)=>setMessage(lang==='mg'?mg:fr);const active=wallets.filter(w=>w.active&&w.id);const balances=walletBalances(wallets,transactions,transfers)
  async function addWallet(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const name=String(f.get('name')||'').trim();const opening=Number(f.get('openingBalance')||0);if(!name||opening<0)return;await db.wallets.add({name,kind:String(f.get('kind')) as WalletKind,openingBalance:opening,active:true,createdAt:new Date().toISOString()});e.currentTarget.reset()}
  async function addTransfer(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const from=Number(f.get('from')),to=Number(f.get('to')),amount=Number(f.get('amount')),fee=Number(f.get('fee')||0);if(!from||!to||from===to||amount<=0||fee<0)return;if((balances.get(from)??0)<amount+fee){msg('Solde insuffisant pour ce transfert.','Tsy ampy ny vola ao amin’io portefeuille io hanaovana ity transfert ity.');return}await db.transfers.add({fromWalletId:from,toWalletId:to,amount,fee,note:String(f.get('note')||''),date:new Date().toISOString()});e.currentTarget.reset();msg('Transfert enregistré.','Voatahiry ny transfert.')}
  async function addPlanned(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const amount=Number(f.get('amount')),wid=Number(f.get('walletId'));if(amount<=0||!wid)return;await db.plannedIncomes.add({label:String(f.get('label')||'Rentrée'),amount,expectedDate:String(f.get('expectedDate')||todayISO()),category:String(f.get('category')||'Autre revenu'),walletId:wid,received:false});e.currentTarget.reset()}
  async function receiveIncome(id:number){await db.transaction('rw',[db.plannedIncomes,db.transactions],async()=>{const p=await db.plannedIncomes.get(id);if(!p)return;if(!p.received){const tid=await db.transactions.add({kind:'income',amount:p.amount,category:p.category,note:p.label,date:new Date().toISOString(),walletId:p.walletId,source:'planned_income'});await db.plannedIncomes.update(id,{received:true,receivedTransactionId:tid})}else{if(p.receivedTransactionId)await db.transactions.delete(p.receivedTransactionId);await db.plannedIncomes.update(id,{received:false,receivedTransactionId:undefined})}})}
  async function addGoal(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const target=Number(f.get('targetAmount'));if(target<=0)return;await db.savingsGoals.add({name:String(f.get('name')||'Objectif'),targetAmount:target,savedAmount:Math.min(target,Math.max(0,Number(f.get('savedAmount')||0))),targetDate:String(f.get('targetDate')||todayISO()),priority:String(f.get('priority')) as Priority,reserveFromBudget:f.get('reserveFromBudget')==='on'});e.currentTarget.reset()}
  async function contribute(id:number){const g=await db.savingsGoals.get(id);if(!g)return;const raw=prompt(lang==='mg'?`Ohatrinona no ampiana amin’ny tahiry “${g.name}” ?`:`Montant à mettre de côté pour ${g.name}`,'5000');if(raw===null)return;const n=Number(raw);if(n<=0)return;await db.savingsGoals.update(id,{savedAmount:Math.min(g.targetAmount,g.savedAmount+n)})}
  async function addBill(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const amount=Number(f.get('amount')),wid=Number(f.get('walletId'));const name=String(f.get('name')||'').trim();if(!name||amount<=0||!wid)return;await db.bills.add({name,amount,dueDate:String(f.get('dueDate')||todayISO()),paid:false,walletId:wid});e.currentTarget.reset()}
  async function toggleBill(id:number){await db.transaction('rw',[db.bills,db.transactions],async()=>{const b=await db.bills.get(id);if(!b)return;if(!b.paid){const tid=await db.transactions.add({kind:'expense',amount:b.amount,category:'Facture payée',note:b.name,date:new Date().toISOString(),walletId:b.walletId??active[0]?.id,source:'bill'});await db.bills.update(id,{paid:true,settlementTransactionId:tid})}else{if(b.settlementTransactionId)await db.transactions.delete(b.settlementTransactionId);await db.bills.update(id,{paid:false,settlementTransactionId:undefined})}})}
  async function addReminder(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const title=String(f.get('title')||'').trim();if(!title)return;const reminder={title,dueDate:String(f.get('dueDate')||todayISO()),done:false};const id=await db.reminders.add(reminder);await scheduleLocalReminder({...reminder,id});e.currentTarget.reset();msg(nativeNotificationsAvailable() ? 'Rappel enregistré et notification programmée.' : "Rappel enregistré. Les notifications locales seront actives dans l'APK Android.",nativeNotificationsAvailable()?'Voatahiry ny rappel ary efa nomanina ny notification.':'Voatahiry ny rappel. Rehefa apetraka ho APK Android dia afaka mampiasa notification eo amin’ny téléphone izy.')}
  async function addJirama(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const wid=Number(f.get('walletId'));const amount=Number(f.get('amount'));const previousIndex=Number(f.get('previousIndex')||0);const currentIndex=Number(f.get('currentIndex')||0);if(!wid||amount<0||currentIndex<previousIndex){msg('Vérifie les index JIRAMA et le portefeuille.','Hamarino ny index JIRAMA sy ny portefeuille: tsy tokony ho ambany noho ny index teo aloha ny index vaovao.');return}await db.jiramaRecords.add({service:String(f.get('service')) as 'electricity'|'water',accountRef:String(f.get('accountRef')||'').trim(),previousIndex,currentIndex,date:String(f.get('date')||todayISO()),amount,paymentRef:String(f.get('paymentRef')||'').trim(),walletId:wid,paid:false});e.currentTarget.reset();msg('Relevé JIRAMA enregistré.','Voatahiry ny relevé JIRAMA.')}
  async function toggleJirama(id:number){await db.transaction('rw',[db.jiramaRecords,db.transactions],async()=>{const r=await db.jiramaRecords.get(id);if(!r)return;if(!r.paid){const tid=await db.transactions.add({kind:'expense',amount:r.amount,category:r.service==='electricity'?'JIRAMA électricité':'JIRAMA eau',note:`JIRAMA ${r.accountRef}`.trim(),date:new Date().toISOString(),walletId:r.walletId,source:'jirama',needLevel:'essential'});await db.jiramaRecords.update(id,{paid:true,settlementTransactionId:tid})}else{if(r.settlementTransactionId)await db.transactions.delete(r.settlementTransactionId);await db.jiramaRecords.update(id,{paid:false,settlementTransactionId:undefined})}})}
  async function updatePrefs(patch:Partial<{language:AppLanguage;pinEnabled:boolean;pinHash:string;pinSalt:string;theme:AppTheme;onboardingDone:boolean}>){
    await db.appPrefs.put({id:1,language:prefs?.language??'fr',pinEnabled:prefs?.pinEnabled??false,pinHash:prefs?.pinHash??'',pinSalt:prefs?.pinSalt??'',theme:prefs?.theme??'system',onboardingDone:prefs?.onboardingDone??true,...patch})
  }
  async function setLanguage(language:AppLanguage){await updatePrefs({language})}
  async function setTheme(theme:AppTheme){await updatePrefs({theme})}
  async function savePin(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const pin=String(f.get('pin')||'');const confirmPin=String(f.get('confirmPin')||'');if(!/^\d{4,8}$/.test(pin)){msg('Le PIN doit contenir 4 à 8 chiffres.','Tokony ho isa 4 hatramin’ny 8 ny PIN.');return}if(pin!==confirmPin){msg('Les deux PIN ne correspondent pas.','Tsy mitovy ireo PIN roa nosoratanao.');return}const pinSalt=randomSalt();const pinHash=await hashPin(pin,pinSalt);await updatePrefs({pinEnabled:true,pinHash,pinSalt});sessionStorage.setItem('tokantranoko-unlocked','1');e.currentTarget.reset();msg('Protection PIN activée.','Mandeha izao ny fiarovana PIN.')}
  async function disablePin(){if(!confirm(lang==='mg'?'Esorina ve ny fiarovana PIN?':'Désactiver la protection PIN ?'))return;await updatePrefs({pinEnabled:false,pinHash:'',pinSalt:''});sessionStorage.removeItem('tokantranoko-unlocked');msg('Protection PIN désactivée.','Nesorina ny fiarovana PIN.')}

  return <section className="stack">
    <Card title="Langue / Fiteny"><div className="segmented language-switch"><button type="button" className={(prefs?.language??'fr')==='fr'?'selected':''} onClick={()=>setLanguage('fr')}>Français</button><button type="button" className={prefs?.language==='mg'?'selected':''} onClick={()=>setLanguage('mg')}>Malagasy</button></div></Card>
    <Card title="Apparence"><div className="theme-grid">{(['system','light','dark'] as AppTheme[]).map(t=><button key={t} type="button" className={`theme-choice ${(prefs?.theme??'system')===t?'selected':''}`} onClick={()=>setTheme(t)}><span>{t==='system'?'◐':t==='dark'?'☾':'☀'}</span><strong>{t==='system'?'Système':t==='dark'?'Sombre':'Clair'}</strong></button>)}</div><p className="muted">Le mode Système suit automatiquement le thème de ton téléphone.</p></Card>
    <Card title="Protection de l'application"><p className="muted">Le PIN est conservé uniquement sous forme d'empreinte dérivée (PBKDF2) sur ce téléphone. Aucune donnée n'est envoyée sur Internet.</p>{prefs?.pinEnabled?<><div className="status success">PIN activé</div><button className="danger-button top-gap" onClick={disablePin}>Désactiver le PIN</button></>:<form className="form compact" onSubmit={savePin}><Field label="Nouveau PIN (4 à 8 chiffres)"><input name="pin" type="password" inputMode="numeric" pattern="[0-9]{4,8}" required/></Field><Field label="Confirmer le PIN"><input name="confirmPin" type="password" inputMode="numeric" pattern="[0-9]{4,8}" required/></Field><button className="primary">Activer le verrouillage</button></form>}</Card>
    <Card title="Portefeuilles"><div className="list">{wallets.map(w=><div className="item-card" key={w.id}><div><strong>{w.name}</strong><small>{walletKindLabel(w.kind,lang)}</small></div><strong>{ariary(w.id?balances.get(w.id)??0:0)}</strong></div>)}</div><form className="form compact top-gap" onSubmit={addWallet}><Field label="Nom"><input name="name" placeholder="Ex. Compte BOA" required/></Field><Field label="Type"><select name="kind">{walletKinds.map(k=><option key={k.value} value={k.value}>{walletKindLabel(k.value,lang)}</option>)}</select></Field><Field label="Solde initial"><input name="openingBalance" type="number" min="0" defaultValue="0"/></Field><button className="primary">Ajouter un portefeuille</button></form></Card>
    <Card title="Transfert entre portefeuilles"><form className="form" onSubmit={addTransfer}><Field label="Depuis"><select name="from">{active.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></Field><Field label="Vers"><select name="to">{active.slice().reverse().map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></Field><Field label="Montant"><input name="amount" type="number" min="1" required/></Field><Field label="Frais éventuels"><input name="fee" type="number" min="0" defaultValue="0"/></Field><Field label="Note"><input name="note" placeholder="Ex. dépôt MVola"/></Field><button className="primary">Transférer</button></form><p className="muted">Un transfert ne compte pas comme une dépense. Seuls les frais diminuent ton argent total.</p></Card>
    <Card title="Rentrées d'argent prévues"><form className="form compact" onSubmit={addPlanned}><Field label="Nom"><input name="label" placeholder="Salaire, vente, prestation..." required/></Field><Field label="Montant attendu"><input name="amount" type="number" min="1" required/></Field><Field label="Date prévue"><input name="expectedDate" type="date" defaultValue={todayISO()}/></Field><Field label="Catégorie"><select name="category">{incomeCategories.map(c=><option key={c} value={c}>{categoryLabel(c,lang)}</option>)}</select></Field><Field label="Portefeuille à la réception"><select name="walletId">{active.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></Field><button className="primary">Ajouter la rentrée prévue</button></form><div className="list top-gap">{plannedIncomes.map(p=><div className="item-card" key={p.id}><div><strong>{p.label}</strong><small>{p.expectedDate} • {wallets.find(w=>w.id===p.walletId)?.name}</small></div><div className="item-actions"><strong>{ariary(p.amount)}</strong><button className={p.received?'chip done':'chip'} onClick={()=>p.id&&receiveIncome(p.id)}>{p.received?(lang==='mg'?'Efa voaray — avereno raha diso':'Reçu — annuler si erreur'):(lang==='mg'?'Mariho fa voaray':'Marquer reçu')}</button></div></div>)}{plannedIncomes.length===0&&<Empty text="Aucune rentrée prévue."/>}</div></Card>
    <Card title="Objectifs d'épargne"><form className="form compact" onSubmit={addGoal}><Field label="Objectif"><input name="name" placeholder="Écolage, urgence, téléphone..." required/></Field><Field label="Montant cible"><input name="targetAmount" type="number" min="1" required/></Field><Field label="Déjà mis de côté"><input name="savedAmount" type="number" min="0" defaultValue="0"/></Field><Field label="Date cible"><input name="targetDate" type="date" defaultValue={todayISO()}/></Field><Field label="Priorité"><select name="priority"><option value="haute">Haute</option><option value="moyenne">Moyenne</option><option value="basse">Basse</option></select></Field><label className="check-row"><input name="reserveFromBudget" type="checkbox" defaultChecked/><span>Considérer l'épargne comme non dépensable</span></label><button className="primary">Créer l'objectif</button></form><div className="list top-gap">{savingsGoals.map(g=><div key={g.id}><GoalRow goal={g}/><button className="secondary mini-action" onClick={()=>g.id&&contribute(g.id)}>Ajouter à l'épargne</button></div>)}{savingsGoals.length===0&&<Empty text="Aucun objectif."/>}</div></Card>
    <Card title="JIRAMA — eau et électricité"><form className="form compact" onSubmit={addJirama}><Field label="Service"><select name="service"><option value="electricity">Électricité</option><option value="water">Eau</option></select></Field><Field label="Référence client / compteur"><input name="accountRef" placeholder="Facultatif"/></Field><div className="grid-2"><Field label="Ancien index"><input name="previousIndex" type="number" min="0" step="0.01" defaultValue="0"/></Field><Field label="Nouvel index"><input name="currentIndex" type="number" min="0" step="0.01" defaultValue="0"/></Field></div><Field label="Montant de la facture"><input name="amount" type="number" min="0" required/></Field><Field label="Date / échéance"><input name="date" type="date" defaultValue={todayISO()}/></Field><Field label="Portefeuille prévu"><select name="walletId">{active.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></Field><Field label="Référence de paiement"><input name="paymentRef" placeholder="À compléter si besoin"/></Field><button className="primary">Enregistrer JIRAMA</button></form><div className="list top-gap">{jiramaRecords.map(r=><div className="item-card" key={r.id}><div><strong>{r.service==='electricity'?'Électricité':'Eau'}{r.accountRef?` • ${r.accountRef}`:''}</strong><small>{r.date} • consommation {(r.currentIndex-r.previousIndex).toFixed(2)} unité(s){r.paymentRef?` • réf. ${r.paymentRef}`:''}</small></div><div className="item-actions"><strong>{ariary(r.amount)}</strong><button className={r.paid?'chip done':'chip'} onClick={()=>r.id&&toggleJirama(r.id)}>{r.paid?'Payée':'À payer'}</button></div></div>)}{jiramaRecords.length===0&&<Empty text="Aucun relevé JIRAMA."/>}</div><p className="muted">Une facture JIRAMA non payée est réservée dans le calcul de l'argent réellement disponible. Quand tu la marques payée, Tokantranoko crée automatiquement la dépense.</p></Card>
    <Card title="Factures"><form className="form compact" onSubmit={addBill}><Field label="Nom"><input name="name" placeholder="Loyer, JIRAMA, écolage..." required/></Field><Field label="Montant"><input name="amount" type="number" min="1" required/></Field><Field label="Échéance"><input name="dueDate" type="date" defaultValue={todayISO()}/></Field><Field label="Portefeuille"><select name="walletId">{active.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></Field><button className="primary">Ajouter</button></form><div className="list top-gap">{bills.map(b=><div className="item-card" key={b.id}><div><strong>{b.name}</strong><small>{b.dueDate}</small></div><div className="item-actions"><strong>{ariary(b.amount)}</strong><button className={b.paid?'chip done':'chip'} onClick={()=>b.id&&toggleBill(b.id)}>{b.paid?'Payée':'À payer'}</button></div></div>)}{bills.length===0&&<Empty text="Aucune facture."/>}</div></Card>
    <Card title="Rappels"><form className="form compact" onSubmit={addReminder}><Field label="Rappel"><input name="title" required/></Field><Field label="Date"><input name="dueDate" type="date" defaultValue={todayISO()}/></Field><button className="primary">Ajouter</button></form><div className="list top-gap">{reminders.map(r=><div className="item-card" key={r.id}><div><strong>{r.title}</strong><small>{r.dueDate}</small></div><button className={r.done?'chip done':'chip'} onClick={async()=>{if(!r.id)return;await db.reminders.update(r.id,{done:!r.done});if(!r.done)await cancelLocalReminder(r.id);else await scheduleLocalReminder({...r,done:false})}}>{r.done?'Fait':'À faire'}</button></div>)}</div></Card>
    <SmartAlertsCard/><DueCalendarCard/><NotificationsCard/><BackupRestoreCard onMessage={setMessage}/>
    {message&&<div className="notice">{message}</div>}
    <AboutCard onReplay={()=>updatePrefs({onboardingDone:false})}/>
  </section>
}



function AboutCard({onReplay}:{onReplay:()=>void}){
  const lang=useLang()
  const email='ratovosonromuel1@gmail.com'
  const mail=(subject:string,body:string)=>{
    const href=`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    window.location.href=href
  }
  return <section className="about-card">
    <div className="about-hero">
      <div className="about-mark" aria-hidden="true">T</div>
      <div>
        <span className="about-kicker">{lang==='mg'?'Momba ny application':'À propos de l’application'}</span>
        <h2>Tokantranoko</h2>
        <p>{lang==='mg'
          ?'Application natao hanampy amin’ny fitantanana ny vola sy ny fiainan’ny tokantrano, amin’ny fomba tsotra, mazava ary azo ampiasaina na dia tsy misy Internet aza.'
          :'Une application pensée pour gérer simplement l’argent et le quotidien du foyer, avec des fonctions essentielles utilisables même sans Internet.'}</p>
      </div>
    </div>
    <div className="about-meta">
      <div><span>{lang==='mg'?'Dika':'Version'}</span><strong>1.0</strong></div>
      <div><span>{lang==='mg'?'Mpamorona':'Créateur'}</span><strong>RATOVOSON Navelanizara Romuel</strong></div>
      <div><span>E-mail</span><strong>{email}</strong></div>
      <div><span>{lang==='mg'?'Tahiry':'Données'}</span><strong>{lang==='mg'?'Voatahiry ato amin’ny findainao':'Stockées sur votre téléphone'}</strong></div>
    </div>
    <div className="support-panel">
      <div>
        <span className="support-label">Support Tokantranoko</span>
        <strong>{lang==='mg'?'Misy olana sa manana soso-kevitra?':'Un problème ou une suggestion ?'}</strong>
        <p>{lang==='mg'
          ?'Afaka manoratra mivantana amin’ny mpamorona ianao raha misy bug, zavatra tsy mandeha, fanontaniana, na hevitra hanatsarana an’i Tokantranoko.'
          :'Écrivez directement au créateur pour signaler un bug, un dysfonctionnement, poser une question ou proposer une amélioration.'}</p>
      </div>
      <div className="support-actions">
        <button className="primary" type="button" onClick={()=>mail(
          lang==='mg'?'Tokantranoko 1.0 — Olana hita':'Tokantranoko 1.0 — Signalement d’un problème',
          lang==='mg'
            ?'Manao ahoana,\\n\\nIty ny olana hitako tao amin’ny Tokantranoko :\\n\\n[Soraty eto ny olana]\\n\\nDingana nahatonga ilay olana :\\n1. \\n2. \\n\\nTéléphone / version Android raha fantatra :\\n\\nMisaotra.'
            :'Bonjour,\\n\\nJe rencontre le problème suivant dans Tokantranoko :\\n\\n[Décrivez le problème ici]\\n\\nÉtapes qui provoquent le problème :\\n1. \\n2. \\n\\nTéléphone / version Android (si connue) :\\n\\nMerci.'
        )}>{lang==='mg'?'Hampandre olana':'Signaler un problème'}</button>
        <button className="secondary" type="button" onClick={()=>mail(
          lang==='mg'?'Tokantranoko 1.0 — Soso-kevitra':'Tokantranoko 1.0 — Suggestion',
          lang==='mg'
            ?'Manao ahoana,\\n\\nIty ny soso-kevitro ho an’ny Tokantranoko :\\n\\n[Soraty eto ny hevitrao]\\n\\nMisaotra.'
            :'Bonjour,\\n\\nVoici ma suggestion pour Tokantranoko :\\n\\n[Écrivez votre idée ici]\\n\\nMerci.'
        )}>{lang==='mg'?'Handefa soso-kevitra':'Envoyer une suggestion'}</button>
      </div>
      <a className="support-email" href={`mailto:${email}`}>{email}</a>
    </div>
    <div className="privacy-note">
      <strong>{lang==='mg'?'Ny fiainanao manokana no laharam-pahamehana':'Votre vie privée reste prioritaire'}</strong>
      <p>{lang==='mg'
        ?'Tsy mila compte ny asa fototra. Ny angona lehibe dia tehirizina eo amin’ny fitaovanao. Tokantranoko dia tsy mandefa ho azy ny tetibola, trosa na fandanianao amin’ny mpamorona.'
        :'Aucun compte n’est requis pour les fonctions essentielles. Vos données principales restent sur votre appareil. Tokantranoko n’envoie pas automatiquement votre budget, vos dettes ou vos dépenses au créateur.'}</p>
    </div>
    <button className="text-action" type="button" onClick={onReplay}>{lang==='mg'?'Hijery indray ny fampidirana':'Revoir l’introduction'}</button>
    <p className="copyright">© 2026 RATOVOSON Navelanizara Romuel · Tokantranoko</p>
  </section>
}


function SmartAlertsCard(){
  const lang=useLang()
  const {budget,bills,jiramaRecords,debts,provisions,plannedIncomes,savingsGoals}=useData()
  const today=todayISO(); const inDays=(iso:string)=>Math.ceil((new Date(`${iso}T12:00:00`).getTime()-new Date(`${today}T12:00:00`).getTime())/86400000)
  const alerts:{tone:'danger'|'warning'|'success';title:string;detail:string}[]=[]
  if(budget.nextIncomeDatePast)alerts.push({tone:'warning',title:lang==='mg'?'Efa lasa ny datin’ny vola manaraka':'Date de prochaine rentrée dépassée',detail:lang==='mg'?'Havaozy ao amin’ny Tetibola ny daty andrasana hidiran’ny vola manaraka mba ho marina ny kajy isan’andro.':'Mets à jour la date de prochaine rentrée dans Budget pour garder un calcul quotidien fiable.'})
  if(budget.trulyAvailable<0)alerts.push({tone:'danger',title:lang==='mg'?'Tsy ampy ny vola':'Budget en déficit',detail:lang==='mg'?`Mbola tsy ampy ${ariary(Math.abs(budget.trulyAvailable))} raha te hahatratra ny vola manaraka tsy misy banga.`:`Il manque ${ariary(Math.abs(budget.trulyAvailable))} avant la prochaine rentrée.`})
  else if(budget.daily<5000)alerts.push({tone:'warning',title:lang==='mg'?'Kely ny vola azo lanina isan’andro':'Budget quotidien faible',detail:lang==='mg'?`Tsara raha tsy mihoatra ny ${ariary(budget.daily)} isan’andro ny fandaniana.`:`Limite conseillée : ${ariary(budget.daily)} par jour.`})
  bills.filter(b=>!b.paid&&inDays(b.dueDate)<=3).forEach(b=>alerts.push({tone:inDays(b.dueDate)<0?'danger':'warning',title:`Facture : ${b.name}`,detail:`${ariary(b.amount)} • ${inDays(b.dueDate)<0?(lang==='mg'?'efa tara':'en retard'):(lang==='mg'?`afaka ${Math.max(0,inDays(b.dueDate))} andro`:`dans ${Math.max(0,inDays(b.dueDate))} j`)}`}))
  jiramaRecords.filter(r=>!r.paid&&inDays(r.date)<=3).forEach(r=>alerts.push({tone:inDays(r.date)<0?'danger':'warning',title:`JIRAMA ${r.service==='electricity'?'électricité':'eau'}`,detail:`${ariary(r.amount)} • ${r.date}`}))
  debts.filter(d=>!d.paid&&d.kind==='i_owe'&&inDays(d.dueDate)<=3).forEach(d=>alerts.push({tone:inDays(d.dueDate)<0?'danger':'warning',title:lang==='mg'?`Trosa tokony haloanao : ${d.person}`:`Dette à payer : ${d.person}`,detail:`${ariary(d.amount)} • ${d.dueDate}`}))
  provisions.filter(p=>p.dailyUse>0&&p.quantity/p.dailyUse<=3).forEach(p=>alerts.push({tone:'warning',title:`Stock faible : ${p.name}`,detail:lang==='mg'?`Eo amin’ny ${(p.quantity/p.dailyUse).toFixed(1)} andro eo ho eo no mbola haharetany.`:`Environ ${(p.quantity/p.dailyUse).toFixed(1)} jour(s) restant(s).`}))
  plannedIncomes.filter(p=>!p.received&&inDays(p.expectedDate)>=0&&inDays(p.expectedDate)<=3).forEach(p=>alerts.push({tone:'success',title:`Rentrée prévue : ${p.label}`,detail:`${ariary(p.amount)} • ${p.expectedDate}`}))
  savingsGoals.filter(g=>g.targetDate&&inDays(g.targetDate)<=7&&g.savedAmount<g.targetAmount).forEach(g=>{const overdue=inDays(g.targetDate)<0;alerts.push({tone:'warning',title:lang==='mg'?(overdue?`Efa nihoatra ny daty kendrena : ${g.name}`:`Manakaiky ny daty kendrena : ${g.name}`):(overdue?`Objectif en retard : ${g.name}`:`Objectif proche : ${g.name}`),detail:lang==='mg'?`Mbola ${ariary(Math.max(0,g.targetAmount-g.savedAmount))} no tsy ampy hahatratrarana ny tanjona.`:`Il reste ${ariary(Math.max(0,g.targetAmount-g.savedAmount))} à épargner.`})})
  return <Card title="Alertes intelligentes">{alerts.length===0?<div className="status success">Aucune alerte importante aujourd'hui.</div>:<div className="list">{alerts.slice(0,10).map((a,i)=><div className={`alert-row ${a.tone}`} key={`${a.title}-${i}`}><div><strong>{a.title}</strong><small>{a.detail}</small></div></div>)}</div>}</Card>
}

function DueCalendarCard(){
  const lang=useLang()
  const {bills,jiramaRecords,debts,reminders,plannedIncomes}=useData(); const today=todayISO()
  const events=[
    ...bills.filter(x=>!x.paid).map(x=>({date:x.dueDate,title:`Facture • ${x.name}`,amount:x.amount,type:'À payer'})),
    ...jiramaRecords.filter(x=>!x.paid).map(x=>({date:x.date,title:`JIRAMA • ${x.service==='electricity'?'Électricité':'Eau'}`,amount:x.amount,type:'À payer'})),
    ...debts.filter(x=>!x.paid&&x.kind==='i_owe').map(x=>({date:x.dueDate,title:lang==='mg'?`Trosa • ${x.person}`:`Dette • ${x.person}`,amount:x.amount,type:'À payer'})),
    ...reminders.filter(x=>!x.done).map(x=>({date:x.dueDate,title:`Rappel • ${x.title}`,amount:0,type:'Rappel'})),
    ...plannedIncomes.filter(x=>!x.received).map(x=>({date:x.expectedDate,title:`Rentrée • ${x.label}`,amount:x.amount,type:'À recevoir'}))
  ].filter(x=>x.date>=today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,12)
  return <Card title="Calendrier des échéances"><p className="muted">Les prochains paiements, rappels et rentrées sont regroupés ici.</p>{events.length===0?<Empty text="Aucune échéance à venir."/>:<div className="list">{events.map((e,i)=><ListRow key={`${e.date}-${i}`} title={e.title} detail={`${e.date}${e.amount?` • ${ariary(e.amount)}`:''}`} badge={e.type}/>)}</div>}</Card>
}

function NotificationsCard(){
  const lang=useLang()
  const {reminders}=useData(); const [status,setStatus]=useState('')
  async function activate(){try{const result=await syncPendingReminders(reminders);if(!result.native)setStatus(lang==='mg'?'Rehefa apetraka ho APK Android vao afaka mamoaka notification système ny app.':"Les notifications système seront disponibles après installation de l'APK Android.");else setStatus(lang==='mg'?`${result.scheduled} rappel no efa nomanina hiseho amin’ity téléphone ity.`:`${result.scheduled} rappel(s) programmé(s) sur ce téléphone.`)}catch(e){setStatus(lang==='mg'?`Tsy afaka alefa ny notifications : ${e instanceof Error?e.message:'olana tsy fantatra'}`:`Impossible d'activer les notifications : ${e instanceof Error?e.message:'erreur inconnue'}`)}}
  return <Card title="Notifications locales"><p className="muted">Dans l'APK Android, les rappels peuvent déclencher une notification locale sans Firebase ni connexion Internet.</p><button className="primary" onClick={activate}>Activer / synchroniser les notifications</button>{status&&<div className="notice top-gap">{status}</div>}</Card>
}

function BackupRestoreCard({onMessage}:{onMessage:(message:string)=>void}){
  const lang=useLang()
  async function exportAll(){const data={app:'Tokantranoko',backupVersion:5,exportedAt:new Date().toISOString(),settings:await db.settings.toArray(),wallets:await db.wallets.toArray(),transactions:await db.transactions.toArray(),transfers:await db.transfers.toArray(),plannedIncomes:await db.plannedIncomes.toArray(),savingsGoals:await db.savingsGoals.toArray(),debts:await db.debts.toArray(),provisions:await db.provisions.toArray(),shopping:await db.shopping.toArray(),bills:await db.bills.toArray(),reminders:await db.reminders.toArray(),marketBudgets:await db.marketBudgets.toArray(),priceRecords:await db.priceRecords.toArray(),jiramaRecords:await db.jiramaRecords.toArray(),familyMembers:await db.familyMembers.toArray(),appPrefs:await db.appPrefs.toArray()};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`tokantranoko-backup-${todayISO()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);onMessage(lang==='mg'?'Vita ny sauvegarde. Tehirizo amin’ny toerana azo antoka ilay fichier.':'Sauvegarde exportée. Garde ce fichier dans un endroit sûr.')}
  async function restore(file:File){try{const raw=JSON.parse(await file.text()) as Record<string,unknown>;if(raw.app!=='Tokantranoko')throw new Error(lang==='mg'?'Tsy toa sauvegarde Tokantranoko ity fichier ity.':'Ce fichier ne semble pas être une sauvegarde Tokantranoko.');if(!confirm(lang==='mg'?'Raha averina ity sauvegarde ity dia hosoloina ny angona Tokantranoko misy ankehitriny. Tohizana ve?':'Restaurer cette sauvegarde remplacera les données actuelles de Tokantranoko. Continuer ?'))return;const tables=[db.settings,db.wallets,db.transactions,db.transfers,db.plannedIncomes,db.savingsGoals,db.debts,db.provisions,db.shopping,db.bills,db.reminders,db.marketBudgets,db.priceRecords,db.jiramaRecords,db.familyMembers,db.appPrefs];await db.transaction('rw',tables,async()=>{for(const t of tables)await t.clear();const pairs:[string,any][]=[['settings',db.settings],['wallets',db.wallets],['transactions',db.transactions],['transfers',db.transfers],['plannedIncomes',db.plannedIncomes],['savingsGoals',db.savingsGoals],['debts',db.debts],['provisions',db.provisions],['shopping',db.shopping],['bills',db.bills],['reminders',db.reminders],['marketBudgets',db.marketBudgets],['priceRecords',db.priceRecords],['jiramaRecords',db.jiramaRecords],['familyMembers',db.familyMembers],['appPrefs',db.appPrefs]];for(const [name,table] of pairs){const rows=raw[name];if(Array.isArray(rows)&&rows.length)await table.bulkPut(rows)}});await ensureDefaults();sessionStorage.removeItem('tokantranoko-unlocked');onMessage(lang==='mg'?'Vita ny famerenana sauvegarde. Avereno sokafana ny app mba hampiharana ny réglages rehetra.':'Sauvegarde restaurée. Recharge l’application pour appliquer tous les réglages.')}catch(e){onMessage(lang==='mg'?`Tsy afaka mamerina ny sauvegarde : ${e instanceof Error?e.message:'fichier tsy mety'}`:`Restauration impossible : ${e instanceof Error?e.message:'fichier invalide'}`)}}
  return <Card title="Sauvegarde et restauration"><p className="muted">La sauvegarde complète reste un fichier JSON local. Elle contient les finances, dettes, stocks, JIRAMA, famille, rappels et réglages.</p><div className="backup-actions"><button className="primary" onClick={exportAll}>Exporter une sauvegarde</button><label className="secondary file-button">Restaurer un fichier<input type="file" accept="application/json,.json" onChange={e=>{const f=e.target.files?.[0];if(f)void restore(f);e.currentTarget.value=''}}/></label></div></Card>
}

function Onboarding({language,onFinish}:{language:AppLanguage;onFinish:(language:AppLanguage)=>Promise<void>}){
  const [step,setStep]=useState(0);const [lang,setLang]=useState<AppLanguage>(language);const mg=lang==='mg'
  const slides=[
    {icon:'Ar',title:mg?'Fantaro ny vola tena azonao ampiasaina':'Sache ce que tu peux vraiment dépenser',text:mg?'Tokantranoko dia mampiseho ny vola tena mbola malalaka ampiasaina rehefa natokana ny facture, Trosa ary vola tsy tokony holaniana.':'Tokantranoko calcule ce qui reste après factures, dettes et épargne réservée.'},
    {icon:'▦',title:mg?'Tantano ny tokantrano manontolo':'Gère tout le foyer',text:mg?'Ataovy toerana iray ny fitantanana ny tsena, tahiry an-trano, JIRAMA, Trosa, vola miditra ary tanjona fitahirizam-bola.':'Suis provisions, marché, JIRAMA, dettes, revenus et objectifs d’épargne.'},
    {icon:'⌁',title:mg?'Miasa na tsy misy Internet aza':'Fonctionne même hors connexion',text:mg?'Ny angona fototra dia mitoetra ato amin’ny téléphone-nao. Tsy mila kaonty, Firebase na connexion Internet vao afaka mitantana ny fiainana andavanandro.':'Tes données principales restent sur ton téléphone. Aucun compte ni Firebase n’est requis.'}
  ];const slide=slides[step]
  return <main className="onboarding"><div className="onboarding-card"><div className="onboarding-brand"><div className="brand-mark big">T</div><div><h1>Tokantranoko</h1><p>{mg?'Tantano tsara ny tokanao':'Gérez mieux votre foyer'}</p></div></div><div className="onboarding-visual">{slide.icon}</div><h2>{slide.title}</h2><p>{slide.text}</p><div className="onboarding-dots">{slides.map((_,i)=><span key={i} className={i===step?'active':''}/>)}</div>{step===0&&<div className="segmented"><button className={lang==='fr'?'selected':''} onClick={()=>setLang('fr')}>Français</button><button className={lang==='mg'?'selected':''} onClick={()=>setLang('mg')}>Malagasy</button></div>}<div className="button-row top-gap">{step>0?<button className="secondary" onClick={()=>setStep(step-1)}>{mg?'Miverina':'Retour'}</button>:<button className="secondary" onClick={()=>void onFinish(lang)}>{mg?'Atsipazo aloha':'Passer'}</button>}<button className="primary" onClick={()=>step<slides.length-1?setStep(step+1):void onFinish(lang)}>{step<slides.length-1?(mg?'Manaraka':'Suivant'):(mg?'Hanomboka':'Commencer')}</button></div></div></main>}

function randomSalt(){const bytes=crypto.getRandomValues(new Uint8Array(16));return Array.from(bytes).map(b=>b.toString(16).padStart(2,'0')).join('')}
async function hashPin(pin:string,salt:string){const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);const saltBytes=new TextEncoder().encode(salt);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:saltBytes,iterations:120000},material,256);return Array.from(new Uint8Array(bits)).map(b=>b.toString(16).padStart(2,'0')).join('')}
function LockScreen({pinHash,pinSalt,language,onUnlock}:{pinHash:string;pinSalt:string;language:AppLanguage;onUnlock:()=>void}){const [pin,setPin]=useState('');const [error,setError]=useState('');const mg=language==='mg';async function submit(e:FormEvent){e.preventDefault();if(await hashPin(pin,pinSalt)===pinHash){setError('');onUnlock()}else{setPin('');setError(mg?'PIN diso. Andramo indray.':'PIN incorrect. Réessaie.')}}return <main className="lock-screen"><div className="lock-card"><div className="brand-mark big">T</div><h1>Tokantranoko</h1><p>{mg?'Ampidiro ny PIN hanokafana ny angonao.':'Entre ton PIN pour accéder à tes données.'}</p><form className="form" onSubmit={submit}><Field label={mg?'PIN':'PIN'}><input autoFocus value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,'').slice(0,8))} type="password" inputMode="numeric" pattern="[0-9]*"/></Field>{error&&<div className="status danger">{error}</div>}<button className="primary">{mg?'Sokafy':'Déverrouiller'}</button></form></div></main>}
function StatsCard({transactions,familyMembers}:{transactions:Transaction[];familyMembers:{id?:number;name:string}[]}){const lang=useLang();const month=todayISO().slice(0,7);const monthly=transactions.filter(t=>localDateISO(new Date(t.date)).startsWith(month));const inc=monthly.filter(t=>t.kind==='income').reduce((a,t)=>a+t.amount,0);const exp=monthly.filter(t=>t.kind==='expense').reduce((a,t)=>a+t.amount,0);const cats=new Map<string,number>();monthly.filter(t=>t.kind==='expense').forEach(t=>cats.set(t.category,(cats.get(t.category)??0)+t.amount));const top=[...cats.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4);const memberSpend=familyMembers.map(m=>({name:m.name,value:monthly.filter(t=>t.kind==='expense'&&t.familyMemberId===m.id).reduce((a,t)=>a+t.amount,0)})).filter(x=>x.value>0).sort((a,b)=>b.value-a.value).slice(0,3);return <Card title="Statistiques du mois"><div className="grid-2"><Metric title="Revenus" value={ariary(inc)}/><Metric title="Dépenses" value={ariary(exp)}/></div><div className="stat-balance"><span>Résultat du mois</span><strong className={inc-exp>=0?'positive':'negative'}>{ariary(inc-exp)}</strong></div>{top.length>0&&<div className="top-gap"><strong>Principales dépenses</strong>{top.map(([name,value])=><div className="stat-line" key={name}><span>{categoryLabel(name,lang)}</span><strong>{ariary(value)}</strong></div>)}</div>}{memberSpend.length>0&&<div className="top-gap"><strong>Par membre du foyer</strong>{memberSpend.map(x=><div className="stat-line" key={x.name}><span>{x.name}</span><strong>{ariary(x.value)}</strong></div>)}</div>}</Card>}
function needLabel(level?:NeedLevel){if(level==='essential')return 'Indispensable';if(level==='postponable')return 'Reportable';return 'Important'}
function periodStartISO(period:'weekly'|'monthly'){const d=new Date();d.setHours(0,0,0,0);if(period==='monthly'){d.setDate(1)}else{const day=d.getDay()||7;d.setDate(d.getDate()-day+1)}return localDateISO(d)}
function priceChange(record:{id?:number;product:string;price:number;quantity:number;unit:string;date:string},all:{id?:number;product:string;price:number;quantity:number;unit:string;date:string}[]){const unit=record.unit.trim().toLowerCase();const same=all.filter(r=>r.product.trim().toLowerCase()===record.product.trim().toLowerCase()&&r.unit.trim().toLowerCase()===unit&&r.id!==record.id&&r.date<=record.date).sort((a,b)=>b.date.localeCompare(a.date));const previous=same[0];if(!previous)return {label:'Nouveau',tone:''};const nowUnit=record.price/Math.max(record.quantity,0.0001);const prevUnit=previous.price/Math.max(previous.quantity,0.0001);const pct=(nowUnit-prevUnit)/prevUnit*100;if(Math.abs(pct)<1)return {label:'Stable',tone:'done'};return pct>0?{label:`+${pct.toFixed(0)}%`,tone:'danger'}:{label:`${pct.toFixed(0)}%`,tone:'success'}}
function HardMonthCard({transactions,available}:{transactions:Transaction[];available:number}){const lang=useLang();const month=todayISO().slice(0,7);const expenses=transactions.filter(t=>t.kind==='expense'&&localDateISO(new Date(t.date)).startsWith(month));const sums:{essential:number;important:number;postponable:number}={essential:0,important:0,postponable:0};expenses.forEach(t=>{sums[t.needLevel??'important']+=t.amount});const potential=sums.postponable+sums.important*0.3;const pressure=available<0?'danger':available<20000?'warning':'success';return <Card title="Mode Mois difficile"><div className="grid-2"><Metric title="Indispensable ce mois" value={ariary(sums.essential)}/><Metric title="Reportable ce mois" value={ariary(sums.postponable)}/></div><div className={`buy-result ${pressure}`}><strong>{lang==='mg'?(available<0?'Tsy ampy ny vola':available<20000?'Kely dia kely sisa ny elanelam-bola':'Mbola azo fehezina ny fandaniana'):(available<0?'Budget en déficit':available<20000?'Marge très faible':'Budget encore maîtrisable')}</strong><span>{lang==='mg'?`Vola mety ho voatahiry raha ahena ny tsy maika : ${ariary(potential)}`:`Économie potentielle estimée : ${ariary(potential)}`}</span><span>{lang==='mg'?(sums.postponable>0?'Atombohy amin’ireo fandaniana “Azo ahemotra” raha mila mampihena ny fandaniana.':'Asio hamehana ny fandaniana mba hahazoana torohevitra marina kokoa.'):(sums.postponable>0?'Commence par reporter les dépenses classées « Reportable ».':'Classe tes dépenses pour obtenir des conseils plus précis.')}</span></div></Card>}
function GoalRow({goal}:{goal:{name:string;targetAmount:number;savedAmount:number;targetDate:string;priority:Priority;reserveFromBudget:boolean}}){const lang=useLang();const pct=Math.min(100,goal.targetAmount>0?goal.savedAmount/goal.targetAmount*100:0);return <div className="goal-row"><div className="bar-head"><span><strong>{goal.name}</strong> • {priorityLabel(goal.priority,lang)}</span><strong>{ariary(goal.savedAmount)} / {ariary(goal.targetAmount)}</strong></div><div className="bar-track"><div className="bar-fill" style={{width:`${pct}%`}}/></div><small>{pct.toFixed(0)}% • {lang==='mg'?'daty kendrena':'cible'} {goal.targetDate}{goal.reserveFromBudget?(lang==='mg'?' • vola natokana':' • réservé'):''}</small></div>}
function CanIBuy({budget,days}:{budget:number;days:number}){const lang=useLang();const [amount,setAmount]=useState('');const n=Math.max(0,Number(amount)||0);const after=budget-n;const daily=after/Math.max(days,1);const risk=riskLabel(after,daily);const riskText=lang==='mg'?(risk.tone==='danger'?'Tsara raha tsy vidiana aloha':risk.tone==='warning'?'Mety hampitery ny vola':'Azo vidiana nefa tandremo hatrany ny fetra'):risk.label;return <Card title="Puis-je acheter ça ?"><Field label="Prix"><input value={amount} onChange={e=>setAmount(e.target.value)} type="number" min="0" placeholder="Ex. 60000"/></Field>{n>0&&<div className={`buy-result ${risk.tone}`}><strong>{riskText}</strong><span>{lang==='mg'?`Raha vidiana dia ${ariary(after)} no sisa.`:`Il resterait ${ariary(after)}`}</span><span>{lang==='mg'?`Azo lanina eo ho eo : ${ariary(daily)} isan’andro`:`Nouveau budget : ${ariary(daily)} / jour`}</span></div>}</Card>}
function Card({title,children}:{title:string;children:ReactNode}){const lang=useLang();return <section className="card"><h2>{ui(title,lang)}</h2>{children}</section>}
function Metric({title,value}:{title:string;value:string}){const lang=useLang();return <div className="metric"><span>{ui(title,lang)}</span><strong>{value}</strong></div>}
function Field({label,children}:{label:string;children:ReactNode}){const lang=useLang();return <label className="field"><span>{ui(label,lang)}</span>{children}</label>}
function Empty({text}:{text:string}){const lang=useLang();return <p className="empty">{ui(text,lang)}</p>}
function ListRow({title,detail,badge}:{title:string;detail:string;badge:string}){const lang=useLang();return <div className="list-row"><div><strong>{translateDynamic(title,lang)}</strong><small>{detail}</small></div><span className="badge">{ui(badge,lang)}</span></div>}
export default App
