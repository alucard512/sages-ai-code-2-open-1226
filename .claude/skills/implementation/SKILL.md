---
name: implementation
description: Wdrażanie zmiany ze specyfikacji (docs/spec/zmiany/) cyklami po kryteriach akceptacji - TDD albo testy po, wybór AC ręczny lub auto, plik postępu i wznowienie.
disable-model-invocation: true
argument-hint: "<zmiana> [tdd|po] [recznie|auto]"
---

# /implementation

Wdrażasz zmianę opisaną w `docs/spec/zmiany/<zmiana>.md` małymi cyklami po AC. Każdy cykl kończy się działającym kodem, zielonymi testami i commitem. Postęp zapisujesz w `docs/impl/<zmiana>.md`, żeby dało się wrócić po przerwie.

Czat i dokumenty po polsku, kod i komentarze po angielsku, teksty UI po polsku.

## 1. Wybory

Wywołanie: `/implementation <zmiana> [tdd|po] [recznie|auto]`. Domyślnie `tdd recznie`, nie dopytuj o to.

| Wybór | Wartości | Czytaj po wyborze |
|---|---|---|
| Kolejność | `tdd` testy przed kodem · `po` test po każdym AC | `references/tryby/<tdd\|po>.md` |
| AC | `recznie` człowiek wybiera i zatwierdza · `auto` idziesz po AC z pliku zmiany | sekcja 4 |

Bez argumentów: pokaż otwarte prace z `docs/impl/` (postęp i następny krok) i zapytaj, co wznowić.

## 2. Start i wznowienie

Przejdź `references/checklisty/start.md`.

- **Plik `docs/impl/<zmiana>.md` istnieje:** wznów od „Następnego kroku”. Nie powtarzaj zrobionych cykli. Gdy plik nie ma zapisanego trybu, przyjmij ten z wywołania i dopisz go.
- **Nie istnieje:** utwórz z `references/szablony/sledzenie.md`.
- **Brak pliku zmiany** w `docs/spec/zmiany/`: zatrzymaj się i zaproponuj `/spec`.

## 3. Makieta

Tylko gdy zmiana dodaje nowe UI i nie ma jeszcze zaakceptowanej makiety.

- Statyczne strony pod `app/(shop)/mockup/`, dane wpisane w kod, bez logiki i interakcji, stany jako osobne strony, jeden napis „Makieta”.
- Pokaż adresy, poczekaj na akceptację, zrób commit.
- Makietę usuwasz przy zamknięciu.

## 4. Cykle

Cykl obejmuje kilka powiązanych AC i jedną warstwę. Warstwy po kolei: strona → server action → serwis z fake za interfejsem → baza. Fake ma zachowywać się jak najbliżej AC, bo na nim powstają testy.

Przebieg cyklu opisuje plik trybu. Commit: `references/checklisty/commit.md`.

### `recznie`

Bramki przez `AskUserQuestion` (rekomendowana opcja pierwsza):

1. Które AC (multi).
2. Zarys testów: akceptuj / popraw.
3. Po commicie, co dalej: kolejne AC / kolejna warstwa / refaktor / poprawki / nowa funkcja / koniec.

Dłuższą propozycję pokaż najpierw w czacie, a pytanie napisz tak, żeby było zrozumiałe bez niej.

### `auto`

Jedna bramka na start: lista cykli i potrzebne zgody (np. `db push`, commity). Kolejność AC: główna ścieżka → uprawnienia → przypadki brzegowe. Potem pracuj bez pytań.

Zatrzymaj się i zapytaj, gdy:

- test nie przechodzi po dwóch próbach,
- AC jest niejasne albo sprzeczne z kodem,
- potrzebna jest zgoda spoza planu,
- trzeba by osłabić test,
- hook odmówił albo pyta, a powód nie jest oczekiwany.

## 5. Po każdym cyklu

Zaktualizuj w śledzeniu: statusy AC, „Następny krok”, stan warstw, znane braki, log. Zapisuj od razu, sesja może się urwać.

## 6. Zamknięcie

Przejdź `references/checklisty/zamkniecie.md`.

## Sprawdzenia automatyczne

Hooki z `.claude/settings.json` wywołują `.claude/hooks/check.mjs`:

| Kiedy | Co |
|---|---|
| po edycji pliku kodu | ESLint tego pliku; przypomnienie po zmianie schematu |
| koniec tury | ESLint i typecheck zmienionego kodu |
| `git commit` | zakazane i chronione pliki, zmienione zatwierdzone testy, brak zielonych testów |

Ty wywołujesz:

```sh
node .claude/hooks/check.mjs format                           # Prettier na niezacommitowanym kodzie
node .claude/hooks/check.mjs e2e -g "AC-KON09-1|AC-KON09-2"   # testy cyklu; zapisuje znacznik
node .claude/hooks/check.mjs e2e                              # pełny przebieg
node .claude/hooks/check.mjs approve-tests e2e/<plik>.spec.ts # po akceptacji testów
```

Prettiera uruchamia tylko ten skill, nie hooki. Przepisuje całe pliki, więc przy pierwszym dotknięciu pliku w commicie cyklu pojawią się też zmiany stylu.

Odmowy lub pytania hooka nie omijaj inną drogą. Powiedz, co zgłosił, i popraw przyczynę albo zapytaj.
