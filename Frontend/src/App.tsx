import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { BrowserRouter, Route, Routes } from "react-router-dom"

import { AppShell } from "@/components/layout/AppShell"
import { TooltipProvider } from "@/components/ui/tooltip"
import { UploadProvider } from "@/components/upload/UploadProvider"
import { LibraryPage } from "@/pages/LibraryPage"
import { WatchPage } from "@/pages/WatchPage"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
})

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <BrowserRouter>
          <UploadProvider>
            <Routes>
              <Route element={<AppShell />}>
                <Route path="/" element={<LibraryPage />} />
                <Route path="/watch/:videoId" element={<WatchPage />} />
              </Route>
            </Routes>
          </UploadProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  )
}

export default App
