import { createContext, useCallback, useContext, useMemo, useState } from "react";
import Modal from "@/components/site/Modal";
import SuggestionBox from "@/components/site/SuggestionBox";

const SuggestionContext = createContext(null);

// Abre el buzón de sugerencias como modal desde cualquier parte de la app.
export function SuggestionProvider({ children }) {
  const [open, setOpen] = useState(false);
  const openSuggestion = useCallback(() => setOpen(true), []);
  const value = useMemo(() => ({ openSuggestion }), [openSuggestion]);

  return (
    <SuggestionContext.Provider value={value}>
      {children}
      <Modal open={open} title="Buzón de sugerencias" onClose={() => setOpen(false)}>
        <SuggestionBox bare />
      </Modal>
    </SuggestionContext.Provider>
  );
}

export function useSuggestion() {
  const ctx = useContext(SuggestionContext);
  if (!ctx) throw new Error("useSuggestion debe usarse dentro de <SuggestionProvider>");
  return ctx;
}
