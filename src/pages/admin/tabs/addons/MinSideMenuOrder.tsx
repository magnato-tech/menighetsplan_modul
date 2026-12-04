import React, { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useCms } from "../../../../context/CmsContext";
import { isMinSideModuleOn, orderedMinSideTabs, type MinSideTabId } from "../../../../utils/minSideModules";
import { MY_PAGE_TABS } from "../../../../pages/myPage/MyPageTabs";
import { studioCard } from "../../studioTheme";
import type { ShowFeedback } from "../../studio";

interface MinSideMenuOrderProps {
  showFeedback: ShowFeedback;
}

/**
 * The order of Min side's menu. The first part that is shown is where everyone comes in, so moving
 * «Gudstjenester» to the top makes Min side open on the services. A part that is switched off above
 * stays in the list, dimmed, and is skipped on Min side.
 */
export const MinSideMenuOrder: React.FC<MinSideMenuOrderProps> = ({ showFeedback }) => {
  const { minSideModules, setMinSideTabOrder } = useCms();
  const [saving, setSaving] = useState(false);
  const order = orderedMinSideTabs(minSideModules.tabOrder);
  const defOf = (id: MinSideTabId) => MY_PAGE_TABS.find((tab) => tab.id === id)!;
  const shownOf = (id: MinSideTabId) => {
    const { module } = defOf(id);
    return !module || isMinSideModuleOn(minSideModules, module);
  };
  const firstShown = order.find(shownOf);

  const move = async (index: number, by: -1 | 1) => {
    const next = [...order];
    const target = index + by;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setSaving(true);
    const saved = await setMinSideTabOrder(next);
    setSaving(false);
    if (!saved) return;
    const first = next.find(shownOf);
    showFeedback(first ? `Menyen er lagret. Min side åpner nå på «${defOf(first).label}».` : "Menyen er lagret.");
  };

  return (
    <section aria-label="Rekkefølge på menyen" className="space-y-3">
      <h2 className="text-[11px] font-black uppercase tracking-wider text-[var(--studio-muted)]">Menyen på Min side</h2>
      <div className={`${studioCard} p-5 space-y-3`}>
        <p className="text-xs text-[var(--studio-muted)]">
          Flytt det som skal komme først øverst. Det første punktet er det Min side åpner på, for alle som logger inn.
        </p>
        <ol className="space-y-1.5">
          {order.map((id, index) => {
            const { label, icon: Icon } = defOf(id);
            const shown = shownOf(id);
            return (
              <li
                key={id}
                className={`flex items-center gap-3 rounded-xl border border-[var(--studio-border)] px-3 py-2 ${shown ? "" : "opacity-60"}`}
              >
                <Icon className="w-4 h-4 text-[var(--studio-muted)] shrink-0" />
                <span className="min-w-0 flex-1 text-sm font-bold text-[var(--studio-text)]">
                  {label}
                  {id === firstShown && <span className="ml-2 text-[11px] font-bold text-emerald-700">Åpner her</span>}
                  {!shown && <span className="ml-2 text-[11px] font-medium text-[var(--studio-muted)]">Slått av</span>}
                </span>
                <button
                  type="button"
                  aria-label={`Flytt «${label}» opp`}
                  disabled={saving || index === 0}
                  onClick={() => move(index, -1)}
                  className="p-1.5 rounded-lg border border-[var(--studio-border)] cursor-pointer hover:bg-slate-50 disabled:opacity-40 disabled:cursor-default"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Flytt «${label}» ned`}
                  disabled={saving || index === order.length - 1}
                  onClick={() => move(index, 1)}
                  className="p-1.5 rounded-lg border border-[var(--studio-border)] cursor-pointer hover:bg-slate-50 disabled:opacity-40 disabled:cursor-default"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
};
