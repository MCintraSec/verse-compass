// @vitest-environment jsdom
import { act, cleanup, render, renderHook, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Answer } from "../lib/find-verses";
import { MAX_QUESTION_LENGTH } from "../lib/limits";
import { Site } from "./site";
import { useVerseSearch } from "./use-verse-search";

const VERSE = {
  id: "PHP.4.6",
  reference: "Philippians 4:6",
  text: "In nothing be anxious, but in everything, by prayer and petition...",
  translation: "World English Bible",
  explanation: "It invites you to hand each worry to God in prayer.",
};

function answer(overrides: Partial<Answer> = {}): Answer {
  return { status: "found", language: "en", verses: [VERSE], showHelplines: false, ...overrides };
}

function replyWith(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
}

function found(data: Answer = answer()): Response {
  return replyWith({ success: true, data, error: null });
}

function sentQuestion(call: number): unknown {
  return JSON.parse(fetchMock.mock.calls[call]![1]!.body as string);
}

function isDisabled(element: HTMLElement): boolean {
  return (element as HTMLButtonElement).disabled;
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

const questionBox = () => screen.getByRole("textbox") as HTMLTextAreaElement;

async function ask(question: string) {
  const user = userEvent.setup();
  render(<Site initialLanguage="en" />);
  await user.type(questionBox(), question);
  await user.click(screen.getByRole("button", { name: "Find verses" }));
  return user;
}

describe("Searching", () => {
  test("sends nothing while the box is empty and points the visitor to it", async () => {
    const user = userEvent.setup();
    render(<Site initialLanguage="en" />);

    await user.type(questionBox(), "   ");
    await user.click(screen.getByRole("button", { name: "Find verses" }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(questionBox());
  });

  test("sends the trimmed question and shows the verse with its explanation marked as AI", async () => {
    fetchMock.mockResolvedValue(found());

    await ask("  I worry all the time  ");

    const card = (await screen.findByText(VERSE.text)).closest("li")!;
    expect(within(card).getByText(VERSE.reference)).toBeTruthy();
    expect(within(card).getByText(VERSE.translation)).toBeTruthy();
    expect(within(card).getByText(VERSE.explanation).textContent).toBe(VERSE.explanation);
    expect(within(card).getByText("AI note")).toBeTruthy();
    expect(within(card).getByRole("blockquote").textContent).toBe(VERSE.text);
    expect(screen.getByRole("heading", { name: "A verse for this" })).toBeTruthy();

    expect(fetchMock.mock.calls[0]![0]).toBe("/api/verses");
    expect(sentQuestion(0)).toEqual({ question: "I worry all the time" });
  });

  test("says it is searching while it waits", async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));

    await ask("I feel alone");

    expect(isDisabled(screen.getByRole("button", { name: "Finding verses…" }))).toBe(true);
    expect(screen.getByRole("status").textContent).toMatch(/Reading through the Bible/);
    expect(screen.queryByRole("list", { name: "Examples" })).toBeNull();
  });

  test("shows helplines at once for a crisis question, before the server answers", async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));

    await ask("I don't want to be alive anymore");

    const title = screen.getByRole("heading", { name: "You deserve help from a person right now" });
    const scrolledTo = vi.mocked(Element.prototype.scrollIntoView).mock.instances as unknown[] as Element[];
    expect(scrolledTo.some((element) => element.contains(title))).toBe(true);
  });

  test("moves focus to the answer when it arrives", async () => {
    fetchMock.mockResolvedValue(found());

    await ask("I worry");

    await screen.findByText(VERSE.text);
    expect(document.activeElement).toBe(screen.getByRole("region", { name: "Answer" }));
  });

  test("replaces an earlier error with the next answer", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce(found());

    const user = await ask("I worry");
    await screen.findByText(/Could not reach the site/);
    await user.click(screen.getByRole("button", { name: "Find verses" }));

    expect(await screen.findByText(VERSE.text)).toBeTruthy();
    expect(screen.queryByText(/Could not reach the site/)).toBeNull();
  });

  test("searches on Enter but not on Shift+Enter", async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    render(<Site initialLanguage="en" />);

    await user.type(questionBox(), "first line{Shift>}{Enter}{/Shift}");
    expect(fetchMock).not.toHaveBeenCalled();

    await user.type(questionBox(), "{Enter}");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("shows how many characters are left only near the limit", async () => {
    const user = userEvent.setup();
    render(<Site initialLanguage="en" />);

    await user.type(questionBox(), "short");
    expect(screen.queryByText(/characters left/)).toBeNull();

    await user.clear(questionBox());
    await user.click(questionBox());
    await user.paste("a".repeat(MAX_QUESTION_LENGTH - 10));
    expect(screen.getByText("10 characters left")).toBeTruthy();
  });

  test("searches an example as soon as it is clicked", async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    render(<Site initialLanguage="en" />);

    await user.click(screen.getByRole("button", { name: "I miss my father so much" }));

    expect(questionBox().value).toBe("I miss my father so much");
    expect(sentQuestion(0)).toEqual({ question: "I miss my father so much" });
  });

  test("keeps keyboard focus on the form and offers the examples again after a failure", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    const user = userEvent.setup();
    render(<Site initialLanguage="en" />);

    screen.getByRole("button", { name: "I miss my father so much" }).focus();
    await user.keyboard("{Enter}");

    await screen.findByText(/Could not reach the site/);
    expect(document.activeElement).toBe(questionBox());
    expect(screen.getByRole("list", { name: "Examples" })).toBeTruthy();
  });

  test("keeps the question next to its answer and starts over with an empty box", async () => {
    fetchMock.mockResolvedValue(found());

    const user = await ask("I worry");

    await screen.findByText(VERSE.text);
    expect(screen.getByText("I worry")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Ask something else" }));
    expect(screen.queryByText(VERSE.text)).toBeNull();
    expect(questionBox().value).toBe("");
    expect(document.activeElement).toBe(questionBox());
  });

  test("copies a verse with its reference, without the AI's words", async () => {
    fetchMock.mockResolvedValue(found());
    const user = await ask("I worry");

    await user.click(await screen.findByRole("button", { name: "Copy verse" }));

    expect(await navigator.clipboard.readText()).toBe(`${VERSE.text} (${VERSE.reference}, ${VERSE.translation})`);
    expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
  });

  test("says so when the browser does not let it copy", async () => {
    fetchMock.mockResolvedValue(found());
    const user = await ask("I worry");
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new DOMException("denied", "NotAllowedError"));

    await user.click(await screen.findByRole("button", { name: "Copy verse" }));

    expect(await screen.findByRole("button", { name: "Could not copy" })).toBeTruthy();
  });
});

describe("Searching when something goes wrong", () => {
  test("says the site is unreachable when the request fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await ask("I feel alone");

    expect(await screen.findByText(/Could not reach the site/)).toBeTruthy();
  });

  test("handles a reply that is not JSON, such as a proxy error page", async () => {
    fetchMock.mockResolvedValue(new Response("<html>502 Bad Gateway</html>", { status: 502 }));

    await ask("I feel alone");

    expect(await screen.findByText(/search is not working right now/)).toBeTruthy();
  });

  test("says the search took too long when the request times out", async () => {
    fetchMock.mockRejectedValue(new DOMException("The operation timed out.", "TimeoutError"));

    await ask("I feel alone");

    expect(await screen.findByText(/took too long/)).toBeTruthy();
  });

  test("gives up on its own after a while instead of waiting forever", async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));

    await ask("I feel alone");

    const signal = fetchMock.mock.calls[0]![1]!.signal!;
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(signal.aborted).toBe(false);
  });

  test.each([
    ["45", "Too many searches for now. Wait a minute and try again."],
    ["7200", "Today's searches are used up. Try again in 2 hours."],
    ["", "Too many searches for now. Wait a minute and try again."],
  ])("says how long to wait after too many searches: %s", async (wait, message) => {
    const body = { success: false, data: null, error: "limited" };
    fetchMock.mockResolvedValue(replyWith(body, 429, { "Retry-After": wait }));

    await ask("I feel alone");

    expect(await screen.findByText(message)).toBeTruthy();
    expect(screen.queryByText(/help from a person/)).toBeNull();
  });

  const EN_HELP = "You deserve help from a person right now";
  const PT_HELP = "Você merece a ajuda de uma pessoa agora";
  const serverError = () => replyWith({ success: false, data: null, error: "Unavailable" }, 503);
  const proxyPage = () => new Response("<html>502</html>", { status: 502 });

  test.each([
    ["server error", "I don't want to be alive anymore", EN_HELP, () => fetchMock.mockResolvedValue(serverError())],
    ["server error", "não aguento mais viver assim", PT_HELP, () => fetchMock.mockResolvedValue(serverError())],
    ["no connection", "I keep hurting myself", EN_HELP, () => fetchMock.mockRejectedValue(new TypeError("offline"))],
    ["proxy page", "penso em suicídio", PT_HELP, () => fetchMock.mockResolvedValue(proxyPage())],
  ])("still shows helplines after a %s for: %s", async (_failure, question, title, arrange) => {
    arrange();

    await ask(question);

    await screen.findByText(/Could not reach|not working/);
    expect(screen.getByRole("heading", { name: title })).toBeTruthy();
  });
});

describe("Answer view", () => {
  test("is honest when no verse fits", async () => {
    fetchMock.mockResolvedValue(found(answer({ status: "none", verses: [] })));

    await ask("asdf qwerty");

    expect(await screen.findByText(/would rather say so than stretch one/)).toBeTruthy();
    expect(screen.queryByText("AI note")).toBeNull();
  });

  test("explains when the AI declined", async () => {
    fetchMock.mockResolvedValue(found(answer({ status: "declined", verses: [] })));

    await ask("something");

    expect(await screen.findByText(/declined to answer this one/)).toBeTruthy();
  });

  test("shows helplines in the answer's language when the server asks for them", async () => {
    fetchMock.mockResolvedValue(found(answer({ language: "pt", showHelplines: true })));

    await ask("não quero mais estar aqui");

    const title = await screen.findByRole("heading", { name: "Você merece a ajuda de uma pessoa agora" });
    const section = title.closest("section")!;
    expect(within(section).getByText(/188 \(CVV\)/)).toBeTruthy();
    expect(within(section).getByRole("link").getAttribute("href")).toBe("https://findahelpline.com");
  });

  test("shows helplines and the verses together", async () => {
    fetchMock.mockResolvedValue(found(answer({ showHelplines: true })));

    await ask("I feel hopeless");

    expect(await screen.findByRole("heading", { name: "You deserve help from a person right now" })).toBeTruthy();
    expect(screen.getByText(VERSE.text)).toBeTruthy();
  });

  test("uses the plural heading and keeps the server's order for several verses", async () => {
    const second = { ...VERSE, id: "1PE.5.7", reference: "1 Peter 5:7", text: "casting all your worries on him" };
    fetchMock.mockResolvedValue(found(answer({ verses: [VERSE, second] })));

    await ask("I worry");

    expect(await screen.findByRole("heading", { name: "Verses for this" })).toBeTruthy();
    const quotes = screen.getAllByRole("blockquote").map((quote) => quote.textContent);
    expect(quotes).toEqual([VERSE.text, second.text]);
  });
});

describe("useVerseSearch", () => {
  test("keeps only the newest answer when an older one arrives late", async () => {
    let answerFirst: (response: Response) => void = () => {};
    fetchMock
      .mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
      .mockResolvedValueOnce(found());
    const { result } = renderHook(() => useVerseSearch());

    let first: Promise<void> = Promise.resolve();
    act(() => {
      first = result.current.search("first question");
    });
    await act(() => result.current.search("second question"));

    expect(fetchMock.mock.calls[0]![1]!.signal!.aborted).toBe(true);
    expect(result.current.state).toEqual({ phase: "answered", question: "second question", answer: answer() });

    await act(async () => {
      answerFirst(replyWith({ success: false, data: null, error: "stale" }));
      await first;
    });
    expect(result.current.state).toEqual({ phase: "answered", question: "second question", answer: answer() });
  });
});

describe("Language and theme", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-theme");
    document.cookie = "language=; Max-Age=0; Path=/";
    document.cookie = "theme=; Max-Age=0; Path=/";
  });

  test("opens in Portuguese when asked to, with examples in Portuguese", () => {
    render(<Site initialLanguage="pt" />);

    expect(screen.getByRole("heading", { name: "Pelo que você está passando?" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sinto muita falta do meu pai" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Português" }).getAttribute("aria-pressed")).toBe("true");
  });

  test("changes the whole page at once and remembers the choice", async () => {
    const user = userEvent.setup();
    render(<Site initialLanguage="en" />);
    await user.type(questionBox(), "half a thought");

    await user.click(screen.getByRole("button", { name: "Português" }));

    expect(screen.getByRole("button", { name: "Encontrar versículos" })).toBeTruthy();
    expect(questionBox().value).toBe("half a thought");
    expect(document.documentElement.lang).toBe("pt");
    expect(document.cookie).toContain("language=pt");
  });

  test("translates an error that is already on the screen", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    const user = await ask("I feel alone");
    await screen.findByText(/Could not reach the site/);

    await user.click(screen.getByRole("button", { name: "Português" }));

    expect(screen.getByText(/Não foi possível falar com o site/)).toBeTruthy();
  });

  test("keeps the answer when the language changes, since it follows the question", async () => {
    fetchMock.mockResolvedValue(found());
    const user = await ask("I worry");
    await screen.findByText(VERSE.text);

    await user.click(screen.getByRole("button", { name: "Português" }));

    expect(screen.getByText(VERSE.text).closest("[lang]")!.getAttribute("lang")).toBe("en");
    expect(screen.getByText("Nota da IA")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test.each([
    [true, "light", "dark"],
    [false, "dark", "light"],
  ])("switches away from the system theme and back (dark system: %s)", async (matches, first, second) => {
    vi.stubGlobal("matchMedia", () => ({ matches }));
    const user = userEvent.setup();
    render(<Site initialLanguage="en" />);
    const toggle = screen.getByRole("button", { name: "Switch between light and dark" });

    await user.click(toggle);
    expect(document.documentElement.dataset.theme).toBe(first);
    expect(document.cookie).toContain(`theme=${first}`);

    await user.click(toggle);
    expect(document.documentElement.dataset.theme).toBe(second);
  });
});
