import { Settings, UserRound, WifiOff } from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { useProfile } from '../auth/ProfileContext';
import { displayName, initials } from '../lib/profiles';
import { BrandMark } from './BrandMark';

export function Layout() {
  const auth = useAuth();
  const profileApi = useProfile();
  const location = useLocation();
  const isProblemWorkspace = /^\/problems\/[^/]+$/.test(location.pathname);
  const profile = profileApi.profile;
  const label = displayName(profile, auth.user?.email);

  return (
    <div
      className={`app-shell text-paper ${
        isProblemWorkspace ? 'lg:h-dvh lg:overflow-hidden' : 'flex min-h-screen flex-col'
      }`}
    >
      <header className="sticky top-0 z-30 border-b border-line bg-ink/85 backdrop-blur-md">
        <div
          className={`mx-auto flex items-center justify-between gap-3 px-3 ${
            isProblemWorkspace ? 'h-10 max-w-none' : 'h-12 max-w-7xl'
          }`}
        >
          <Link to="/" className="group flex min-w-0 items-center gap-2.5">
            <BrandMark className="size-7 shrink-0 transition duration-200 group-hover:scale-[1.04] group-hover:rotate-[-3deg]" />
            <div className="min-w-0 leading-tight">
              <div className="brand-wordmark text-[15px] text-paper">AnyLeet</div>
              {!isProblemWorkspace && (
                <div className="truncate text-[11px] text-fog">Offline judge · local runtimes</div>
              )}
            </div>
          </Link>
          <nav className="flex shrink-0 items-center gap-1.5">
            {!isProblemWorkspace && (
              <div className="hidden items-center gap-1.5 border border-line bg-ink-elevated px-2 py-1 text-[11px] text-fog md:flex">
                <WifiOff size={12} className="text-signal" />
                Execution stays on this device
              </div>
            )}
            {auth.status === 'authenticated' && (
              <Link
                to={profile?.username ? `/u/${profile.username}` : '/settings'}
                className="hidden max-w-44 items-center gap-1.5 border border-line bg-ink-elevated px-2 py-1 text-[11px] text-mist transition hover:border-line-strong hover:text-paper sm:flex"
                title="Your profile"
              >
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="" className="size-4 object-cover" />
                ) : (
                  <span className="grid size-4 place-items-center bg-ink-soft text-[9px] font-semibold text-ok">
                    {initials(profile, auth.user?.email) || <UserRound size={10} />}
                  </span>
                )}
                <span className="truncate">{profile?.username ? `@${profile.username}` : label}</span>
              </Link>
            )}
            <Link
              to="/settings"
              className="inline-flex items-center gap-1.5 border border-line bg-ink-elevated px-2 py-1 text-xs text-mist transition hover:border-line-strong hover:text-paper"
              title="Settings"
            >
              <Settings size={14} />
              <span className="hidden sm:inline">Settings</span>
            </Link>
          </nav>
        </div>
      </header>
      <main
        className={
          isProblemWorkspace
            ? 'lg:h-[calc(100dvh-2.5rem)] lg:overflow-hidden'
            : 'mx-auto w-full max-w-7xl flex-1 px-4 py-6'
        }
      >
        <Outlet />
      </main>
      {!isProblemWorkspace && (
        <footer className="border-t border-line px-4 py-4">
          <div className="mx-auto flex max-w-7xl justify-center">
            <a
              href="https://andrekoga.com/"
              className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm text-fog transition hover:bg-ink-soft hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
            >
              <img src="/koga-icon.png" width={24} height={24} alt="" className="shrink-0 [image-rendering:pixelated]" />
              <span>Andre Koga’s homepage</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </footer>
      )}
    </div>
  );
}
