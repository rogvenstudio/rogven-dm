const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// A palavra-chave tem que aparecer como palavra inteira ("ebook" casa com "quero o EBOOK!", não com "ebooks2").
export function matchesKeyword(comment: string, keyword: string) {
  const k = norm(keyword.trim()).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return k.length > 0 && new RegExp(`(^|[^\\p{L}\\p{N}])${k}($|[^\\p{L}\\p{N}])`, "u").test(norm(comment));
}

