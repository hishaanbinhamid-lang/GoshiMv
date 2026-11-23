import { redirect } from 'next/navigation';
import { getAdmin, homeFor } from '@/lib/auth';
import { sessionClient } from '@/lib/supabase/server';
import LoginForm from './LoginForm';
import { logout } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Staff login', robots: { index: false } };

export default async function LoginPage() {
  const admin = await getAdmin();
  if (admin) redirect(homeFor(admin.role));

  let signedInNoAccess = false;
  try {
    const sb = await sessionClient();
    const { data } = await sb.auth.getUser();
    signedInNoAccess = !!data.user;
  } catch {}

  return (
    <div className="flex min-h-screen items-center justify-center bg-sand p-4">
      <div className="card w-full max-w-sm p-8">
        <img src="/logo-black.png" alt="Goshi MV" className="mx-auto h-24 w-auto" />
        <h1 className="mt-6 text-center text-2xl">Staff login</h1>
        {signedInNoAccess ? (
          <div className="mt-6 space-y-4 text-center text-sm">
            <p>This account does not have admin access, or it has been deactivated. Ask a Super Admin to add you.</p>
            <form action={logout}>
              <button className="btn-light w-full">Sign out</button>
            </form>
          </div>
        ) : (
          <LoginForm />
        )}
      </div>
    </div>
  );
}
