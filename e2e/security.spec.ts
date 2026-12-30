import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test.use({ locale: "en-US" });

test("shared hosting disables autosave but lets the user recover and remove legacy data", async ({
  page,
  context,
  baseURL,
}) => {
  test.skip(process.env.PAGES_PREVIEW !== "1", "Uses the static Pages build");
  const origin = "https://wordbricklab-isolation-test.github.io";
  const local = new URL(baseURL!);
  // Simulate Pages with local responses only; never contact the public host.
  await context.route(`${origin}/**`, async (route) => {
    const url = new URL(route.request().url());
    await route.fulfill({
      response: await route.fetch({
        url: new URL(url.pathname + url.search, local.origin).href,
        maxRedirects: 0,
      }),
    });
  });
  const raw = await readFile("samples/to-be.wordbrick.json", "utf8");
  await page.addInitScript(
    ({ origin, raw }) => {
      if (location.origin === origin) {
        localStorage.setItem("wordbricklab.project.v1", raw);
        localStorage.setItem("wordbricklab.local-saving", "enabled");
      }
    },
    { origin, raw },
  );
  await page.goto(origin + local.pathname);
  await expect(page.getByLabel("Sentences", { exact: true })).toHaveValue(
    "I am ready.\nYou are at home.",
  );
  await expect(page.getByRole("alert")).toContainText(
    "A previously saved project remains",
  );
  await page.getByRole("button", { name: "Manage saved project" }).click();
  await expect(
    page.getByRole("button", { name: "Enable saving in this browser" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Restore a saved project" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Privacy", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Manage saved project" }).click();
  await page.getByRole("button", { name: "Delete the saved project" }).click();
  await expect(page.getByRole("dialog").getByRole("status")).toContainText(
    "was deleted",
  );
  expect(
    await page.evaluate(() => localStorage.getItem("wordbricklab.project.v1")),
  ).toBeNull();
  expect(
    await page.evaluate(() =>
      localStorage.getItem("wordbricklab.local-saving"),
    ),
  ).toBeNull();
});

test("large projects show a bounded responsive 3D preview", async ({
  page,
}) => {
  await page.goto("./");
  await page
    .getByLabel("Sentences", { exact: true })
    .fill(Array.from({ length: 40 }, (_, i) => `word${i}`).join(" "));
  const preview = page.locator(".canvas-wrap");
  await expect(preview).toHaveAttribute("data-preview-count", "25");
  await expect(preview).toContainText("Previewing 25 of 40 bricks");
  await page
    .getByRole("navigation")
    .getByRole("button", { name: /Bricks/ })
    .click();
  await expect(page.locator(".brick-detail canvas")).toBeVisible();
});

test("unsafe export size is rejected and an ordinary export can still run", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByLabel("Sentences", { exact: true }).fill("extraordinary");
  await page
    .getByRole("navigation")
    .getByRole("button", { name: /Bricks/ })
    .click();
  const quantity = page.getByLabel("Quantity: extraordinary", { exact: true });
  await quantity.fill("500");
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Print & export" })
    .click();
  const download = page.getByRole("button", {
    name: "Download complete set (ZIP)",
  });
  await download.click();
  await expect(page.locator(".notice")).toContainText("safe size limit");
  await expect(download).toBeEnabled();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: /Bricks/ })
    .click();
  await quantity.fill("1");
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Print & export" })
    .click();
  const finished = page.waitForEvent("download");
  await download.click();
  expect((await finished).suggestedFilename()).toBe("wordbricklab-export.zip");
});

test("application is not interactive inside an iframe", async ({
  page,
  baseURL,
}) => {
  await page.setContent('<iframe id="test-frame"></iframe>');
  await page
    .locator("#test-frame")
    .evaluate((frame: HTMLIFrameElement, url) => {
      frame.src = url!;
    }, baseURL);
  await expect(
    page.frameLocator("#test-frame").getByRole("alert"),
  ).toContainText("Open WordBrickLab in its own tab");
});

test("production CSP blocks injected scripts while workers still work", async ({
  page,
}) => {
  test.skip(process.env.PAGES_PREVIEW !== "1", "Production build only");
  await page.goto("./");
  await expect(
    page.locator('meta[http-equiv="Content-Security-Policy"]'),
  ).toHaveAttribute("content", /worker-src 'self'/);
  const executed = await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = 'document.documentElement.dataset.injected = "yes"';
    document.head.append(script);
    return document.documentElement.dataset.injected;
  });
  expect(executed).toBeUndefined();
  await expect(page.locator(".canvas-wrap")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Print & export" })
    .click();
  const finished = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download complete set (ZIP)" })
    .click();
  expect((await finished).suggestedFilename()).toBe("wordbricklab-export.zip");
});
