import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useBudgets, useCategories, useDebts, useGoals, usePersonalTransactions, useRecurring } from '../../hooks/usePersonal'
import { Chips } from '../../components/ui/Form'
import { ErrorState, Skeleton } from '../../components/ui/Feedback'
import TransactionsPanel from '../../components/personal/TransactionsPanel'
import DebtPanel from '../../components/personal/DebtPanel'
import BudgetPanel from '../../components/personal/BudgetPanel'
import GoalsPanel from '../../components/personal/GoalsPanel'
import RecurringPanel from '../../components/personal/RecurringPanel'
import CategoryManager from '../../components/personal/CategoryManager'

const TABS = [['tx', 'লেনদেন'], ['debts', 'ধার-দেনা'], ['plan', 'পরিকল্পনা']]
export default function PersonalPage() {
  const { user, profile } = useAuth()
  const uid = user.uid
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'tx'
  const tx = usePersonalTransactions(uid)
  const debts = useDebts(uid)
  const budgets = useBudgets(uid)
  const goals = useGoals(uid)
  const recurring = useRecurring(uid)
  const cats = useCategories(uid)
  if (tx.error) return <ErrorState error={tx.error} onRetry={tx.retry} />
  return (
    <div className="space-y-4">
      <div><h2 className="text-lg font-bold">আমার ব্যক্তিগত হিসাব</h2><p className="text-xs text-gray-500">আয়, ব্যয়, ধার-দেনা ও পরিকল্পনা</p></div>
      <Chips options={TABS} value={tab} onChange={(k) => setParams({ tab: k })} />
      {tx.loading ? <Skeleton rows={4} /> : (
        <>
          {tab === 'tx' && <TransactionsPanel uid={uid} profile={profile} tx={tx.data || []} cats={cats} budgets={budgets.data || []} />}
          {tab === 'debts' && <DebtPanel uid={uid} debts={debts} autoAdd={params.get('add') === '1'} />}
          {tab === 'plan' && (
            <>
              <BudgetPanel uid={uid} budgets={budgets.data || []} tx={tx.data || []} cats={cats} />
              <GoalsPanel uid={uid} goals={goals.data || []} />
              <RecurringPanel uid={uid} rules={recurring.data || []} cats={cats} />
              <CategoryManager uid={uid} cats={cats} />
            </>
          )}
        </>
      )}
    </div>
  )
}
