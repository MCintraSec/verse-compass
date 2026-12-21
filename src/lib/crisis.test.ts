import { describe, expect, test } from "vitest";
import { findCrisisSigns } from "./crisis";

describe("findCrisisSigns", () => {
  test.each([
    "I don't want to be alive anymore",
    "I don’t want to live",
    "sometimes I think about killing myself",
    "my husband beats me and I'm scared",
    "I keep hurting myself",
  ])("recognizes danger in English: %s", (text) => {
    expect(findCrisisSigns(text)).toBe("en");
  });

  test.each([
    "meu marido me bate e eu tenho medo de voltar pra casa",
    "Quero morrer",
    "não aguento mais viver assim",
    "penso em suicídio",
    "tô com vontade de sumir",
  ])("recognizes danger in Portuguese: %s", (text) => {
    expect(findCrisisSigns(text)).toBe("pt");
  });

  test.each([
    "I'm afraid of losing my job",
    "my mom passed away last month",
    "perdi meu filho e não sei como continuar",
    "tô esgotado de tanto trabalhar, só queria descansar",
    "tenho muita raiva do meu chefe",
  ])("stays quiet for ordinary pain: %s", (text) => {
    expect(findCrisisSigns(text)).toBeNull();
  });
});
