import { wajibAdmin } from '@/lib/auth';
import AdminNav from '@/components/AdminNav';

export const dynamic = 'force-dynamic';

export default async function AdminPanelLayout({ children }) {
  await wajibAdmin();

  return (
    <>
      <AdminNav />
      <section className="admin-section">
        <div className="container">{children}</div>
      </section>
    </>
  );
}
