import { getCurrentUser } from '@/utils/auth/server'
import { redirect } from 'next/navigation'
import { getDB } from '@/utils/db-server'
import { checkFeatureAccess } from '@/lib/features'
import { getKelasTahfidz } from './actions'
import { TahfidzClient } from './components/TahfidzClient'

export const dynamic = 'force-dynamic'

export default async function TahfidzPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  if (!(await checkFeatureAccess(await getDB(), user.id, 'tahfidz'))) redirect('/dashboard')

  const kelasList = await getKelasTahfidz()

  return <TahfidzClient kelasList={kelasList} />
}
