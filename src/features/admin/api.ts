import { useCallback, useEffect, useState } from "react"
import type { Actions } from "./types"

async function read<T>(response: Response): Promise<T> {
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) throw new Error((body as { error?: string } | null)?.error ?? "Can’t reach Stave. Try again.")
  return body as T
}

export const get = <T>(path: string, signal?: AbortSignal) => fetch(path, { signal }).then((r) => read<T>(r))

export const act = <K extends keyof Actions>(name: K, body: Actions[K]) =>
  fetch(`/api/admin/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then((r) => read<unknown>(r))

export function usePages<Page extends { next: string | number | null }, Item>(
  path: string,
  pick: (page: Page) => Item[],
) {
  const [state, setState] = useState<{ path: string; items: Item[]; next: Page["next"]; error?: string }>()
  const load = useCallback(
    async (after?: string | number, signal?: AbortSignal) => {
      try {
        const page = await get<Page>(after === undefined ? path : `${path}&after=${encodeURIComponent(after)}`, signal)
        setState((s) => ({
          path,
          items: after === undefined ? pick(page) : [...(s?.items ?? []), ...pick(page)],
          next: page.next,
        }))
      } catch (e) {
        if (!signal?.aborted)
          setState((s) => ({
            path,
            items: after === undefined ? [] : (s?.items ?? []),
            next: null,
            error: (e as Error).message,
          }))
      }
    },
    [path], // eslint-disable-line react-hooks/exhaustive-deps
  )
  useEffect(() => {
    const abort = new AbortController()
    void load(undefined, abort.signal)
    return () => abort.abort()
  }, [load])
  return {
    items: state?.items,
    error: state?.error,
    reload: () => load(),
    more: state && state.path === path && state.next !== null ? () => load(state.next!) : undefined,
  }
}
