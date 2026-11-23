import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import InstallPrompt from "@/components/InstallPrompt";
import ChatWidget from "@/components/site/ChatWidget";
import { SuggestionProvider } from "@/lib/suggestionContext";

export default function Layout() {
  return (
    <SuggestionProvider>
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">
          <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-gray-400">Cargando…</div>}>
            <Outlet />
          </Suspense>
        </main>
        <Footer />
        <InstallPrompt />
        <ChatWidget />
      </div>
    </SuggestionProvider>
  );
}
