import { useSearchParams } from 'react-router-dom'
import { Chips } from '../../components/ui/Form'
import { PageHeader } from '../../components/ui/Feedback'
import TxExplorer from '../../components/transactions/TxExplorer'
import AccountsPanel from '../../components/personal/AccountsPanel'
import DebtPanel from '../../components/personal/DebtPanel'
import PlanPanel from '../../components/personal/PlanPanel'
import { useT } from '../../hooks/useT'

const TABS = [['tx', 'লেনদেন'], ['accounts', 'অ্যাকাউন্ট'], ['debts', 'ধার-দেনা'], ['plan', 'পরিকল্পনা']]
export default function PersonalPage() {
  const t = useT()
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'tx'
  return (
    <div className="space-y-4">
      <PageHeader title={t('personal')} desc="আয়, ব্যয়, অ্যাকাউন্ট, ধার-দেনা ও পরিকল্পনা" />
      <Chips options={TABS} value={tab} onChange={(k) => setParams({ tab: k })} />
      {tab === 'tx' && <TxExplorer />}
      {tab === 'accounts' && <AccountsPanel />}
      {tab === 'debts' && <DebtPanel autoAdd={params.get('add') === '1'} />}
      {tab === 'plan' && <PlanPanel />}
    </div>
  )
}
