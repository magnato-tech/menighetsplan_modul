import type { HideableMenuTab } from "../../utils/adminMenu";
import type { StudioArea } from "./studioAreas";

// What the choice «Menyen i admin» on the page Moduler (and in the demo's setup) calls each entry
// that can be hidden, and which part of the menu it is in. The names are the ones the menu shows.
// Keyed by tab, so a new hideable tab cannot be added without a name here.

export interface MenuChoiceText {
  label: string;
  part: StudioArea;
}

export const MENU_CHOICE_TEXT: Record<HideableMenuTab, MenuChoiceText> = {
  "planlegger-samlinger": { label: "Kalender", part: "planlegging" },
  "planlegger-oppgaver": { label: "Trenger oppfølging", part: "planlegging" },
  "planlegger-grupper": { label: "Grupper & Husfellesskap", part: "planlegging" },
  "planlegger-personer": { label: "Personer", part: "planlegging" },
  personoversikt: { label: "Personoversikt", part: "planlegging" },
  innlogging: { label: "Innlogging", part: "planlegging" },
  aktivitet: { label: "Aktivitet", part: "planlegging" },
  "planlegger-medlemskap": { label: "Oppgaver", part: "planlegging" },
  "planlegger-maler": { label: "Maler", part: "planlegging" },
  arshjul: { label: "Årshjul", part: "planlegging" },
  epost: { label: "Send e-post", part: "planlegging" },
  "planlegger-roller": { label: "Roller", part: "planlegging" },
  "cms-sider": { label: "Sider & Innhold", part: "nettside" },
  "cms-nyheter": { label: "Aktuelt & Nyheter", part: "nettside" },
  "cms-taler": { label: "Taler & Prekener", part: "nettside" },
  "cms-stab": { label: "Lederskap & Stab", part: "nettside" },
  "cms-medier": { label: "Mediebibliotek", part: "nettside" },
  "cms-design": { label: "Tema & Designsystem", part: "nettside" },
  "cms-innstillinger": { label: "Nettside-innstillinger", part: "nettside" },
  "cms-overstyringer": { label: "Arrangementer på nettsiden", part: "nettside" },
  "cms-papirkurv": { label: "Papirkurv", part: "nettside" },
};
