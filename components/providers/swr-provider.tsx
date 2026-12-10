"use client"

import { SWRConfig } from "swr"
import { fetchJson } from "@/lib/client/fetch-json"

export function SwrProvider({ children }: { children: React.ReactNode }) {
  return (
    <SWRConfig
      value={{
        fetcher: fetchJson,
        revalidateOnFocus: false,
        revalidateOnReconnect: true,
        revalidateIfStale: true,
        keepPreviousData: true,
        dedupingInterval: 300_000,
        focusThrottleInterval: 60_000,
        errorRetryCount: 1,
      }}
    >
      {children}
    </SWRConfig>
  )
}
