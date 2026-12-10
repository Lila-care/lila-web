import { useState } from "react";
import { TemplateSection } from "@/Admin/TemplateSection";

// The agent template editor used to be the second tab of this page. The Figma frame has no
// tabs, so it lives at the bottom as a disclosure; it only loads (and fetches) once opened.
export function UsersTemplateDisclosure() {
  const [open, setOpen] = useState(false);
  return (
    <section className="flex flex-col gap-4" data-testid="users-template">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="users-template-panel"
        onClick={() => setOpen((current) => !current)}
        className="type-body-md self-start rounded-xs font-medium focus-visible:outline-2 focus-visible:outline-teal-700"
        data-testid="users-template-toggle"
      >
        <span className="text-brand-primary">
          {open ? "Ocultar template del agente" : "Template del agente"}
        </span>
      </button>
      {open && (
        <div id="users-template-panel" className="min-w-0">
          <TemplateSection />
        </div>
      )}
    </section>
  );
}
