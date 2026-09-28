import fs from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(__dirname, "..", "..", "..", "test-results", "cross-system");
const OUT_FILE = path.join(OUT_DIR, "cross-system-results.json");

export type Severity = "Critical" | "High" | "Medium" | "Low";
export type FlowStatus = "PASS" | "FAIL" | "BLOCKED" | "MISSING";

export type IssueRecord = {
  id: string;
  title: string;
  category: string;
  severity: Severity;
  sourceApp: string;
  targetApp: string;
  workflow: string;
  expected: string;
  actual: string;
  apiEndpoint?: string;
  httpMethod?: string;
  requestEvidence?: unknown;
  responseEvidence?: unknown;
  dbEvidence?: unknown;
  adminUiState?: string;
  customerUiState?: string;
  reproSteps: string[];
};

export type FlowRecord = {
  id: string;
  title: string;
  category: string;
  status: FlowStatus;
  adminDashboard?: string;
  backendApi?: string;
  database?: string;
  customerWebApp?: string;
  durationMs?: number;
  details?: string;
  evidence?: Record<string, unknown>;
};

type Store = {
  startedAt: string;
  flows: FlowRecord[];
  issues: IssueRecord[];
  consoleErrors: string[];
};

function load(): Store {
  try {
    return JSON.parse(fs.readFileSync(OUT_FILE, "utf8")) as Store;
  } catch {
    return { startedAt: new Date().toISOString(), flows: [], issues: [], consoleErrors: [] };
  }
}

function save(s: Store): void {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const tmp = `${OUT_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(s, null, 2));
  fs.renameSync(tmp, OUT_FILE);
}

export function resetResults(): void {
  save({ startedAt: new Date().toISOString(), flows: [], issues: [], consoleErrors: [] });
}

export function recordFlow(flow: FlowRecord): void {
  const s = load();
  s.flows.push(flow);
  save(s);
}

export function recordIssue(issue: IssueRecord): void {
  const s = load();
  s.issues.push(issue);
  save(s);
}

export function recordConsoleError(source: string, message: string): void {
  const s = load();
  s.consoleErrors.push(`[${source}] ${message}`.slice(0, 500));
  save(s);
}

export function getResults(): Store {
  return load();
}

/** Convenience: record a flow and (on non-pass) an issue in one call. */
export function verdict(
  flow: FlowRecord,
  issue?: Omit<IssueRecord, "id" | "category" | "title"> & { title?: string },
): void {
  recordFlow(flow);
  if (flow.status !== "PASS" && issue) {
    recordIssue({
      id: `ISSUE-${flow.id}`,
      title: issue.title ?? flow.title,
      category: flow.category,
      severity: issue.severity,
      sourceApp: issue.sourceApp,
      targetApp: issue.targetApp,
      workflow: issue.workflow,
      expected: issue.expected,
      actual: issue.actual,
      apiEndpoint: issue.apiEndpoint,
      httpMethod: issue.httpMethod,
      requestEvidence: issue.requestEvidence,
      responseEvidence: issue.responseEvidence,
      dbEvidence: issue.dbEvidence,
      adminUiState: issue.adminUiState,
      customerUiState: issue.customerUiState,
      reproSteps: issue.reproSteps,
    });
  }
}
