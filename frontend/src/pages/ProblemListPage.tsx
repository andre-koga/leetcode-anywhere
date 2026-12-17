import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowRight, CheckCircle2, Loader2, Search, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { DifficultyMark } from '../components/Badge';
import { db } from '../db/db';
import type { Difficulty, Problem } from '../lib/types';
import { loadProblems, PROBLEMS_META } from '../problems';

const FILTERS: Array<Difficulty | 'all'> = ['all', 'easy', 'medium', 'hard'];
const PAGE_SIZE = 40;
const INTRO_DISMISSED_KEY = 'oj-intro-dismissed';

function readIntroDismissed(): boolean {
  try {
    return localStorage.getItem(INTRO_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function ProblemListPage() {
  const [params, setParams] = useSearchParams();
  const difficulty = params.get('difficulty');
  const filter = FILTERS.find((item) => item === difficulty) ?? 'all';
  const urlQuery = params.get('q') ?? '';
  const [query, setQuery] = useState(urlQuery);
  const runnable = params.get('runnable') === '1';
  const unsolved = params.get('unsolved') === '1';
  const requestedPage = query === urlQuery ? Number(params.get('page')) || 1 : 1;

  function updateFilter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    if (query) next.set('q', query);
    else next.delete('q');
    setParams(next, { preventScrollReset: true });
  }
  useEffect(() => {
    if (query === urlQuery) return;
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(params);
      if (query) next.set('q', query);
      else next.delete('q');
      next.delete('page');
      setParams(next, { replace: true, preventScrollReset: true });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [params, query, setParams, urlQuery]);

  useEffect(() => {
    function restoreSearch() {
      setQuery(new URLSearchParams(window.location.search).get('q') ?? '');
    }
    window.addEventListener('popstate', restoreSearch);
    return () => window.removeEventListener('popstate', restoreSearch);
  }, []);

  const [introDismissed, setIntroDismissed] = useState(readIntroDismissed);
  const [problems, setProblems] = useState<Problem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const submissions = useLiveQuery(() => db.submissions.where('verdict').equals('accepted').toArray(), []);

  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadProblems()
      .then((next) => {
        if (!cancelled) setProblems(next);
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : String(error));
      });
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  const solved = useMemo(() => new Set((submissions ?? []).map((s) => s.problemId)), [submissions]);
  const filtered = useMemo(() => {
    if (!problems) return [];
    const normalized = query.trim().toLowerCase();
    return problems.filter((problem) => {
      if (filter !== 'all' && problem.difficulty !== filter) return false;
      if (runnable && !problem.tests.length) return false;
      if (unsolved && solved.has(problem.id)) return false;
      if (!normalized) return true;
      return (
        problem.title.toLowerCase().includes(normalized) ||
        problem.id.includes(normalized) ||
        (problem.frontendId ?? '').includes(normalized) ||
        problem.tags.some((tag) => tag.includes(normalized))
      );
    });
  }, [filter, problems, query, runnable, solved, unsolved]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(pageCount, Math.max(1, Math.floor(requestedPage)));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function goToPage(next: number) {
    updateFilter('page', next > 1 ? String(next) : '');
    document.getElementById('problems-heading')?.focus();
  }

  function dismissIntro() {
    setIntroDismissed(true);
    try {
      localStorage.setItem(INTRO_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage failures; dismissal still lasts for this session.
    }
  }

  return (
    <div className="fade-in space-y-5">
      {!introDismissed && (
        <section className="panel relative px-4 py-3 pr-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal">Local · JS · TS · Python</p>
          <h1 className="font-display mt-1 text-xl font-bold tracking-tight text-paper sm:text-2xl">
            AnyLeet keeps the grind offline.
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-fog">
            {PROBLEMS_META.count.toLocaleString()} free problems from open catalogs. Runtimes, drafts, and submissions
            stay in the browser — no judge server required.
          </p>
          <button
            type="button"
            onClick={dismissIntro}
            className="absolute right-2 top-2 rounded p-1 text-fog transition hover:bg-ink-soft hover:text-paper"
            aria-label="Dismiss intro"
          >
            <X size={14} />
          </button>
        </section>
      )}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="problems-heading" tabIndex={-1} className="scroll-mt-16 font-display text-lg font-bold tracking-tight">Problems</h2>
          <p className="text-xs text-fog">
            {problems
              ? `${filtered.length.toLocaleString()} matches · ${solved.size.toLocaleString()} solved`
              : loadError ? 'Catalog unavailable' : 'Loading catalog…'}
          </p>
        </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-fog" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search problems"
                placeholder="Search title, id, tag"
                className="h-8 w-56 border border-line bg-ink py-1 pl-8 pr-2 text-xs text-paper outline-none placeholder:text-fog/60 focus:border-signal/50"
              />
            </label>
            <div className="flex gap-1">
              {FILTERS.map((item) => (
                <button
                  key={item}
                  onClick={() => updateFilter('difficulty', item === 'all' ? '' : item)}
                  aria-pressed={filter === item}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs capitalize transition ${
                    filter === item
                      ? 'bg-signal font-semibold text-[#140d0a]'
                      : 'border border-line bg-ink-elevated text-fog hover:text-paper'
                  }`}
                >
                  {item !== 'all' && <DifficultyMark difficulty={item} />}
                  {item}
                </button>
              ))}
            </div>
          </div>
      </div>

      <div className="flex flex-wrap gap-4 text-sm text-fog">
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" checked={runnable} onChange={(event) => updateFilter('runnable', event.target.checked ? '1' : '')} />
          Has local tests
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" checked={unsolved} onChange={(event) => updateFilter('unsolved', event.target.checked ? '1' : '')} />
          Unsolved only
        </label>
      </div>

      {loadError && (
        <div role="alert" className="border border-bad/40 bg-bad/10 p-3 text-sm text-bad">
          <p>Couldn’t load the problem catalog.</p>
          <button type="button" className="mt-2 underline" onClick={() => { setLoadError(null); setLoadAttempt(loadAttempt + 1); }}>Try again</button>
        </div>
      )}

      {!problems && !loadError && (
        <div className="flex items-center gap-2 text-sm text-fog">
          <Loader2 className="animate-spin text-signal" size={16} />
          Loading problem catalog…
        </div>
      )}

      {problems && filtered.length === 0 && (
        <div className="panel p-4 text-sm text-fog">
          <p>No problems match these filters.</p>
          <button type="button" className="mt-2 text-signal underline" onClick={() => { setQuery(''); setParams(new URLSearchParams()); }}>Clear filters</button>
        </div>
      )}

      <div className="grid gap-1.5">
        {visible.map((problem) => (
          <Link
            key={problem.id}
            to={`/problems/${problem.id}`}
            className="list-row group panel flex items-center gap-2.5 px-3 py-2.5"
          >
            <DifficultyMark difficulty={problem.difficulty} />
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              {solved.has(problem.id) && (
                <span className="shrink-0 text-ok" role="img" aria-label="Solved"><CheckCircle2 size={16} /></span>
              )}
              {problem.frontendId && (
                <span className="shrink-0 font-mono text-[11px] text-fog/80">{problem.frontendId}.</span>
              )}
              <h3 className="truncate text-sm font-semibold text-paper">{problem.title}</h3>
              {problem.tests.length === 0 && (
                <span className="shrink-0 rounded bg-ink-soft px-1.5 py-0.5 text-[11px] text-fog">no local tests</span>
              )}
            </div>
            <ArrowRight
              className="shrink-0 text-fog transition group-hover:translate-x-1 group-hover:text-signal"
              size={16}
            />
          </Link>
        ))}
      </div>
      {pageCount > 1 && (
        <nav className="flex items-center justify-between gap-3 text-sm" aria-label="Problem pages">
          <button type="button" className="panel px-3 py-2 disabled:opacity-40" disabled={page === 1} onClick={() => goToPage(page - 1)}>Previous</button>
          <span className="text-fog" aria-live="polite">Page {page} of {pageCount}</span>
          <button type="button" className="panel px-3 py-2 disabled:opacity-40" disabled={page === pageCount} onClick={() => goToPage(page + 1)}>Next</button>
        </nav>
      )}
    </div>
  );
}
