/**
 * Makes text comparable while someone is still typing it: ignores case and
 * full-width forms, and treats hiragana as katakana, so かなだ finds カナダ.
 */
export const fold = (text: string) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ぁ-ゖ]/g, (kana) =>
      String.fromCharCode(kana.charCodeAt(0) + 0x60)
    )

/** One letter is too vague to search for, but one kanji can be a title: 嵐 */
export const isSearchable = (query: string) =>
  query.length >= 2 ||
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(
    query
  )
