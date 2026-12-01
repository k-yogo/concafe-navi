'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';

const MIN_LOADING_MS = 1500;
const MAX_LOADING_MS = 2500;

function wait(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export default function HomeClient() {
  const [query, setQuery] = useState('');
  const [shop, setShop] = useState<null | {
    id: number;
    name: string;
    area: string;
    nearest_stations: string;
    budgets: string;
    business_hours: string | null;
    concepts: string[];
    url: string;
    twitter: string | null;
    logo_filename: string;
    reason: string;
  }>(null);
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [displayedReason, setDisplayedReason] = useState('');
  const [dots, setDots] = useState('');
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const isComposingRef = useRef(false);
  const lastCompositionEnd = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  function loadShopById(shopId: string) {
    setIsRestoring(true);
    setError(null);
    fetch(`/api/shop/${shopId}`)
      .then(r => r.json())
      .then(data => {
        if (data.shop) setShop({ ...data.shop, reason: '' });
        else setError('お探しのお店が見つかりませんでした。別の条件でお試しください。');
      })
      .catch(() => setError('お探しのお店が見つかりませんでした。別の条件でお試しください。'))
      .finally(() => setIsRestoring(false));
  }

  useEffect(() => {
    setMounted(true);
    const shopId = new URLSearchParams(window.location.search).get('shop');
    if (shopId) loadShopById(shopId);

    const handlePopState = () => {
      const id = new URLSearchParams(window.location.search).get('shop');
      if (id) {
        loadShopById(id);
      } else {
        setShop(null);
        setError(null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!isLoading) {
      setDots('');
      return;
    }
    const timer = setInterval(() => {
      setDots(d => (d.length >= 3 ? '' : d + '.'));
    }, 400);
    return () => clearInterval(timer);
  }, [isLoading]);

  useEffect(() => {
    if (!shop) {
      setVisible(false);
      document.title = '東京コンカフェナビ';
      return;
    }
    document.title = `${shop.name} - 東京コンカフェナビ`;
    setVisible(false);
    setDisplayedReason('');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setVisible(true));
    });
    const reason = shop.reason ?? '';
    let i = 0;
    const timer = setInterval(() => {
      setDisplayedReason(reason.slice(0, i + 1));
      i++;
      if (i >= reason.length) clearInterval(timer);
    }, 40);
    return () => clearInterval(timer);
  }, [shop]);

  async function handleSearch() {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setShop(null);
    setError(null);
    setDisplayedReason('');
    try {
      const minLoading = MIN_LOADING_MS + Math.random() * (MAX_LOADING_MS - MIN_LOADING_MS);
      const [res] = await Promise.all([
        fetch('/api/recommend', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query }),
          signal: controller.signal,
        }),
        wait(minLoading),
      ]);
      if (controller.signal.aborted) return;
      const data = await res.json();
      if (data.error) {
        if (data.error === 'not_found') {
          setError('ご希望のエリアには該当するお店が見つかりませんでした。他のエリアや条件でお試しください。');
        } else {
          setError('お探しのお店が見つかりませんでした。別の条件でお試しください。');
        }
        setShop(null);
      } else {
        setError(null);
        setShop(data.shop);
        window.history.pushState(null, '', `?shop=${data.shop.id}`);
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        setError('お探しのお店が見つかりませんでした。別の条件でお試しください。');
      }
    }
    setIsLoading(false);
  }

  const hasResult = mounted && (shop || isLoading || isRestoring);

  return (
    <>
      <main className="flex-1 bg-pink-50 flex flex-col items-center p-6">
        <div className={`w-full max-w-lg flex flex-col items-center transition-all duration-1000 ${hasResult ? 'sm:mt-24 mt-[4dvh]' : 'mt-[30dvh]'}`}>
          <h1 className="mb-8">
            <button
              onClick={() => {
                abortControllerRef.current?.abort();
                setIsLoading(false);
                setShop(null);
                setQuery('');
                setDisplayedReason('');
                setError(null);
                window.history.pushState(null, '', '/');
              }}
              className="text-3xl sm:text-5xl font-extrabold tracking-widest text-pink-500 text-center cursor-pointer"
              style={{
                fontFamily: 'var(--font-m-plus-rounded)',
                textShadow: '0 3px 0 #f9a8d4, 0 6px 12px rgba(236, 72, 153, 0.25)',
              }}>
              東京コンカフェナビ
            </button>
          </h1>

          <p className="text-sm text-gray-400 mb-6 text-center">
            エリアやコンセプトを入力すると、東京のコンカフェを1件ご紹介します。
            <br />
            何も入力せずに「探す」を押すと、ランダムでご紹介します。
          </p>

          <div className="w-full flex gap-2 mb-8">
            <div className="relative flex-1">
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                onCompositionStart={() => {
                  isComposingRef.current = true;
                }}
                onCompositionEnd={() => {
                  isComposingRef.current = false;
                  lastCompositionEnd.current = Date.now();
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !isComposingRef.current && Date.now() - lastCompositionEnd.current > 50 && !isLoading) handleSearch();
                }}
                placeholder="秋葉原、アイドルなど"
                ref={inputRef}
                disabled={isLoading}
                className="w-full bg-white border border-pink-200 rounded-lg px-4 py-2 pr-8 outline-none focus:border-pink-400 text-gray-800 placeholder:text-gray-400 disabled:opacity-50"
              />
              {query && !isLoading && (
                <button
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer px-1">
                  ✕
                </button>
              )}
            </div>
            <button onClick={handleSearch} disabled={isLoading} className={`text-white px-6 py-2 rounded-lg transition-all duration-300 active:scale-95 ${isLoading ? 'bg-pink-300 cursor-not-allowed' : 'bg-pink-500 hover:bg-pink-600 cursor-pointer'}`}>
              探す
            </button>
          </div>
        </div>

        {isLoading && (
          <p className="mb-4 text-pink-400 text-sm animate-pulse">
            おすすめを探しています<span className="inline-block w-6 text-left">{dots}</span>
          </p>
        )}

        {error && <p className="mb-4 w-full max-w-lg text-sm text-pink-500">{error}</p>}

        {shop && (
          <>
            {displayedReason && <p className="mb-4 w-full max-w-lg text-sm text-pink-500">{displayedReason}</p>}
            <div className="mb-48 w-full max-w-lg bg-white rounded-xl shadow p-6 transition-all duration-500 relative" style={{ opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(12px)' }}>
              <div className="absolute top-6 right-6">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href).then(() => {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    });
                  }}
                  title="リンクをコピー"
                  className="text-gray-300 hover:text-pink-400 transition-colors cursor-pointer">
                  {copied ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                    </svg>
                  )}
                </button>
              </div>
              <div className="flex items-start gap-4 mb-3">
                {shop.logo_filename && <Image src={`https://img.con-cafe.jp/upload/${shop.logo_filename}`} alt={`${shop.name} ロゴ`} width={76} height={76} className="rounded-lg object-cover shrink-0" />}
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap gap-1">
                    <span className="text-xs bg-gray-100 text-gray-500 px-3 py-1 rounded-full border border-gray-200">{shop.area}</span>
                  </div>
                  <h2 className="text-lg font-bold text-pink-500">{shop.name}</h2>
                  {shop.concepts?.length > 0 && <p className="text-xs text-pink-400">{shop.concepts.join('・')}</p>}
                </div>
              </div>
              <dl className="mt-3 text-sm text-gray-500 space-y-1">
                <div className="flex gap-3">
                  <dt className="w-20 shrink-0 font-medium text-gray-400">最寄り駅</dt>
                  <dd>{shop.nearest_stations}</dd>
                </div>
                {shop.budgets && (
                  <div className="flex gap-3">
                    <dt className="w-20 shrink-0 font-medium text-gray-400">予算</dt>
                    <dd>{shop.budgets}</dd>
                  </div>
                )}
                {shop.business_hours && (
                  <div className="flex gap-3">
                    <dt className="w-20 shrink-0 font-medium text-gray-400">営業時間</dt>
                    <dd>{shop.business_hours}</dd>
                  </div>
                )}
              </dl>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 mt-4">
                <a href={shop.url} target="_blank" rel="noopener noreferrer" className="text-pink-500 text-sm hover:underline">
                  con-cafe.jp で見る →
                </a>
                {shop.twitter && (
                  <a href={shop.twitter} target="_blank" rel="noopener noreferrer" className="text-sky-400 text-sm hover:underline">
                    X (Twitter) →
                  </a>
                )}
                <a href={`https://www.google.com/search?q=${encodeURIComponent(`${shop.name} コンカフェ`)}`} target="_blank" rel="noopener noreferrer" className="text-gray-400 text-sm hover:underline">
                  Google →
                </a>
              </div>
            </div>
          </>
        )}
        {copied && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-pink-400 text-white text-sm px-5 py-2.5 rounded-full shadow-lg pointer-events-none whitespace-nowrap">リンクをコピーしました</div>}
        <footer className="mt-auto py-6 text-xs text-gray-400 text-center bg-pink-50">
          店舗情報は{' '}
          <a href="https://con-cafe.jp" target="_blank" rel="noopener noreferrer" className="underline hover:text-gray-600">
            con-cafe.jp
          </a>{' '}
          のデータを参照しています。
        </footer>
      </main>
    </>
  );
}
