import { test, expect } from "@playwright/test";

// Study words must be open by default and sit above the transcript, for NCE
// lessons and hosted VOA articles alike, so they are not buried below the
// subtitles.
for (const [id, summary, word] of [
  ["NCE2-L050", /Words in this lesson \(6\)/, "conductor"],
  ["NCE4-L048", /Words in this lesson \(6\)/, "portfolio"],
  ["VOA-7983372", /Words in this story \(15\)/, "gardener"],
] as const) {
  test(`study words are open and above the transcript: ${id}`, async ({
    page,
  }) => {
    await page.goto(`#lesson/${id}`);
    const details = page.locator("details.vocabulary");
    await expect(details.locator("summary")).toHaveText(summary);
    await expect(details).toHaveJSProperty("open", true);
    await expect(details.getByText(word).first()).toBeVisible();
    await expect(
      details.getByRole("button", {
        name: `Play US pronunciation for ${word}`,
      }),
    ).toBeVisible();
    const transcript = page.locator(".transcript");
    await expect(transcript).toBeVisible();
    const words = await details.boundingBox();
    const lines = await transcript.boundingBox();
    expect(words!.y).toBeLessThan(lines!.y);
  });
}

// Starting a dictation practice hides subtitles and saves that choice; the
// study words must stay visible regardless.
test("study words stay visible when subtitles are hidden", async ({ page }) => {
  await page.goto("#lesson/NCE2-L016");
  await page.getByRole("button", { name: "Hide subtitles" }).click();
  await expect(page.getByTestId("subtitles-hidden")).toBeVisible();
  const details = page.locator("details.vocabulary");
  await expect(details.locator("summary")).toHaveText(
    /Words in this lesson \(6\)/,
  );
  await expect(details.getByText("traffic").first()).toBeVisible();
  await page.reload();
  await expect(details.locator("summary")).toBeVisible();
});

test("each study word shows an example sentence", async ({ page }) => {
  await page.goto("#lesson/NCE2-L050");
  const details = page.locator("details.vocabulary");
  await expect(
    details.getByText("The conductor punched our tickets."),
  ).toBeVisible();
  await expect(details.locator(".vocab-example")).toHaveCount(6);
  await page.goto("#lesson/VOA-7983372");
  await expect(details.locator(".vocab-example")).toHaveCount(15);
});

test("pronunciation speaks the selected headword with a US voice", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        constructor(public text: string) {}
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [
          { lang: "en-GB", name: "UK", localService: true },
          { lang: "en-US", name: "Remote US", localService: false },
          { lang: "en-US", name: "Local US", localService: true },
        ],
        speak: (utterance: SpeechSynthesisUtterance) => {
          document.documentElement.dataset.spoken = `${utterance.text}|${utterance.lang}|${utterance.voice?.name}`;
        },
        cancel: () => {
          document.documentElement.removeAttribute("data-spoken");
        },
      },
    });
  });

  await page.goto("#lesson/NCE2-L029");
  const details = page.locator("details.vocabulary");
  await expect(details.getByRole("button")).toHaveCount(6);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  const lessonAudio = page.locator("audio");
  await expect(lessonAudio).toHaveJSProperty("paused", false);

  const root = page.locator("html");
  await details
    .getByRole("button", { name: "Play US pronunciation for ploughed field" })
    .click();
  await expect(root).toHaveAttribute(
    "data-spoken",
    "ploughed field|en-US|Local US",
  );
  await expect(lessonAudio).toHaveJSProperty("paused", true);

  await details
    .getByRole("button", { name: "Play US pronunciation for island" })
    .click();
  await expect(root).toHaveAttribute("data-spoken", "island|en-US|Local US");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(root).not.toHaveAttribute("data-spoken");
});
