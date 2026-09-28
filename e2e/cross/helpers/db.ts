import { createRequire } from "node:module";
import path from "node:path";
import { BACKEND_DIR, MONGO_URI } from "./crossEnv";

/**
 * Direct MongoDB source-of-truth access for cross-system validation.
 * Reuses the BACKEND's own mongoose install (no new dependency, no mock layer).
 * Read-only: helpers below never write — tests only mutate via real APIs/UI.
 */
const backendRequire = createRequire(path.join(BACKEND_DIR, "package.json"));
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mongoose: any = backendRequire("mongoose");

let connected = false;
let conn: typeof mongoose | null = null;

export async function dbConnect(): Promise<boolean> {
  if (connected && conn) return true;
  if (!MONGO_URI) return false;
  try {
    conn = await mongoose.connect(MONGO_URI, {
      dbName: undefined, // db name comes from the URI (selorg_test_02)
      serverSelectionTimeoutMS: 15_000,
      maxPoolSize: 3,
    });
    connected = true;
    return true;
  } catch {
    connected = false;
    return false;
  }
}

export function dbAvailable(): boolean {
  return connected && !!conn && mongoose.connection?.readyState === 1;
}

/** Fetch a single document from a collection by ObjectId string. */
export async function dbFindById(
  collection: string,
  id: string,
): Promise<Record<string, unknown> | null> {
  if (!dbAvailable()) return null;
  try {
    const oid = new mongoose.Types.ObjectId(id);
    return await mongoose.connection.db.collection(collection).findOne({ _id: oid });
  } catch {
    return null;
  }
}

/** Fetch a single document by an arbitrary filter. */
export async function dbFindOne(
  collection: string,
  filter: Record<string, unknown>,
): Promise<Record<string, unknown> | null> {
  if (!dbAvailable()) return null;
  try {
    return await mongoose.connection.db.collection(collection).findOne(filter);
  } catch {
    return null;
  }
}

export async function dbFind(
  collection: string,
  filter: Record<string, unknown>,
  opts?: { sort?: Record<string, 1 | -1>; limit?: number },
): Promise<Array<Record<string, unknown>>> {
  if (!dbAvailable()) return [];
  try {
    let cursor = mongoose.connection.db.collection(collection).find(filter);
    if (opts?.sort) cursor = cursor.sort(opts.sort);
    if (opts?.limit) cursor = cursor.limit(opts.limit);
    return await cursor.toArray();
  } catch {
    return [];
  }
}

/** List collection names (used to discover banner/wallet/coupon collections). */
export async function dbListCollections(): Promise<string[]> {
  if (!dbAvailable()) return [];
  try {
    const cols = await mongoose.connection.db.listCollections().toArray();
    return cols.map((c: { name: string }) => c.name);
  } catch {
    return [];
  }
}

export async function dbDisconnect(): Promise<void> {
  if (conn) {
    try {
      await mongoose.disconnect();
    } catch {
      /* ignore */
    }
  }
  connected = false;
  conn = null;
}

/** Well-known collections (from backend model registrations). */
export const COLLECTIONS = {
  orders: "customer_orders",
  users: "customer_users",
  products: "customer_products",
  categories: "customer_categories",
  addresses: "customer_addresses",
  notifications: "customer_notifications",
  pages: "customer_pages",
  otpSessions: "customer_otp_sessions",
} as const;
