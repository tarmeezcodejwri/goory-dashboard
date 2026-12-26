// Run with a local dashboard build and Playwright from the QA environment.
import { strict as assert } from "node:assert";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";
const { chromium } = createRequire(import.meta.url)("playwright");
const baseURL = process.env.SHOP_TEST_URL || "http://127.0.0.1:3000";
assert.ok(["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname));
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function admin(t, path, routes, width = 1280) {
  const page = await browser.newPage({ baseURL, serviceWorkers: "block", viewport: { width, height: 850 } });
  t.after(() => page.close());
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  t.after(() => assert.deepEqual(errors, []));
  await page.addInitScript(() => localStorage.setItem("admin_token", "test-only"));
  await page.route("**/*", async route => {
    const req = route.request();
    const url = new URL(req.url());
    const prefix = "/api/v1/admin";
    if (url.pathname.startsWith(prefix)) {
      const key = url.pathname.slice(prefix.length);
      const data = key === "/auth/me" ? { id: 1, name: "مشرف", is_active: true, role: "manager", permissions: ["orders", "catalog", "catalog.write", "settings", "dashboard"] }
        : routes[key]?.(req, url) ?? [];
      return route.fulfill({ json: { success: true, data, meta: { current_page: 1, last_page: 1, per_page: 15, total: data.length || 0 } } });
    }
    if (url.origin === new URL(baseURL).origin) return route.continue();
    return route.abort();
  });
  await page.goto(path, { waitUntil: "domcontentloaded" });
  return page;
}

test("completed queue entries can return to work, with both counters reloaded", async t => {
  let done = true;
  let reverts = 0;
  const page = await admin(t, "/sim-queue", {
    "/sim-queue/summary": () => ({ waiting: 0, in_progress: +!done, done_today: +done, cities: [], branches: [], carriers: [] }),
    "/sim-queue": (_, url) => {
      const status = url.searchParams.get("status");
      if (done !== (status === "done")) return [];
      return [{ id: 3, order: { order_number: "QA-42", delivery_method: "esim" }, products: [], queued_at: "2026-12-22T11:00:00Z",
        status: done ? "done" : "in_progress", position: null, completed_by: done ? "مشرف" : null }];
    },
    "/sim-queue/3/revert": req => { assert.equal(req.method(), "POST"); reverts++; done = false; return {}; },
  }, 390);
  page.on("dialog", dialog => dialog.accept());
  const filter = page.getByLabel("الحالة", { exact: true });
  await filter.selectOption("done");
  await page.getByRole("button", { name: "تراجع عن التنفيذ" }).click();
  await page.locator("dd").nth(2).getByText("0").waitFor();
  await filter.selectOption("in_progress");
  await page.getByText("QA-42").waitFor();
  assert.equal(await page.locator("dd").nth(1).textContent(), "1");
  assert.equal(reverts, 1);
});

test("the editor selects a hidden child independently and permits removing the last category", async t => {
  const page = await admin(t, "/products", {
    "/categories": () => [{ id: 1, name_ar: "الأب", name_en: "Parent", is_active: true },
      { id: 2, name_ar: "الفرع", name_en: "Child", parent_id: 1, is_active: false }],
  });
  await page.getByRole("button", { name: "إضافة منتج" }).first().click();
  const group = page.getByRole("group", { name: /التصنيفات/ });
  await group.getByRole("checkbox", { name: "الأب", exact: true }).check();
  await group.getByRole("checkbox", { name: /الأب.*الفرع.*مخفي/ }).check();
  await group.getByRole("button", { name: "إزالة الأب", exact: true }).click();
  assert.equal(await group.locator("input:checked").count(), 1);
  await group.getByRole("button", { name: /إزالة .*الفرع/ }).click();
  assert.equal(await group.locator("input:checked").count(), 0);
  await page.getByText(/العلامة التجارية \(اختياري\)/).waitFor();
});

test("shipping includes unsaved tracking, pickup skips tracking and rollback uses its own endpoint", async t => {
  const order = { id: 42, order_number: "TEST-42", total_amount: "100.00", order_status: "confirmed",
    fulfillment_method: "shipping", previous_status: "pending", payment_status: "paid", created_at: "2026-12-18T00:00:00Z" };
  const calls = [];
  const page = await admin(t, "/orders", {
    "/orders": () => [order],
    "/orders/42": () => order,
    "/orders/42/status": req => { calls.push(req.postDataJSON()); return order; },
    "/orders/42/revert": req => { calls.push(req.method()); return order; },
  });
  for (const status of ["مشحون", "جاهز للاستلام", "معلق"]) {
    order.fulfillment_method = status === "مشحون" ? "shipping" : "pickup";
    await page.getByRole("button", { name: "عرض", exact: true }).first().click();
    const dialog = page.getByRole("dialog");
    const trigger = dialog.getByLabel("حالة الطلب");
    if (status === "مشحون") {
      await dialog.getByLabel("شركة الشحن", { exact: true }).fill("QA");
      await dialog.getByLabel("رقم التتبع", { exact: true }).fill("T-42");
    }
    await trigger.click();
    await page.getByRole("option", { name: status, exact: true }).click();
    if (status !== "مشحون") assert.equal(await dialog.getByLabel("شركة الشحن").count(), 0);
    await dialog.getByRole("button", { name: "حفظ", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
  }
  assert.deepEqual(calls, [
    { status: "shipped", shipment: { carrier: "QA", tracking_number: "T-42", tracking_url: null } },
    { status: "shipped" }, "POST",
  ]);
});

test("operator fee inputs survive saving and reloading independently", async t => {
  let settings = { is_enabled: true, requires_consent: false, policy_version: 1, question_enabled: false, methods: {
    local_delivery: { enabled: false, fee: 0 }, nationwide_shipping: { enabled: false, fee: 0 },
    branch_pickup: { enabled: false, fee: 5 }, esim: { enabled: true, fee: 0, carrier_fees: [] },
  } };
  const page = await admin(t, "/settings/system", {
    "/settings/sim": req => { if (req.method() === "PUT") settings = req.postDataJSON(); return settings; },
    "/carriers": () => [{ id: 11, name_ar: "مشغل أول" }, { id: 12, name_ar: "مشغل ثان" }],
  });
  const sim = page.locator("#sim-settings");
  await sim.getByLabel(/مشغل أول/).fill("7");
  await sim.getByLabel(/مشغل ثان/).fill("9.25");
  await sim.getByRole("button", { name: "حفظ إعدادات الشرائح" }).click();
  await sim.getByText(/تم حفظ إعدادات الشرائح/).waitFor();
  assert.equal(settings.methods.branch_pickup.fee, 5);
  assert.deepEqual(settings.methods.esim.carrier_fees, [{ carrier_id: 11, fee: 7 }, { carrier_id: 12, fee: 9.25 }]);
  await page.reload();
  assert.equal(await sim.getByLabel(/مشغل ثان/).inputValue(), "9.25");
});
