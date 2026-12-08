import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, disableNetwork, setDoc } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { UNCONFIGURED, firebaseOptionsOf, readInstallationConfig } from './installation';

// Which project this installation belongs to comes from its settings (see installation.ts).
// Without them the app is not drawn (see main.tsx); the stand-in only lets this file be loaded.
const installation = readInstallationConfig(import.meta.env);
const config = installation ?? UNCONFIGURED;

const app = initializeApp(firebaseOptionsOf(config));
export const db = config.firestoreDatabaseId ? getFirestore(app, config.firestoreDatabaseId) : getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

const LOCAL_OFFLINE = import.meta.env.DEV && import.meta.env.VITE_LOCAL_OFFLINE === 'true';

async function seedLocalOfflineDatabase(): Promise<void> {
  const [
    { FULL_DEMO_COUNTS, demoSemesterPlanDocument, demoTemplateDocument, getCustomMockDocuments, storedFormOf },
    { CMS_COLLECTIONS, COLLECTIONS },
    { SURFACES_DOC_ID, SURFACES_RECORD },
    { ADDONS_DOC_ID, ADDONS_RECORD },
    { moveByDays },
    { sanitizeForFirestore },
  ] = await Promise.all([
    import('./data/mockDocuments'),
    import('./data/collections'),
    import('./data/settingsRecords'),
    import('./utils/addons'),
    import('./utils/dates'),
    import('./utils/firestoreData'),
  ]);

  const now = Date.now();
  const docs = [
    ...getCustomMockDocuments(FULL_DEMO_COUNTS, now).map(storedFormOf),
    demoTemplateDocument(),
    demoSemesterPlanDocument(now),
    {
      collection: CMS_COLLECTIONS.SETTINGS,
      id: ADDONS_DOC_ID,
      data: { recordType: ADDONS_RECORD, on: {}, leaderPersonOverviewScope: 'own_group' },
    },
    {
      collection: CMS_COLLECTIONS.SETTINGS,
      id: SURFACES_DOC_ID,
      data: { recordType: SURFACES_RECORD, minSide: true, ownWebsite: true },
    },
  ];

  // Add long-horizon semester gatherings (~4 and ~6 months ahead) with confirmed, pending,
  // and same-day double-booked assignments derived dynamically from the seeded mock groups/persons.
  const groups = docs.filter((d) => d.collection === COLLECTIONS.GROUPS).map((d) => d.data as { id: string; name: string; leaderIds: string[]; memberIds: string[] });
  const persons = docs.filter((d) => d.collection === COLLECTIONS.PERSONS).map((d) => d.data as { id: string; name: string });
  const primaryGroup = groups.find((g) => g.leaderIds.length > 0 && g.memberIds.length > 0);
  const secondaryGroup = groups.find((g) => g.id !== primaryGroup?.id && g.leaderIds.length > 0 && g.memberIds.length > 0);

  if (primaryGroup && persons.length > 0) {
    const memberId = primaryGroup.memberIds.find((id) => !primaryGroup.leaderIds.includes(id)) ?? primaryGroup.memberIds[0];
    const memberName = persons.find((p) => p.id === memberId)?.name ?? 'Frivillig';
    const baseIso = new Date(now).toISOString();
    const g4Start = moveByDays(baseIso, 120);
    const g6Start = moveByDays(baseIso, 180);

    docs.push(
      {
        collection: COLLECTIONS.GATHERINGS,
        id: 'gathering-semester-4m',
        data: {
          id: 'gathering-semester-4m',
          groupId: primaryGroup.id,
          title: 'Semestergudstjeneste',
          startsAt: g4Start,
          location: 'Kirken',
          type: 'arrangement',
          visibility: 'offentlig',
          isPublic: true,
          isGudstjeneste: true,
        },
      },
      {
        collection: COLLECTIONS.GATHERINGS,
        id: 'gathering-semester-6m',
        data: {
          id: 'gathering-semester-6m',
          groupId: primaryGroup.id,
          title: 'Sommeravslutning',
          startsAt: g6Start,
          location: 'Kirken',
          type: 'arrangement',
          visibility: 'offentlig',
          isPublic: true,
          isGudstjeneste: true,
        },
      },
      {
        collection: COLLECTIONS.TASKS,
        id: 'task-semester-4m-a',
        data: {
          id: 'task-semester-4m-a',
          gatheringId: 'gathering-semester-4m',
          groupId: primaryGroup.id,
          title: 'Teknikk og lyd',
          status: 'confirmed',
          neededCount: 1,
        },
      },
      {
        collection: COLLECTIONS.TASKS,
        id: 'task-semester-4m-b',
        data: {
          id: 'task-semester-4m-b',
          gatheringId: 'gathering-semester-4m',
          groupId: secondaryGroup?.id ?? primaryGroup.id,
          title: 'Vertskap',
          status: 'assigned',
          neededCount: 1,
        },
      },
      {
        collection: COLLECTIONS.TASKS,
        id: 'task-semester-6m-a',
        data: {
          id: 'task-semester-6m-a',
          gatheringId: 'gathering-semester-6m',
          groupId: primaryGroup.id,
          title: 'Møtevert',
          status: 'assigned',
          neededCount: 1,
        },
      },
      {
        collection: COLLECTIONS.ASSIGNMENTS,
        id: 'assign-semester-4m-a',
        data: {
          id: 'assign-semester-4m-a',
          taskId: 'task-semester-4m-a',
          personId: memberId,
          personName: memberName,
          gatheringId: 'gathering-semester-4m',
          gatheringGroupId: primaryGroup.id,
          taskGroupId: primaryGroup.id,
          gatheringPublic: true,
          response: 'confirmed',
          assignedAt: baseIso,
          respondedAt: baseIso,
        },
      },
      {
        collection: COLLECTIONS.ASSIGNMENTS,
        id: 'assign-semester-4m-b',
        data: {
          id: 'assign-semester-4m-b',
          taskId: 'task-semester-4m-b',
          personId: memberId,
          personName: memberName,
          gatheringId: 'gathering-semester-4m',
          gatheringGroupId: primaryGroup.id,
          taskGroupId: secondaryGroup?.id ?? primaryGroup.id,
          gatheringPublic: true,
          response: 'pending',
          assignedAt: baseIso,
        },
      },
      {
        collection: COLLECTIONS.ASSIGNMENTS,
        id: 'assign-semester-6m-a',
        data: {
          id: 'assign-semester-6m-a',
          taskId: 'task-semester-6m-a',
          personId: memberId,
          personName: memberName,
          gatheringId: 'gathering-semester-6m',
          gatheringGroupId: primaryGroup.id,
          taskGroupId: primaryGroup.id,
          gatheringPublic: true,
          response: 'pending',
          assignedAt: baseIso,
        },
      }
    );
  }

  for (const item of docs) {
    void setDoc(doc(db, item.collection, item.id), sanitizeForFirestore(item.data));
  }
}

if (LOCAL_OFFLINE) {
  void disableNetwork(db).then(() => seedLocalOfflineDatabase());
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  if (LOCAL_OFFLINE) return true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log('Successfully connected to Firestore database:', config.firestoreDatabaseId ?? '(default)');
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    } else {
      console.warn('Firestore connection check notice:', error);
    }
    return false;
  }
}

// Run connection test on init, when there is a database to reach
if (installation && !LOCAL_OFFLINE) testConnection();
