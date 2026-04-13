import { TestCaseDraft } from "./types";

const AIO_BASE = "https://tcms.aiojiraapps.com/aio-tcms/api/v1";

const PRIORITY_IDS: Record<string, number> = {
  Critical: 35005,
  High: 35006,
  Medium: 35007,
  Low: 35008,
  Lowest: 35009,
};

const TYPE_IDS: Record<string, number> = {
  Unit: 43088,
  Integration: 43089,
  Functional: 43090,
  API: 43091,
  Performance: 43092,
  Security: 43093,
};

function aioHeaders(authKey: string): Record<string, string> {
  return {
    Accept: "application/json;charset=utf-8",
    "Content-Type": "application/json",
    Authorization: `AioAuth ${authKey}`,
  };
}

function findFolderInTree(items: any[], name: string): number | null {
  for (const item of items) {
    const itemName: string = item.name ?? item.folderName ?? "";
    if (itemName.toLowerCase() === name.toLowerCase()) {
      return item.ID ?? item.id ?? item.folderId ?? item.folderID ?? null;
    }
    const children: any[] = item.children ?? item.subFolders ?? [];
    if (children.length > 0) {
      const found = findFolderInTree(children, name);
      if (found !== null) return found;
    }
  }
  return null;
}

export interface AioFolder {
  name: string;
  id: number;
}

function flattenFolders(items: any[]): AioFolder[] {
  const result: AioFolder[] = [];
  for (const item of items) {
    const name: string = item.name ?? item.folderName ?? "";
    const id: number = item.ID ?? item.id ?? item.folderId ?? item.folderID ?? 0;
    if (name && id) result.push({ name, id });
    const children: any[] = item.children ?? item.subFolders ?? item.childFolders ?? [];
    if (children.length > 0) result.push(...flattenFolders(children));
  }
  return result;
}

export async function listAioFolders(authKey: string, projectKey: string): Promise<AioFolder[]> {
  const res = await fetch(`${AIO_BASE}/project/${projectKey}/testcase/folder`, {
    headers: aioHeaders(authKey),
  });
  if (!res.ok) throw new Error(`AIO folder fetch failed: ${res.status} ${await res.text()}`);
  const data = await res.json() as any;
  const items: any[] = Array.isArray(data) ? data : (data?.data ?? data?.folders ?? []);
  return flattenFolders(items);
}

export async function testAioConnection(authKey: string, projectKey: string): Promise<boolean> {
  const res = await fetch(`${AIO_BASE}/project/${projectKey}/testcase/folder`, {
    headers: aioHeaders(authKey),
  });
  return res.ok;
}

export async function getAioFolderId(
  authKey: string,
  projectKey: string,
  folderName: string
): Promise<number | null> {
  const res = await fetch(`${AIO_BASE}/project/${projectKey}/testcase/folder`, {
    headers: aioHeaders(authKey),
  });
  if (!res.ok) throw new Error(`AIO folder fetch failed: ${res.status} ${await res.text()}`);

  const data = await res.json() as any;
  const items: any[] = Array.isArray(data) ? data : (data?.data ?? data?.folders ?? []);
  return findFolderInTree(items, folderName);
}

export interface AioCreateResult {
  key: string;
  id: string;
}

export async function createAioTestCase(
  authKey: string,
  projectKey: string,
  folderId: number,
  jiraRequirementId: string,
  tc: TestCaseDraft
): Promise<AioCreateResult> {
  const priorityId = PRIORITY_IDS[tc.priority] ?? PRIORITY_IDS.Medium;
  const typeId = TYPE_IDS[tc.type] ?? TYPE_IDS.Functional;

  const payload = {
    title: tc.title,
    precondition: tc.precondition,
    priority: { ID: priorityId },
    status: { ID: 28141 },      // Published
    type: { ID: typeId },
    scriptType: { ID: 14749 }, // Classic
    folder: { ID: folderId },
    steps: tc.steps.map((s) => ({
      stepType: "TEXT",
      step: s.step,
      data: s.data,
      expectedResult: s.expectedResult,
    })),
    jiraRequirementIDs: [parseInt(jiraRequirementId, 10)],
    tags: [{ name: ["Added_By_AI", ...tc.tags].join("; ") }],
  };

  const res = await fetch(`${AIO_BASE}/project/${projectKey}/testcase`, {
    method: "POST",
    headers: aioHeaders(authKey),
    body: JSON.stringify(payload),
  });

  if (!res.ok) throw new Error(`AIO create failed ${res.status}: ${await res.text()}`);
  return res.json() as Promise<AioCreateResult>;
}
