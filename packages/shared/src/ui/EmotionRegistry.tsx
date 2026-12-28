"use client";

import { useState } from "react";
import { useServerInsertedHTML } from "next/navigation";
import createCache from "@emotion/cache";
import { CacheProvider } from "@emotion/react";

/**
 * SSR registry for Emotion in the Next.js App Router.
 *
 * Emotion injects styles client-side by default, which causes a flash of
 * unstyled content (and hydration warnings) during server rendering. This
 * provider mirrors Emotion's official App Router recipe: it captures every
 * rule inserted while rendering on the server and flushes it into a <style>
 * tag via `useServerInsertedHTML`, so styled output arrives fully styled.
 *
 * When a CSP `nonce` is supplied (read from the `x-nonce` request header in a
 * dynamically rendered root layout), it is forwarded both to `@emotion/cache`
 * (so client-side `<style>` tags carry the nonce) and to the server-inserted
 * `<style>` element.
 */
export function EmotionRegistry({
  nonce,
  children,
}: {
  nonce?: string;
  children: React.ReactNode;
}) {
  const [{ cache, flush }] = useState(() => {
    const cache = createCache({ key: "tt", ...(nonce ? { nonce } : {}) });
    cache.compat = true;

    const prevInsert = cache.insert.bind(cache);
    let inserted: string[] = [];
    cache.insert = (...args) => {
      const serialized = args[1];
      if (cache.inserted[serialized.name] === undefined) {
        inserted.push(serialized.name);
      }
      return prevInsert(...args);
    };

    const flush = () => {
      const prevInserted = inserted;
      inserted = [];
      return prevInserted;
    };

    return { cache, flush };
  });

  useServerInsertedHTML(() => {
    const names = flush();
    if (names.length === 0) return null;

    let styles = "";
    for (const name of names) {
      styles += cache.inserted[name];
    }

    return (
      <style
        key={cache.key}
        nonce={nonce}
        data-emotion={`${cache.key} ${names.join(" ")}`}
        dangerouslySetInnerHTML={{ __html: styles }}
      />
    );
  });

  return <CacheProvider value={cache}>{children}</CacheProvider>;
}
