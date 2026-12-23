import { test } from "node:test";
import assert from "node:assert/strict";
import { matchesKeyword } from "./keyword.ts";

test("palavra-chave", () => {
  assert.ok(matchesKeyword("Quero o EBOOK!", "ebook"));
  assert.ok(matchesKeyword("eu quero", "QUERO"));
  assert.ok(matchesKeyword("me manda o guia, por favor", "guia"));
  assert.ok(matchesKeyword("Ação", "acao"));
  assert.ok(matchesKeyword("quero o link agora", "link agora"));
  assert.ok(!matchesKeyword("ebooks2", "ebook"));
  assert.ok(!matchesKeyword("aguiar", "guia"));
  assert.ok(!matchesKeyword("qualquer coisa", " "));
});
