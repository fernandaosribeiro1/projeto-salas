import { useState } from "react";
import { HelpCircle, Phone, Users, Headset } from "lucide-react";
import { SUPPORT_CONTACTS } from "@/data/rooms";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function HelpButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 w-12 h-12 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl flex items-center justify-center transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
        aria-label="Ajuda e contatos de suporte"
      >
        <HelpCircle className="w-5 h-5" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Headset className="w-5 h-5 text-primary" />
              Contatos de Suporte
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-5 mt-2">
            <div>
              <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5 mb-2">
                <Users className="w-4 h-4 text-primary" />
                Recepção — 4º Andar
              </h4>
              <div className="space-y-1.5 pl-5">
                {SUPPORT_CONTACTS.reception4.map((c) => (
                  <p key={c.name} className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{c.name}</span> — {c.schedule}
                  </p>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5 mb-2">
                <Users className="w-4 h-4 text-primary" />
                Recepção — 2º Andar
              </h4>
              <div className="space-y-1.5 pl-5">
                {SUPPORT_CONTACTS.reception2.map((c) => (
                  <p key={c.name} className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{c.name}</span> — {c.schedule}
                  </p>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5 mb-2">
                <Phone className="w-4 h-4 text-primary" />
                Secretaria
              </h4>
              <p className="text-sm text-muted-foreground pl-5">
                Telefone: <span className="font-medium text-foreground">{SUPPORT_CONTACTS.secretary.phone}</span> ({SUPPORT_CONTACTS.secretary.name})
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5 mb-2">
                <Headset className="w-4 h-4 text-primary" />
                Equipe de Suporte e Manutenção — TI (Teams)
              </h4>
              <p className="text-sm text-muted-foreground pl-5">
                {SUPPORT_CONTACTS.it.map(c => c.name).join(", ")}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
