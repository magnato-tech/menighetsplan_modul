import { DEMO_SITE } from "../demoSite";
import { collectionPrefixOf } from "../utils/demoSite";

// Names of every Firestore collection the app reads or writes.
//
// The names are the plain ones below everywhere but one place: in the demo, a visitor who has
// chosen to look at another congregation than the example (see utils/demoSite.ts) gets that
// congregation's collections, which lie beside the example's in the demo's database with the
// congregation's id in front ("sogne-cms_pages"). The whole app follows, because nothing in it
// writes the name of a collection anywhere but here.

const PLANNER_NAMES = {
  PERSONS: "persons",
  GROUPS: "groups",
  GATHERINGS: "gatherings",
  TASKS: "tasks",
  ASSIGNMENTS: "assignments",
  GROUP_MESSAGES: "groupMessages",
  MEMBER_PROPOSALS: "memberProposals",
  MEMBERSHIP_APPLICATIONS: "membershipApplications",
  MEMBERSHIP_CLERK_TASKS: "membershipClerkTasks",
  GATHERING_ATTENDANCES: "gatheringAttendances",
  GATHERING_HEADCOUNTS: "gatheringHeadcounts",
  VOLUNTEER_ROLES: "volunteer_roles",
} as const;

const CMS_NAMES = {
  PAGES: "cms_pages",
  NEWS: "cms_news",
  SERMONS: "cms_sermons",
  STAFF: "cms_staff",
  SETTINGS: "cms_settings",
  MEDIA: "cms_media",
} as const;

/**
 * Who may sign in: one document for each e-mail address that belongs to exactly one person in
 * the register (see utils/logins.ts). The database rules read it to know who is asking.
 *
 * It is not content. It follows from the register, so it is never part of a dataset, and the
 * demo, where nobody signs in, is without it.
 */
export const LOGINS_COLLECTION = "logins";

/**
 * Every request for a sign-in link: one document per request, written by the installation's
 * function (server/signInEmail.ts) and read by an administrator in the Innlogging tab. Kept for 90
 * days. Not content, like the logins.
 */
export const LOGIN_REQUESTS_COLLECTION = "loginRequests";

/**
 * What the website shows of the register: one document for each person who has consented to a
 * public profile, holding the public fields and nothing else (see publicCopyOf in
 * utils/publicProfile.ts). Anyone may read it, and nobody but those in the register may read
 * the register itself. Like the logins it follows from the register, and is not content.
 */
export const PUBLIC_PROFILES_COLLECTION = "publicProfiles";

/**
 * What a signed-in person may know about the people in their groups, written from the register
 * by an administrator's browser (see utils/groupAccess.ts). Not content: not part of a dataset,
 * and not used in the demo, where anyone can open the register.
 */
export const GROUP_DIRECTORY_COLLECTION = "groupDirectory";
export const GROUP_LEADER_EMAILS_COLLECTION = "groupLeaderEmails";
export const MEMBER_NAMES_COLLECTION = "memberNames";
export const PUBLIC_GROUP_CARDS_COLLECTION = "publicGroupCards";
export const GATHERING_READERS_COLLECTION = "gatheringReaders";

/**
 * Who has unsubscribed from the newsletter: one document named by the key in the link they
 * pressed, and nothing else in it (see utils/newsletter.ts). Anyone may add one; only an
 * administrator may list them. Not content: not part of a dataset, and not used in the demo,
 * which sends no e-mail.
 */
export const NEWSLETTER_OPT_OUTS_COLLECTION = "newsletterOptOuts";

/**
 * The e-mail lists made on the «Personer» tab (see utils/emailLists.ts): one document per list, with its
 * filter or its persons. Only an administrator reads or writes them. Not content, like the logins: not part of
 * ALL_COLLECTIONS, not in a dataset, and not in the demo.
 */
export const EMAIL_LISTS_COLLECTION = "emailLists";

const PREFIX = collectionPrefixOf(DEMO_SITE);

/** The names as the congregation being looked at has them. They keep their plain types: no code tells the two apart. */
const forThisSite = <Names extends Record<string, string>>(names: Names): Names =>
  PREFIX ? (Object.fromEntries(Object.entries(names).map(([key, name]) => [key, PREFIX + name])) as Names) : names;

export const COLLECTIONS = forThisSite(PLANNER_NAMES);

export const CMS_COLLECTIONS = forThisSite(CMS_NAMES);

// cms_settings holds a single document
export const CMS_SETTINGS_DOC_ID = "global";

/**
 * Givertjeneste (see utils/giving/): the gift purposes an administrator keeps, who has been given which right,
 * and the log of those changes. Not content: not part of ALL_COLLECTIONS or PLAIN_COLLECTIONS and not in a
 * dataset, so emptying or fetching a database never touches them. The demo has them too, each congregation its
 * own, and its nightly reset fills them (see utils/demoReset.ts).
 */
export const GIVING_PLAIN_COLLECTIONS = {
  PURPOSES: "givingPurposes",
  ACCESS: "givingAccess",
  LOG: "givingLog",
  GIVERS: "givers",
  AGREEMENTS: "giftAgreements",
  EVENTS: "givingEvents",
} as const;

const GIVING_COLLECTIONS = forThisSite(GIVING_PLAIN_COLLECTIONS);

export const GIVING_PURPOSES_COLLECTION = GIVING_COLLECTIONS.PURPOSES;
export const GIVING_ACCESS_COLLECTION = GIVING_COLLECTIONS.ACCESS;
export const GIVING_LOG_COLLECTION = GIVING_COLLECTIONS.LOG;
export const GIVING_GIVERS_COLLECTION = GIVING_COLLECTIONS.GIVERS;
export const GIVING_AGREEMENTS_COLLECTION = GIVING_COLLECTIONS.AGREEMENTS;
export const GIVING_EVENTS_COLLECTION = GIVING_COLLECTIONS.EVENTS;

/**
 * Utleie (see the plan in docs/menighetsplan-utleie-mvp-v1.md): the houses a congregation rents out, the people and
 * organisations that rent, and the bookings. The tenants are not persons of the register. Only an administrator reads or
 * writes them. Not content: not part of ALL_COLLECTIONS or PLAIN_COLLECTIONS and not in a dataset, so emptying or fetching
 * a database never touches them. The demo has them too, each congregation its own, and its nightly reset empties them
 * (scripts/reset-demo.ts).
 */
export const RENTAL_PLAIN_COLLECTIONS = {
  OBJECTS: "rentalObjects",
  TENANTS: "rentalTenants",
  BOOKINGS: "rentalBookings",
} as const;

const RENTAL_COLLECTIONS = forThisSite(RENTAL_PLAIN_COLLECTIONS);

export const RENTAL_OBJECTS_COLLECTION = RENTAL_COLLECTIONS.OBJECTS;
export const RENTAL_TENANTS_COLLECTION = RENTAL_COLLECTIONS.TENANTS;
export const RENTAL_BOOKINGS_COLLECTION = RENTAL_COLLECTIONS.BOOKINGS;

export const ALL_COLLECTIONS: readonly string[] = [
  ...Object.values(COLLECTIONS),
  ...Object.values(CMS_COLLECTIONS),
];

/**
 * The plain names, with no congregation in front: what a dataset file calls the collections,
 * and what the reset of the demo puts each congregation's id in front of.
 */
export const PLAIN_COLLECTIONS: readonly string[] = [...Object.values(PLANNER_NAMES), ...Object.values(CMS_NAMES)];

/** Where a congregation in the demo keeps its settings, asked before it is chosen. */
export const settingsCollectionOf = (site: string | null): string => collectionPrefixOf(site) + CMS_NAMES.SETTINGS;
