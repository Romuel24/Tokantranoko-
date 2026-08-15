import type { Bill, Debt, JiramaRecord, SavingsGoal, Settings, Transaction, Transfer, Wallet } from './db'

export const ariary = (value: number) => {
  const safe = Number.isFinite(value) ? value : 0
  return `${Math.round(safe).toLocaleString('fr-FR')} Ar`
}

function pad2(value: number) { return String(value).padStart(2, '0') }
export function localDateISO(date = new Date()) { return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}` }
export const todayISO = () => localDateISO()

function parseLocalISO(dateISO: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateISO)
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  d.setHours(0, 0, 0, 0)
  return d
}

export function daysUntil(dateISO: string) {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const target = parseLocalISO(dateISO)
  if (!target) return 1
  return Math.max(1, Math.ceil((target.getTime() - today.getTime()) / 86400000))
}

function dueWithinHorizon(dueDate: string, horizon: string) {
  if (!dueDate) return true
  return dueDate <= horizon
}

export function walletBalances(wallets: Wallet[], transactions: Transaction[], transfers: Transfer[]) {
  const balances = new Map<number, number>()
  wallets.forEach(w => { if (w.id !== undefined) balances.set(w.id, Number(w.openingBalance) || 0) })
  transactions.forEach(t => {
    if (!t.walletId) return
    const amount = Number(t.amount)
    if (!Number.isFinite(amount)) return
    const current = balances.get(t.walletId) ?? 0
    balances.set(t.walletId, current + (t.kind === 'income' ? amount : -amount))
  })
  transfers.forEach(t => {
    const amount = Number(t.amount)
    const fee = Number(t.fee)
    if (!Number.isFinite(amount) || amount < 0) return
    const safeFee = Number.isFinite(fee) && fee > 0 ? fee : 0
    balances.set(t.fromWalletId, (balances.get(t.fromWalletId) ?? 0) - amount - safeFee)
    balances.set(t.toWalletId, (balances.get(t.toWalletId) ?? 0) + amount)
  })
  return balances
}

export function computeBudget(
  settings: Settings | undefined,
  wallets: Wallet[],
  transactions: Transaction[],
  transfers: Transfer[],
  debts: Debt[],
  bills: Bill[],
  goals: SavingsGoal[],
  jiramaRecords: JiramaRecord[] = []
) {
  const balances = walletBalances(wallets, transactions, transfers)
  const cashBalance = [...balances.values()].reduce((s, n) => s + n, 0)
  const income = transactions.filter(t => t.kind === 'income').reduce((s, t) => s + t.amount, 0)
  const expenses = transactions.filter(t => t.kind === 'expense').reduce((s, t) => s + t.amount, 0)
  const configuredHorizon = settings?.nextIncomeDate || todayISO()
  const today = todayISO()
  const horizon = configuredHorizon >= today ? configuredHorizon : today
  const nextIncomeDatePast = configuredHorizon < today
  const debtsToPay = debts.filter(d => d.kind === 'i_owe' && !d.paid && dueWithinHorizon(d.dueDate, horizon)).reduce((s, d) => s + d.amount, 0)
  const unpaidBills = bills.filter(b => !b.paid && dueWithinHorizon(b.dueDate, horizon)).reduce((s, b) => s + b.amount, 0)
  const unpaidJirama = jiramaRecords.filter(r => !r.paid && dueWithinHorizon(r.date, horizon)).reduce((s, r) => s + r.amount, 0)
  const reserved = settings?.reservedCharges ?? 0
  const savingsReserved = goals.filter(g => g.reserveFromBudget).reduce((s, g) => s + Math.max(0, g.savedAmount), 0)
  const trulyAvailable = cashBalance - debtsToPay - unpaidBills - unpaidJirama - reserved - savingsReserved
  const days = daysUntil(horizon)
  return { balances, income, expenses, debtsToPay, unpaidBills, unpaidJirama, reserved, savingsReserved, cashBalance, trulyAvailable, days, daily: trulyAvailable / days, horizon, configuredHorizon, nextIncomeDatePast }
}

export function riskLabel(afterAvailable: number, afterDaily: number) {
  if (afterAvailable < 0 || afterDaily < 0) return { label: 'Déconseillé', tone: 'danger' as const }
  if (afterDaily < 10000) return { label: 'À risque', tone: 'warning' as const }
  return { label: 'Possible', tone: 'success' as const }
}
