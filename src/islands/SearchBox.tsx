import { useEffect, useId, useRef, useState } from "preact/hooks"
import { type Card, cardHref, cardKey, imageUrl } from "@/lib/cards"
import { type Locale, localePath, messages } from "@/lib/i18n"
import { isSearchable } from "@/lib/text"

interface Props {
  locale: Locale
  initialQuery?: string
  large?: boolean
}

/**
 * A plain form that posts to /search, with suggestions layered on top once
 * the script has loaded.
 */
export default function SearchBox({ locale, initialQuery = "", large }: Props) {
  const { search: t, type: types } = messages[locale]
  const listId = useId()
  const root = useRef<HTMLFormElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState(initialQuery)
  const [typed, setTyped] = useState(false)
  const [cards, setCards] = useState<Card[]>([])
  const [open, setOpen] = useState(false)
  // Kept by title, not position, so the highlight survives new results.
  const [activeKey, setActiveKey] = useState("")
  const active = cards.findIndex((card) => cardKey(card) === activeKey)
  const setActive = (index: number) =>
    setActiveKey(cards[index] ? cardKey(cards[index]) : "")

  // On a slow connection, people start typing before this script has loaded.
  useEffect(() => {
    const early = input.current?.value ?? ""
    if (early === initialQuery) return
    setQuery(early)
    setTyped(true)
    setOpen(document.activeElement === input.current)
  }, [])

  useEffect(() => {
    if (!typed) return
    const q = query.trim()
    if (!isSearchable(q)) {
      setCards([])
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          localePath(locale, `/api/search?${new URLSearchParams({ q })}`),
          { signal: controller.signal }
        )
        setCards(response.ok ? await response.json() : [])
      } catch {
        // Aborted by newer typing, or offline. Pressing Enter still works.
      }
    }, 180)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, typed, locale])

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [])

  const expanded = open && cards.length > 0

  const onKeyDown = (event: KeyboardEvent) => {
    // Mid-word in a Japanese keyboard, Enter and the arrows pick characters.
    // Safari only says so through the old key code.
    if (event.isComposing || event.keyCode === 229) return
    if (event.key === "Escape") {
      setOpen(false)
      setActive(-1)
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (cards.length === 0) return
      event.preventDefault()
      setOpen(true)
      // -1 is the text field itself, so arrows wrap through it.
      const step = event.key === "ArrowDown" ? 1 : -1
      const slots = cards.length + 1
      setActive(((active + 1 + step + slots) % slots) - 1)
    } else if (event.key === "Enter" && expanded && cards[active]) {
      event.preventDefault()
      location.assign(cardHref(cards[active], locale))
    }
  }

  return (
    <form
      action={localePath(locale, "/search")}
      role="search"
      ref={root}
      class="relative"
      onFocusOut={(event) => {
        if (!root.current?.contains(event.relatedTarget as Node | null))
          setOpen(false)
      }}
    >
      <div
        class={`flex items-stretch rounded-sm bg-marquee marquee-rails text-ink shadow-marquee focus-within:outline-3 focus-within:outline-offset-4 focus-within:outline-bulb ${
          large ? "h-18 sm:h-22" : "h-11"
        }`}
      >
        <input
          ref={input}
          type="text"
          name="q"
          required
          value={query}
          onInput={(event) => {
            setQuery(event.currentTarget.value)
            setTyped(true)
            setActiveKey("")
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={t.placeholder}
          aria-label={t.label}
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            expanded && active >= 0 ? `${listId}-${active}` : undefined
          }
          autocomplete="off"
          enterkeyhint="search"
          class={`min-w-0 flex-1 bg-transparent font-bold outline-none placeholder:text-ink/55 ${
            large ? "px-5 text-2xl sm:px-7 sm:text-4xl" : "px-3.5 text-base"
          }`}
        />
        <button
          type="submit"
          aria-label={t.submit}
          class={`flex shrink-0 cursor-pointer items-center justify-center focus-visible:outline-ink ${
            large ? "w-18 sm:w-22" : "w-11"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            class={large ? "size-8" : "size-5"}
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="6.5" />
            <path d="m15 15 6 6" />
          </svg>
        </button>
      </div>

      <ul
        id={listId}
        role="listbox"
        aria-label={t.suggestions}
        hidden={!expanded}
        class="absolute inset-x-0 top-full z-20 mt-3 overflow-hidden rounded-sm bg-night py-1.5 shadow-2xl"
      >
        {cards.map((card, index) => (
          <li
            key={cardKey(card)}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === active}
            onPointerMove={() => setActive(index)}
          >
            <a
              href={cardHref(card, locale)}
              tabIndex={-1}
              class={`flex items-center gap-3.5 px-3.5 py-2 ${
                index === active ? "bg-slate" : ""
              }`}
            >
              {card.poster ? (
                <img
                  src={imageUrl(card.poster, "w92")}
                  alt=""
                  width="36"
                  height="54"
                  class="h-13.5 w-9 shrink-0 object-cover"
                />
              ) : (
                <span class="h-13.5 w-9 shrink-0 bg-slate" />
              )}
              <span class="min-w-0">
                <span class="block truncate font-semibold">{card.title}</span>
                <span class="flex gap-3 text-sm text-haze">
                  {card.year && <span>{card.year}</span>}
                  <span>{types[card.type]}</span>
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p class="sr-only" role="status">
        {expanded && t.count(cards.length)}
      </p>
    </form>
  )
}
