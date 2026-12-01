import React, { useState } from "react";
import { DEMO } from "../../../../demo";
import { useAdminMenu } from "../../../../hooks/useAdminMenu";
import { useLevel } from "../../../../hooks/useLevel";
import { HIDEABLE_MENU_TABS, isInMenu, type HideableMenuTab } from "../../../../utils/adminMenu";
import { isTabInDemo } from "../../demoTabs";
import { isTabInLevel } from "../../levelTabs";
import { MENU_CHOICE_TEXT } from "../../menuChoices";
import { STUDIO_AREAS, STUDIO_AREA_NAMES } from "../../studioAreas";
import type { ShowFeedback } from "../../studio";
import { studioCard } from "../../studioTheme";
import { AddonSwitch } from "./AddonSwitch";

interface AdminMenuChoicesProps {
  showFeedback: ShowFeedback;
  /** A line under the intro, for the owner of the demo. */
  note?: string;
}

const sectionHeading = "text-[11px] font-black uppercase tracking-wider text-[var(--studio-muted)]";

/**
 * Menyen i admin: which entries of the menu are shown, each with its switch (see utils/adminMenu.ts).
 * Only the entries the level has, and in the demo only those the demo has.
 */
export const AdminMenuChoices: React.FC<AdminMenuChoicesProps> = ({ showFeedback, note }) => {
  const { hidden, ready, setShown } = useAdminMenu();
  const level = useLevel();
  const [saving, setSaving] = useState<HideableMenuTab | null>(null);
  const entries = HIDEABLE_MENU_TABS.filter((tab) => isTabInLevel(tab, level) && (DEMO === null || isTabInDemo(tab)));

  const toggle = async (tab: HideableMenuTab, shown: boolean) => {
    const { label } = MENU_CHOICE_TEXT[tab];
    setSaving(tab);
    const saved = await setShown(tab, shown);
    setSaving(null);
    // A choice that did not reach the database is already reported where every failed save is
    if (!saved) return;
    showFeedback(shown ? `«${label}» vises i menyen.` : `«${label}» er skjult i menyen. Ingenting er slettet.`);
  };

  return (
    <section aria-label="Menyen i admin" className="space-y-3">
      <h2 className={sectionHeading}>Menyen i admin</h2>
      <p className="text-xs text-[var(--studio-muted)] max-w-2xl">
        Skjul det dere ikke bruker. Valget gjelder alle som bruker admin, også nettredaktør og protokollansvarlig. Dette er ikke
        tilgangsstyring: en side kan fortsatt åpnes fra en snarvei eller adressen.{" "}
        {/* The demo is without Moduler and Database */}
        {DEMO === null ? "Oversikt, Moduler, Database og Hjelp vises alltid." : "Oversikt og Hjelp vises alltid."}
      </p>
      {note && <p className="text-xs text-[var(--studio-muted)] max-w-2xl">{note}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {STUDIO_AREAS.map((part) => (
          <section key={part} aria-label={STUDIO_AREA_NAMES[part]} className="space-y-2">
            <h3 className={sectionHeading}>{STUDIO_AREA_NAMES[part]}</h3>
            <ul className={`${studioCard} divide-y divide-[var(--studio-border)]`}>
              {entries
                .filter((tab) => MENU_CHOICE_TEXT[tab].part === part)
                .map((tab) => {
                  const { label } = MENU_CHOICE_TEXT[tab];
                  return (
                    <li key={tab} className="flex items-center justify-between gap-3 px-4 py-3">
                      <span className="text-sm font-bold text-[var(--studio-text)]">{label}</span>
                      <AddonSwitch
                        on={isInMenu(hidden, tab)}
                        label={label}
                        disabled={!ready || saving === tab}
                        onChange={(on) => toggle(tab, on)}
                      />
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
};
