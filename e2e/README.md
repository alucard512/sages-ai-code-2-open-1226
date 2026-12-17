# Testy e2e (Playwright)

Testy kryteriów akceptacji z [docs/spec/obszary/](../docs/spec/obszary/). Konfiguracja: [playwright.config.ts](../playwright.config.ts).

## Uruchomienie

```sh
npx playwright install chromium        # raz na nowym komputerze
npm run test:e2e                       # wszystkie testy
npx playwright test -g "AC-KOS10-3"    # jedno kryterium
npx playwright test --list             # co jest pokryte
```

## Serwer i dane

Testy działają na porcie 3100 (inny wskażesz zmienną `PORT`). Serwer deweloperski na porcie 3000 im nie przeszkadza. Od tego, czy coś już odpowiada na porcie testów, zależy baza:

| Port 3100 | Serwer | Baza |
|---|---|---|
| zajęty | działający | **ta, której używa serwer**, zwykle `workshop.db` |
| wolny | [start-server.mjs](start-server.mjs): zasiew, build, start | `.workshop/integration.db`, czyszczona przy każdym przebiegu |

Na działającym serwerze testy klienta **usuwają koszyk konta `test@shopeasy.pl`** i zostawiają w nim produkty. Żeby tego uniknąć, zatrzymaj serwer przed testami.

## Pliki

| Plik | Zawartość |
|---|---|
| `*.spec.ts` | testy, jeden plik na regułę |
| [fixtures.ts](fixtures.ts) | `test` z page objectami i opcją `role`: klient zaczyna zalogowany, z pustym koszykiem; `cleanFavorites` czyści ulubione produktów testowych |
| [pages/](pages/) | page objecty: logowanie, koszyk, produkt, lista produktów, strona główna, ulubione; harness serca |
| [helpers.ts](helpers.ts) | dane z seeda i dodawanie do koszyka |
| [db.ts](db.ts) | przygotowanie i sprawdzenie danych wprost w bazie testowej |
| [start-server.mjs](start-server.mjs) | przygotowanie bazy testowej i serwera |

## Pisanie testów

- Nazwa testu zaczyna się od ID kryterium (`AC-…`).
- `test` i `expect` importuj z `./fixtures`, klienta włączaj przez `test.use({ role: 'client' })`.
- Nie czekaj na `networkidle`. Przyciski są wyłączone, dopóki aplikacja nie jest gotowa; stronę otwieraj przez `open()` jej page objectu.
- Produkt dodawaj przez `add()` page objectu: dla klienta czeka na zapis po stronie serwera.
- Testy klienta dzielą jedno konto, dlatego `workers: 1` i opróżnienie koszyka przed testem (fixture).
- Znany błąd: wywołaj `test.fail()` po przygotowaniu, z numerem `BUG-nn`. Popsute przygotowanie nadal wywali test. W raporcie ma znak `x`, ale liczy się jako `passed`. Po naprawie Playwright zgłosi „Expected to fail, but passed”: usuń wtedy `test.fail()`.
- Selektory po rolach i etykietach.
- Nazwy testów i komentarze po angielsku.
