# Plan budowy skilla `/implementation`

**Stan (2026-12-17):** zbudowane na gałęzi `chore/implementation-skill`, kroki 1, 3 i 4. Tryby `check.mjs` sprawdzone na próbnych wejściach.

Do zrobienia:

- sprawdzenie hooków w żywej sesji i wznowienia z `docs/impl/ulubione.md`,
- próba na pozostałych AC (krok 5).

Dodane ponad plan: `e2e` odmawia przebiegu przy zajętym porcie 3100, `approve-tests` ma regułę `ask`, `debug.log` w `.gitignore`.

## Cel

Powtarzalny sposób wdrażania zmiany ze specyfikacji (`docs/spec/zmiany/<zmiana>.md`) cyklami po kryteriach akceptacji (AC). Wzorzec pochodzi z implementacji zmiany „ulubione” ([śledzenie](../impl/ulubione.md)).

## Ustalenia

| Temat | Decyzja |
|---|---|
| Gdzie są hooki | `.claude/settings.json`, dla każdej sesji w repo (hooki zdefiniowane w skillu znikają po `/clear`) |
| Testy przed commitem | tylko testy w zakresie bieżącego cyklu; pełne na zamknięciu |
| Tryb `auto` | zatrzymuje się tylko przy problemach |
| Kontrola plików | przez git |
| Prettier | tylko w skillu (`check.mjs format`), na niezacommitowanym kodzie; bez hooków i bez commita formatującego całość |

## Wywołanie i tryby

`/implementation <zmiana> [tdd|po] [recznie|auto]`, domyślnie `tdd recznie`. Bez argumentów pokazuje otwarte prace z `docs/impl/` i proponuje wznowienie.

| Kolejność | Cykl |
|---|---|
| `tdd` | zarys testów → czerwone → kod → zielone → commit |
| `po` | kod dla jednego AC → test z treści AC → sprawdzenie, że pada po wyłączeniu funkcji → commit |

| Wybór AC | Działanie |
|---|---|
| `recznie` | człowiek wybiera AC (multi); bramki: wybór, zarys testów, „co dalej” |
| `auto` | AC z pliku zmiany, kolejność: główna ścieżka → uprawnienia → przypadki brzegowe; jedna bramka na start (plan i zgody, np. `db push`) |

`auto` zatrzymuje się, gdy: test nie przechodzi po dwóch próbach, AC jest niejasne, potrzebna jest zgoda spoza planu albo trzeba by osłabić test.

## Procedura

1. **Start:** gałąź (od której odgałęzić), plik `docs/impl/<zmiana>.md`, czy katalog jest czysty.
2. **Makieta:** tylko przy nowym UI. Statyczna strona na osobnej ścieżce, dane w kodzie, bez logiki, jeden napis „Makieta”.
3. **Cykle AC**, warstwami: strona → server action → serwis z fake → baza.
4. **Po cyklu:** pytanie o kolejne AC, kolejną warstwę, refaktor, poprawki albo koniec.
5. **Zamknięcie:** usunięcie makiet i fake'ów, pełne testy, przegląd kodu, aktualizacja specyfikacji przez `/spec`.

## Co gdzie

| Gdzie | Co | Dlaczego |
|---|---|---|
| `SKILL.md` | tryby, pętla, bramki, kiedy się zatrzymać | wymaga oceny |
| Checklisty | `start`, `red`, `green`, `commit`, `zamkniecie` | krótkie punkty do odhaczenia |
| Hooki | lint, typecheck, bramka przed commitem | ma działać zawsze, bez pamięci modelu |
| Uprawnienia | zgody na `prisma`, commit, push; blokada sekretów | są już w `.claude/settings.json` |

## Checklisty: punkty z implementacji „ulubione”

- **RED:** zarys mówi, które testy mają być czerwone, a które tylko pilnują. Fake w pamięci spełnia wiele AC od razu.
- **RED:** przygotowanie testu nie zależy od kolejności. Czyszczenie w fixture `page` nie działa w teście, który o `page` nie prosi.
- **GREEN:** kod edytować przez `Edit`/`Write`. Zapis skryptem z Basha omija hooki i reguły uprawnień na edycję.
- **GREEN:** po zmianie `schema.prisma`: `prisma generate`, `db push` (za zgodą), restart serwera deweloperskiego.
- **GREEN:** po usunięciu trasy stare typy w `.next/` wywracają `typecheck` do czasu builda.
- **Commit:** sprawdzić gałąź, bo inne sesje mogą dzielić katalog.
- **Zawsze:** reguły blokujące działają na tekst polecenia. Zamiast wykluczać chronione katalogi w `git status`, podawać potrzebne ścieżki wprost.

## Hooki

| Kiedy | Zakres | Co robi | Blokuje |
|---|---|---|---|
| po edycji (`PostToolUse`, `Edit\|Write`) | pojedynczy plik `.ts`/`.tsx` z kodu | ESLint | zwraca błędy |
| koniec tury (`Stop`) | pliki kodu zmienione od ostatniego udanego sprawdzenia | ESLint → typecheck | tak |
| przed commitem (`PreToolUse`, `Bash\|PowerShell`) | pliki w commicie | reguły plików, znacznik zielonych testów | tak albo pytanie |
| po edycji `schema.prisma` | ten plik | przypomina o `generate` i `db push` | nie |

- **Pliki kodu:** `app/`, `components/`, `lib/`, `hooks/`, `store/`, `types/`, `e2e/`, `prisma/`, `proxy.ts` i pliki konfiguracji. Poza zakresem: `docs/`, `.claude/`, `*.md`.
- **E2E nie działa w hooku:** buduje aplikację, a w fazie RED testy celowo padają. Uruchamia je skill, który po sukcesie zapisuje znacznik stanu kodu (np. `node_modules/.cache/`). Hook przed commitem tylko go porównuje.
- **Zakres testów:** AC bieżącego cyklu z pliku śledzenia. Regresje w innych miejscach wyjdą dopiero na zamknięciu.
- **Skrypt:** jeden `.claude/hooks/check.mjs` z trybami `file`, `stop`, `commit`, `format`, `e2e`, `approve-tests`, wspólny dla hooków i skilla. Wywoływany przez `node`, narzędzia też przez `node`, bo na Windows `npx.cmd` nie uruchomi się bez powłoki.
- **Pętla w `Stop`:** gdy `stop_hook_active` jest `true`, skrypt kończy z kodem 0.

```json
"hooks": {
  "PostToolUse": [{ "matcher": "Edit|Write", "hooks": [{ "type": "command", "command": "node",
    "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/check.mjs", "file"] }] }],
  "Stop": [{ "hooks": [{ "type": "command", "command": "node",
    "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/check.mjs", "stop"] }] }],
  "PreToolUse": [{ "matcher": "Bash|PowerShell", "hooks": [{ "type": "command", "command": "node",
    "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/check.mjs", "commit"] }] }]
}
```

Składnia z [dokumentacji hooków](https://code.claude.com/docs/en/hooks), przeczytanej częściowo w streszczeniu. Każdy hook sprawdzić na próbnym wejściu JSON.

## Kontrola plików przez git

| Pytanie | Polecenie |
|---|---|
| Co zmienione lub nowe? | `git status --porcelain --untracked-files=all` |
| Co idzie do commita? | `git diff --cached --name-only` |
| Co zmienia gałąź? | `git diff --name-only main...HEAD` |

Reguły w `.claude/hooks/rules.json`:

| Poziom | Przykłady | Reakcja |
|---|---|---|
| Zakazane | `docs/ai-sessions/**`, `.claude/debug.log` | odmowa |
| Chronione | `prisma/schema.prisma`, `components/ui/**`, `package.json`, `.claude/**`, `CLAUDE.md`, `lib/session*.ts`, `proxy.ts` | pytanie do człowieka (`permissionDecision: ask`) |
| Testy zatwierdzone w RED | `e2e/*.spec.ts` zmienione po akceptacji zarysu | pytanie do człowieka |

Zgód nie zapisywać w pliku śledzenia: agent sam go edytuje.

**Ograniczenia**
- Git nie widzi plików z `.gitignore` (`.env*`, `*.db`). Zostają reguły uprawnień, które nie obejmują każdego zapisu z Basha.
- W katalogu dzielonym z innymi sesjami git nie powie, kto zmienił plik. Hook zgłasza, niczego nie cofa.

## Prettier

Konfiguracja w `.prettierrc`: `semi: false`, `singleQuote: true`, `printWidth: 120`, `endOfLine: "auto"`. `components/ui/` w `.prettierignore`.

- Uruchamia go tylko skill: `check.mjs format` w fazie GREEN, przed e2e.
- Zakres: niezacommitowane pliki kodu. Przed wywołaniem sprawdzić, czy nie ma wśród nich cudzych zmian.
- Przepisuje całe pliki, więc pierwszy commit dotykający pliku zawiera też zmiany stylu.

## Zgodność z workflow agentów

Całość: [docs/workflow.md](../workflow.md). `/implementation` prowadzi feature w głównej sesji, agenci pracują w świeżym kontekście.

| Temat | Ustalenie | Stan |
|---|---|---|
| Review na zamknięciu | `/review-feature` zamiast `/code-review` | ✅ |
| Wspólne sprawdzenia | `check.mjs` ma tryby `full` i `hash`, używa ich `scripts/workflow.mjs` | ✅ |
| Kto pisze kod | po bramce „zarys testów” agent `implementer` robi RED i GREEN jednego cyklu. Skill zostaje w głównej sesji, bo subagent nie może zadać pytania | ⬜ |
| Checklisty dla agenta | czyta `red.md` i `green.md` jako pliki: skilla z `disable-model-invocation` nie da się wczytać do agenta | ⬜ |
| Hook na koniec pracy agenta | `check.mjs stop` także w `SubagentStop` z matcherem `implementer` | ⬜ |
| Zarys cyklu | agent `planista`, tylko odczyt | ⬜ |
| Stan cyklu | faza i zakres AC w `.workflow/`, `docs/impl/` zostaje dziennikiem dla ludzi | ⬜ |
| Bramki w `auto` | wybór AC i zarys razem na starcie; decyzje po review zawsze podejmuje człowiek | ⬜ |

## Pliki do utworzenia

```
.claude/skills/implementation/
  SKILL.md                      # disable-model-invocation: true, argument-hint
  references/tryby/{tdd,po}.md
  references/checklisty/{start,red,green,commit,zamkniecie}.md
  references/szablony/{sledzenie,zarys-testow}.md
.claude/hooks/check.mjs
.claude/hooks/rules.json
.claude/settings.json           # sekcja hooks
.prettierrc, .prettierignore
```

Do `.gitignore`: `.claude/debug.log`.

## Kolejność budowy

| Krok | Co | Gotowe, gdy |
|---|---|---|
| 1 | gałąź `chore/implementation-skill` od `main` | |
| 2 | Prettier (konfiguracja) | `typecheck`, `lint`, e2e przechodzą |
| 3 | `check.mjs`, `rules.json`, hooki | każdy tryb zachowuje się poprawnie na próbnym wejściu |
| 4 | `SKILL.md`, checklisty, szablony | skill wznawia pracę z `docs/impl/ulubione.md` |
| 5 | próba na pozostałych AC (KAT-08, KAT-09, KAT-11, KON-14) | cykl przechodzi od wyboru AC do commita |
