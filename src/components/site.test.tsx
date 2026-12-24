// @vitest-environment jsdom
import { act, cleanup, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Answer } from "../lib/find-verses";
import { MAX_QUESTION_LENGTH } from "../lib/limits";
import { SCENES } from "../scenes/scenes";
import { Site } from "./site";
import { useVerseSearch } from "./use-verse-search";

const CHALLENGE = { salt: "a".repeat(32), expires: 1, signature: "b".repeat(64) };
const PROOF = { ...CHALLENGE, counter: 3 };
// The real calculation has its own test and would only make these slow.
const solveMock = vi.hoisted(() => vi.fn());
vi.mock("../lib/proof-work", () => ({ solve: solveMock }));

// jsdom cannot draw. The scenes and their player have their own tests.
const player = vi.hoisted(() => ({ show: vi.fn(), pause: vi.fn(), stop: vi.fn() }));
vi.mock("../scenes/player", () => ({ ScenePlayer: { on: () => player } }));

const VERSE = {
  id: "PHP.4.6",
  reference: "Philippians 4:6",
  text: "In nothing be anxious, but in everything, by prayer and petition...",
  translation: "World English Bible",
  explanation: "It invites you to hand each worry to God in prayer.",
};

function answer(overrides: Partial<Answer> = {}): Answer {
  return { status: "found", language: "en", verses: [VERSE], showHelplines: false, mood: "dawn", ...overrides };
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

/** Answers the searches. */
const fetchMock = vi.fn<typeof fetch>();
/** Answers the requests for a challenge, which come before each search. */
const challengeMock = vi.fn<typeof fetch>();

beforeEach(() => {
  solveMock.mockImplementation(async (challenge: object) => ({ ...challenge, counter: 3 }));
  challengeMock.mockImplementation(async () => replyWith({ success: true, data: CHALLENGE, error: null }));
  vi.stubGlobal("fetch", ((url, init) => (init?.method === "POST" ? fetchMock : challengeMock)(url, init)) as typeof fetch);
  stubDeviceTheme(false);
  Element.prototype.scrollIntoView = vi.fn();
  placeDeviceIn("America/Sao_Paulo");
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  fetchMock.mockReset();
  challengeMock.mockReset();
  Object.values(player).forEach((call) => call.mockClear());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function stubDeviceTheme(dark: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: dark, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
}

/** The tests must not depend on where the computer running them is. */
function placeDeviceIn(timeZone: string) {
  const options = new Intl.DateTimeFormat().resolvedOptions();
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({ ...options, timeZone });
}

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
    expect(sentQuestion(0)).toEqual({ question: "I worry all the time", language: "en", proof: PROOF });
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
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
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
    expect(sentQuestion(0)).toEqual({ question: "I miss my father so much", language: "en" });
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
    vi.useFakeTimers();
    fetchMock.mockImplementation(
      (_url, init) => new Promise((_, reject) => init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason))),
    );
    const { result } = renderHook(() => useVerseSearch());

    act(() => void result.current.search("I feel alone", "en"));
    await act(() => vi.advanceTimersByTimeAsync(89_000));
    expect(result.current.state.phase).toBe("searching");
    await act(() => vi.advanceTimersByTimeAsync(2_000));
    expect(result.current.state).toMatchObject({ phase: "failed", failure: { kind: "slow" } });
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

describe("The check against bots", () => {
  test("is skipped for an example, which has a ready answer", async () => {
    fetchMock.mockResolvedValue(found());
    const user = userEvent.setup();
    render(<Site initialLanguage="en" />);

    await user.click(screen.getByRole("button", { name: "I miss my father so much" }));

    await screen.findByText(VERSE.text);
    expect(challengeMock).not.toHaveBeenCalled();
  });

  test("is done again, once, when the server refuses the first proof", async () => {
    fetchMock.mockImplementation(async () => replyWith({ success: false, data: null, error: "refused" }, 403));

    await ask("I feel alone");

    expect(await screen.findByText(/not working right now/)).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(challengeMock).toHaveBeenCalledTimes(2);
  });

  test("does not blame the connection when the browser cannot do the calculation", async () => {
    solveMock.mockRejectedValue(new TypeError("crypto.subtle is undefined"));

    await ask("I feel alone");

    expect(await screen.findByText(/not working right now/)).toBeTruthy();
  });

  test("lets the search go on when the second proof is accepted", async () => {
    fetchMock.mockResolvedValueOnce(replyWith({ success: false, data: null, error: "refused" }, 403));
    fetchMock.mockResolvedValueOnce(found());

    await ask("I feel alone");

    expect(await screen.findByText(VERSE.text)).toBeTruthy();
  });

  test.each([
    ["the site is unreachable", /Could not reach the site/, () => challengeMock.mockRejectedValue(new TypeError("offline"))],
    ["a proxy answers", /not working right now/, () => challengeMock.mockResolvedValue(new Response("<html>502</html>", { status: 502 }))],
  ])("still shows an error and helplines when %s", async (_name, message, arrange) => {
    arrange();

    await ask("I keep hurting myself");

    expect(await screen.findByText(message)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "You deserve help from a person right now" })).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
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
    expect(within(section).getByRole("link", { name: "188" }).getAttribute("href")).toBe("tel:188");
    expect(within(section).getByRole("link", { name: /outro país/ }).getAttribute("href")).toBe(
      "https://findahelpline.com",
    );
  });

  test("shows the numbers of the country the device is in, whatever the language", async () => {
    placeDeviceIn("Europe/Lisbon");
    fetchMock.mockResolvedValue(found(answer({ language: "pt", showHelplines: true })));

    await ask("não quero mais estar aqui");

    expect(await screen.findByRole("link", { name: "1411" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "188" })).toBeNull();
  });

  test("does not make a link of a number that iPhones refuse to dial", async () => {
    placeDeviceIn("America/Santiago");
    fetchMock.mockResolvedValue(found(answer({ language: "es", showHelplines: true })));

    await ask("ya no quiero vivir");

    expect((await screen.findByText("*4141")).tagName).toBe("SPAN");
    expect(screen.getByRole("link", { name: "1455" })).toBeTruthy();
  });

  test("shows a general message when the country is not known", async () => {
    placeDeviceIn("Europe/Paris");
    fetchMock.mockResolvedValue(found(answer({ showHelplines: true })));

    await ask("I feel hopeless");

    expect(await screen.findByText("In immediate danger, call your local emergency number.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Find a helpline in another country" })).toBeTruthy();
  });

  test("keeps the chosen country from the search to the answer and leaves no trace of it", async () => {
    placeDeviceIn("America/Sao_Paulo");
    let reply: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise((resolve) => (reply = resolve)));
    const user = await ask("I don't want to be alive anymore");
    const before = document.cookie;

    await user.selectOptions(screen.getByRole("combobox", { name: "Numbers for" }), "United Kingdom");
    expect(screen.getByRole("link", { name: "116 123" }).getAttribute("href")).toBe("tel:116123");
    await act(async () => reply(found(answer({ showHelplines: true }))));

    expect(await screen.findByText(VERSE.text)).toBeTruthy();
    expect(screen.getByRole("link", { name: "116 123" })).toBeTruthy();
    expect(document.cookie).toBe(before);
    expect(localStorage).toHaveLength(0);
  });

  test("lets the visitor say their country is not on the list", async () => {
    placeDeviceIn("America/Sao_Paulo");
    fetchMock.mockResolvedValue(found(answer({ showHelplines: true })));
    const user = await ask("I feel hopeless");

    await user.selectOptions(await screen.findByRole("combobox", { name: "Numbers for" }), "Another country");

    expect(screen.queryByRole("link", { name: "188" })).toBeNull();
    expect(screen.getByText("In immediate danger, call your local emergency number.")).toBeTruthy();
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
      first = result.current.search("first question", "en");
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await act(() => result.current.search("second question", "en"));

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

  test("shows Spanish helplines before the server answers", async () => {
    placeDeviceIn("Europe/Madrid");
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    render(<Site initialLanguage="es" />);

    await user.type(questionBox(), "pienso en el suicidio");
    await user.click(screen.getByRole("button", { name: "Buscar versículos" }));

    const title = screen.getByRole("heading", { name: "Mereces la ayuda de una persona ahora" });
    expect(within(title.closest("section")!).getByRole("link", { name: "024" })).toBeTruthy();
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
    stubDeviceTheme(matches);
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

describe("The sky behind the page", () => {
  const siteTone = () => document.querySelector<HTMLElement>(".site")!.dataset.tone;
  const openAt = (hour: number) => {
    vi.spyOn(Date.prototype, "getHours").mockReturnValue(hour);
    render(<Site initialLanguage="pt" />);
  };

  test.each([
    [3, "Boa madrugada.", "lateNight", "dark"],
    [9, "Bom dia.", "morning", "light"],
    [15, "Boa tarde.", "afternoon", "light"],
    [21, "Boa noite.", "evening", "dark"],
  ] as const)("greets the visitor by their own clock at %i h", async (hour, greeting, scene, tone) => {
    openAt(hour);

    expect(screen.getByText(greeting)).toBeTruthy();
    expect(siteTone()).toBe(tone);
    await waitFor(() => expect(player.show).toHaveBeenLastCalledWith(SCENES[scene], false));
  });

  test("shows the scene of the feeling with the verses, and the hour again for a new question", async () => {
    vi.spyOn(Date.prototype, "getHours").mockReturnValue(9);
    fetchMock.mockResolvedValue(found(answer({ mood: "company" })));
    const user = await ask("nobody calls me");
    await screen.findByText(VERSE.text);

    expect(siteTone()).toBe("dark");
    await waitFor(() => expect(player.show).toHaveBeenLastCalledWith(SCENES.company, false));

    await user.click(screen.getByRole("button", { name: "Ask something else" }));
    expect(siteTone()).toBe("light");
    await waitFor(() => expect(player.show).toHaveBeenLastCalledWith(SCENES.morning, false));
  });

  test("follows the theme button", async () => {
    openAt(9);
    await userEvent.setup().click(screen.getByRole("button", { name: "Trocar entre claro e escuro" }));

    await waitFor(() => expect(siteTone()).toBe("dark"));
    await waitFor(() => expect(player.show).toHaveBeenLastCalledWith(SCENES.morning, true));
    document.documentElement.removeAttribute("data-theme");
    document.cookie = "theme=; Max-Age=0; Path=/";
  });

  test("can be stopped by someone the movement bothers", async () => {
    const user = userEvent.setup();
    render(<Site initialLanguage="en" />);

    await user.click(screen.getByRole("button", { name: "Stop the moving background" }));
    await waitFor(() => expect(player.pause).toHaveBeenLastCalledWith(true));

    await user.click(screen.getByRole("button", { name: "Move the background again" }));
    await waitFor(() => expect(player.pause).toHaveBeenLastCalledWith(false));
  });
});
