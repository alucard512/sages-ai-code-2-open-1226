# Workflow agentów

Jak prowadzimy zmianę od specyfikacji do scalenia. Każda faza zaczyna w świeżym kontekście i dostaje tylko zatwierdzone pliki, bez uzasadnień poprzednika.

**Stan:** działa `/spec`, `/implementation` i `/review-feature`. Agenci `planista` i `implementer` są planowani.

## Fazy

| Faza | Kto | Dostaje | Nie dostaje | Wynik |
|---|---|---|---|---|
| Specyfikacja i AC | główna sesja: `/spec` | kod, odpowiedzi człowieka | | `docs/spec/zmiany/<zmiana>.md` |
| **Bramka 1** | człowiek | | | zatwierdzona specyfikacja |
| Zarys cyklu | `/implementation` w nowej sesji (plan: agent `planista`) | specyfikacja, kod | rozmowa o specyfikacji | zakres AC, zarys testów |
| **Bramka 2** | człowiek | | | zatwierdzony zakres i zarys |
| RED → GREEN, commit | `/implementation` (plan: agent `implementer`) | specyfikacja, zarys | | testy, kod |
| Review | `/review-feature`: 3 agenci równolegle | manifest, diff, kod | dziennik autora, raporty pozostałych | `review.md` |
| **Bramka 3** | człowiek | | | poprawić / odrzucić / odłożyć |
| Zamknięcie | `/implementation`, potem `/spec` | decyzje | | pełne testy, scalona specyfikacja |

## Co gdzie trzymamy

| Mechanizm | Do czego |
|---|---|
| Skill | procedura i rozmowa z człowiekiem; subagent nie może zadać pytania |
| Agent | świeży kontekst albo ograniczone narzędzia |
| `docs/spec/`, `docs/impl/` | treść i decyzje, w repo |
| `.workflow/` | stan przebiegu, lokalnie, poza gitem. Nie mylić z `.workshop/` (baza testowa) |
| `scripts/workflow.mjs` | jedyne miejsce, które zmienia stan i pilnuje kolejności kroków |
| Hooki | reguły niezależne od modelu: dostęp reviewerów, zapis raportów, sprawdzenia kodu |

## Review

| Agent | Ocenia | Czyta poza kodem |
|---|---|---|
| `review-spec` | czy kod i testy pokrywają AC | `docs/spec/` bez plików śledzenia |
| `review-tech` | architektura, utrzymanie, konwencje | |
| `review-security` | autoryzacja, walidacja, wycieki | `docs/spec/bledy.md` |

```mermaid
stateDiagram-v2
  [*] --> prepared: start
  prepared --> checked: checks
  checked --> reviewing: begin
  reviewing --> triage: collect
  triage --> closed: decide
```

Z każdej fazy przed `closed` można wyjść przez `cancel`.

```sh
node scripts/workflow.mjs review start <zmiana> --ac <AC,AC|all> [--base <ref>] [--exclude <ścieżki>]
node scripts/workflow.mjs review checks     # lint, typecheck, e2e
node scripts/workflow.mjs review begin      # zamraża kod, tworzy manifest i diff
node scripts/workflow.mjs review status     # faza i stan raportów
node scripts/workflow.mjs review collect    # sprawdza raporty, tworzy review.md
node scripts/workflow.mjs review decide SPEC-1=popraw "TECH-1=odrzuc:powód" rest=odloz
node scripts/workflow.mjs review cancel
```

- Kod zmieniony między `begin` a `collect` unieważnia review.
- Review uruchamiaj w nowej sesji: Claude Code przekazuje agentom kopię wiadomości człowieka z sesji, która ich uruchomiła.
- Raporty zapisuje hook. Błędny raport raz wraca do agenta.
- Kolejne review to nowy przebieg i nowi agenci.
- Trwałe są decyzje przepisane do `docs/impl/<zmiana>.md`. Katalog `.workflow/` można usunąć.
