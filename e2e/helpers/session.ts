import type { Page } from "@playwright/test";
import { createApiContext, loginWithTestOtp } from "./api";
import { TEST_MOBILE, TEST_OTP } from "./env";

export type SessionUser = {
  _id: string;
  name: string;
  email: string | null;
  phoneNumber: string | null;
};

/** Inject authenticated session into browser storage + cookies, then reload. */
export async function injectSession(
  page: Page,
  token: string,
  user: SessionUser,
): Promise<void> {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.evaluate(
    ({ token, user }) => {
      const userJson = JSON.stringify({
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phoneNumber,
        phoneVerified: true,
      });
      document.cookie = `selorg_token=${encodeURIComponent(token)}; path=/; max-age=604800; samesite=lax`;
      document.cookie = `selorg_user=${encodeURIComponent(userJson)}; path=/; max-age=604800; samesite=lax`;
      window.dispatchEvent(new Event("selorg:auth"));
    },
    { token, user },
  );
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(600);
}

export async function clearSession(page: Page): Promise<void> {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
    document.cookie.split(";").forEach((c) => {
      const name = c.split("=")[0]?.trim();
      if (name) document.cookie = `${name}=; path=/; max-age=0`;
    });
  });
  await page.context().clearCookies();
}

/** Login via API and inject into page. Returns token + user. */
export async function loginAndInject(page: Page): Promise<{ token: string; user: SessionUser }> {
  const ctx = await createApiContext();
  const { token, user } = await loginWithTestOtp(ctx);
  await ctx.dispose();
  await injectSession(page, token, user);
  return { token, user };
}

/** Full UI OTP login with real backend — returns after session is present. */
export async function uiLoginWithOtp(
  page: Page,
  opts?: { mobile?: string; otp?: string; expectSuccess?: boolean },
): Promise<{
  sendStatus: number;
  verifyStatus: number | null;
  token: string | null;
}> {
  const mobile = opts?.mobile ?? TEST_MOBILE;
  const otp = opts?.otp ?? TEST_OTP;
  const expectSuccess = opts?.expectSuccess !== false;

  await page.goto("/auth", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /log in/i }).first().click().catch(() => undefined);

  const phoneInput = page.getByPlaceholder(/mobile number|phone number/i);
  await phoneInput.click();
  await phoneInput.fill("");
  await phoneInput.pressSequentially(mobile, { delay: 30 });

  const sendWait = page.waitForResponse(
    (r) => r.url().includes("/auth/send-otp") && r.request().method() === "POST",
    { timeout: 30_000 },
  );
  await page.getByRole("button", { name: /^Continue$/i }).click();
  const sendRes = await sendWait;
  const sendStatus = sendRes.status();

  if (!sendRes.ok()) {
    return { sendStatus, verifyStatus: null, token: null };
  }

  await page.getByLabel(/one-time passcode/i).waitFor({ timeout: 15_000 });
  await page.getByLabel(/one-time passcode/i).click();
  await page.getByLabel(/one-time passcode/i).fill("");
  await page.getByLabel(/one-time passcode/i).pressSequentially(otp, { delay: 40 });

  const verifyWait = page.waitForResponse(
    (r) => r.url().includes("/auth/verify-otp") && r.request().method() === "POST",
    { timeout: 30_000 },
  );
  await page.getByRole("button", { name: /Verify & continue/i }).click();
  const verifyRes = await verifyWait;
  const verifyStatus = verifyRes.status();

  if (expectSuccess) {
    await page.waitForTimeout(1200);
  }

  const token = await getSessionToken(page);
  return { sendStatus, verifyStatus, token };
}

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

export async function getSessionToken(page: Page): Promise<string | null> {
  return page.evaluate(readCookie, "selorg_token");
}
