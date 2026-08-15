import Dexie, { type EntityTable } from 'dexie'
import { localDateISO } from './utils'

export type MoneyKind = 'expense' | 'income'
export type DebtKind = 'i_owe' | 'owed_to_me'
export type Priority = 'haute' | 'moyenne' | 'basse'
export type WalletKind = 'cash' | 'mvola' | 'orange' | 'airtel' | 'bank' | 'other'
export type NeedLevel = 'essential' | 'important' | 'postponable'
export type MarketPeriod = 'weekly' | 'monthly'
export type UtilityKind = 'electricity' | 'water'
export type AppLanguage = 'fr' | 'mg'
export type AppTheme = 'system' | 'light' | 'dark'

export interface Settings {
  id: number
  currentMoney: number // conservé pour compatibilité v1, non utilisé en v2
  nextIncomeDate: string
  reservedCharges: number
}

export interface Wallet {
  id?: number
  name: string
  kind: WalletKind
  openingBalance: number
  active: boolean
  createdAt: string
}

export interface Transaction {
  id?: number
  kind: MoneyKind
  amount: number
  category: string
  note: string
  date: string
  walletId?: number
  source?: 'manual' | 'bill' | 'debt' | 'planned_income' | 'jirama'
  needLevel?: NeedLevel
  familyMemberId?: number
}

export interface Transfer {
  id?: number
  fromWalletId: number
  toWalletId: number
  amount: number
  fee: number
  note: string
  date: string
}

export interface PlannedIncome {
  id?: number
  label: string
  amount: number
  expectedDate: string
  category: string
  walletId: number
  received: boolean
  receivedTransactionId?: number
}

export interface SavingsGoal {
  id?: number
  name: string
  targetAmount: number
  savedAmount: number
  targetDate: string
  priority: Priority
  reserveFromBudget: boolean
}

export interface Debt {
  id?: number
  kind: DebtKind
  person: string
  amount: number
  dueDate: string
  paid: boolean
  note: string
  settlementTransactionId?: number
  walletId?: number
}

export interface Provision {
  id?: number
  name: string
  quantity: number
  unit: string
  dailyUse: number
}

export interface ShoppingItem {
  id?: number
  name: string
  estimatedPrice: number
  priority: Priority
  bought: boolean
}

export interface Bill {
  id?: number
  name: string
  amount: number
  dueDate: string
  paid: boolean
  settlementTransactionId?: number
  walletId?: number
}


export interface MarketBudget {
  id?: number
  name: string
  amount: number
  period: MarketPeriod
  active: boolean
  createdAt: string
}

export interface PriceRecord {
  id?: number
  product: string
  price: number
  quantity: number
  unit: string
  place: string
  date: string
}

export interface JiramaRecord {
  id?: number
  service: UtilityKind
  accountRef: string
  previousIndex: number
  currentIndex: number
  date: string
  amount: number
  paymentRef: string
  walletId: number
  paid: boolean
  settlementTransactionId?: number
}


export interface FamilyMember {
  id?: number
  name: string
  role: string
  active: boolean
  createdAt: string
}

export interface AppPrefs {
  id: number
  language: AppLanguage
  pinEnabled: boolean
  pinHash: string
  pinSalt: string
  theme: AppTheme
  onboardingDone: boolean
}

export interface Reminder {
  id?: number
  title: string
  dueDate: string
  done: boolean
}

class TokantranokoDB extends Dexie {
  settings!: EntityTable<Settings, 'id'>
  wallets!: EntityTable<Wallet, 'id'>
  transactions!: EntityTable<Transaction, 'id'>
  transfers!: EntityTable<Transfer, 'id'>
  plannedIncomes!: EntityTable<PlannedIncome, 'id'>
  savingsGoals!: EntityTable<SavingsGoal, 'id'>
  debts!: EntityTable<Debt, 'id'>
  provisions!: EntityTable<Provision, 'id'>
  shopping!: EntityTable<ShoppingItem, 'id'>
  bills!: EntityTable<Bill, 'id'>
  reminders!: EntityTable<Reminder, 'id'>
  marketBudgets!: EntityTable<MarketBudget, 'id'>
  priceRecords!: EntityTable<PriceRecord, 'id'>
  jiramaRecords!: EntityTable<JiramaRecord, 'id'>
  familyMembers!: EntityTable<FamilyMember, 'id'>
  appPrefs!: EntityTable<AppPrefs, 'id'>

  constructor() {
    super('TokantranokoDB')

    this.version(1).stores({
      settings: 'id',
      transactions: '++id, kind, category, date',
      debts: '++id, kind, paid, dueDate',
      provisions: '++id, name',
      shopping: '++id, priority, bought',
      bills: '++id, paid, dueDate',
      reminders: '++id, done, dueDate'
    })

    this.version(2).stores({
      settings: 'id',
      wallets: '++id, name, kind, active',
      transactions: '++id, kind, category, date, walletId, source',
      transfers: '++id, fromWalletId, toWalletId, date',
      plannedIncomes: '++id, expectedDate, received, walletId',
      savingsGoals: '++id, priority, reserveFromBudget, targetDate',
      debts: '++id, kind, paid, dueDate, walletId',
      provisions: '++id, name',
      shopping: '++id, priority, bought',
      bills: '++id, paid, dueDate, walletId',
      reminders: '++id, done, dueDate'
    }).upgrade(async tx => {
      const settings = await tx.table('settings').get(1) as Settings | undefined
      const oldBase = Math.max(0, Number(settings?.currentMoney ?? 0))
      await tx.table('wallets').put({
        id: 1,
        name: 'Espèces',
        kind: 'cash',
        openingBalance: oldBase,
        active: true,
        createdAt: new Date().toISOString()
      })
      await tx.table('transactions').toCollection().modify((t: Transaction) => {
        if (!t.walletId) t.walletId = 1
        if (!t.source) t.source = 'manual'
      })
      await tx.table('debts').toCollection().modify((d: Debt) => { if (!d.walletId) d.walletId = 1 })
      await tx.table('bills').toCollection().modify((b: Bill) => { if (!b.walletId) b.walletId = 1 })
      if (settings) await tx.table('settings').update(1, { currentMoney: 0 })
    })

    this.version(3).stores({
      settings: 'id',
      wallets: '++id, name, kind, active',
      transactions: '++id, kind, category, date, walletId, source, needLevel',
      transfers: '++id, fromWalletId, toWalletId, date',
      plannedIncomes: '++id, expectedDate, received, walletId',
      savingsGoals: '++id, priority, reserveFromBudget, targetDate',
      debts: '++id, kind, paid, dueDate, walletId',
      provisions: '++id, name',
      shopping: '++id, priority, bought',
      bills: '++id, paid, dueDate, walletId',
      reminders: '++id, done, dueDate',
      marketBudgets: '++id, active, period',
      priceRecords: '++id, product, date',
      jiramaRecords: '++id, service, date, paid, walletId'
    }).upgrade(async tx => {
      await tx.table('transactions').toCollection().modify((t: Transaction) => {
        if (t.kind === 'expense' && !t.needLevel) t.needLevel = 'important'
      })
    })


    this.version(4).stores({
      settings: 'id',
      wallets: '++id, name, kind, active',
      transactions: '++id, kind, category, date, walletId, source, needLevel, familyMemberId',
      transfers: '++id, fromWalletId, toWalletId, date',
      plannedIncomes: '++id, expectedDate, received, walletId',
      savingsGoals: '++id, priority, reserveFromBudget, targetDate',
      debts: '++id, kind, paid, dueDate, walletId',
      provisions: '++id, name',
      shopping: '++id, priority, bought',
      bills: '++id, paid, dueDate, walletId',
      reminders: '++id, done, dueDate',
      marketBudgets: '++id, active, period',
      priceRecords: '++id, product, date',
      jiramaRecords: '++id, service, date, paid, walletId',
      familyMembers: '++id, name, active',
      appPrefs: 'id'
    })


    this.version(5).stores({
      settings: 'id',
      wallets: '++id, name, kind, active',
      transactions: '++id, kind, category, date, walletId, source, needLevel, familyMemberId',
      transfers: '++id, fromWalletId, toWalletId, date',
      plannedIncomes: '++id, expectedDate, received, walletId',
      savingsGoals: '++id, priority, reserveFromBudget, targetDate',
      debts: '++id, kind, paid, dueDate, walletId',
      provisions: '++id, name',
      shopping: '++id, priority, bought',
      bills: '++id, paid, dueDate, walletId',
      reminders: '++id, done, dueDate',
      marketBudgets: '++id, active, period',
      priceRecords: '++id, product, date',
      jiramaRecords: '++id, service, date, paid, walletId',
      familyMembers: '++id, name, active',
      appPrefs: 'id'
    }).upgrade(async tx => {
      const prefs = await tx.table('appPrefs').get(1) as Partial<AppPrefs> | undefined
      await tx.table('appPrefs').put({
        id: 1,
        language: prefs?.language ?? 'fr',
        pinEnabled: prefs?.pinEnabled ?? false,
        pinHash: prefs?.pinHash ?? '',
        pinSalt: prefs?.pinSalt ?? '',
        theme: prefs?.theme ?? 'system',
        onboardingDone: prefs?.onboardingDone ?? true
      })
    })
  }
}

export const db = new TokantranokoDB()

export async function ensureDefaults() {
  const existing = await db.settings.get(1)
  if (!existing) {
    const next = new Date()
    next.setDate(next.getDate() + 30)
    await db.settings.put({ id: 1, currentMoney: 0, nextIncomeDate: localDateISO(next), reservedCharges: 0 })
  }

  if (!await db.appPrefs.get(1)) {
    await db.appPrefs.put({ id: 1, language: 'fr', pinEnabled: false, pinHash: '', pinSalt: '', theme: 'system', onboardingDone: false })
  }
  else {
    const prefs = await db.appPrefs.get(1)
    if (prefs && (prefs.theme === undefined || prefs.onboardingDone === undefined)) {
      await db.appPrefs.update(1, { theme: prefs.theme ?? 'system', onboardingDone: prefs.onboardingDone ?? true })
    }
  }

  if (await db.wallets.count() === 0) {
    await db.wallets.bulkAdd([
      { name: 'Espèces', kind: 'cash', openingBalance: 0, active: true, createdAt: new Date().toISOString() },
      { name: 'MVola', kind: 'mvola', openingBalance: 0, active: true, createdAt: new Date().toISOString() },
      { name: 'Orange Money', kind: 'orange', openingBalance: 0, active: true, createdAt: new Date().toISOString() },
      { name: 'Airtel Money', kind: 'airtel', openingBalance: 0, active: true, createdAt: new Date().toISOString() }
    ])
  }
}
