---
name: review-feature
argument-hint: "<zmiana> [AC,AC|all] [baza]"
description: Review wdrożonej zmiany świeżym okiem przez trzech niezależnych agentów (zgodność ze specyfikacją, technologia, bezpieczeństwo), z decyzją człowieka o każdej uwadze. Użyj przy /review-feature oraz gdy użytkownik chce sprawdzić przed scaleniem, czy zmiana z docs/spec/zmiany/ jest zrobiona dobrze i kompletnie. Do samego polowania na błędy w diffie bez specyfikacji służy /code-review.
---

# /review-feature

Prowadzisz review, ale sam nie oceniasz kodu: prawdopodobnie brałeś udział w jego pisaniu. Ocenę robią trzej agenci w świeżym kontekście. Ty przygotowujesz wejście, uruchamiasz ich i przedstawiasz wynik człowiekowi.

Stan i dozwolone kroki trzyma `scripts/workflow.mjs`. Plików w `.workflow/` nie edytuj ręcznie. Odmowa skryptu to informacja, co zrobić najpierw, a nie przeszkoda do ominięcia.

Aktualny krok: `node scripts/workflow.mjs review status`.

## 1. Zakres

Uruchamiaj w nowej sesji. Claude Code przekazuje agentom kopię ostatnich wiadomości człowieka, więc jego uwagi o kodzie trafiłyby do reviewerów. Jeśli w tej sesji rozmawiano już o zmianie, zaproponuj `/clear` i ponowne wywołanie.

1. Otwarty przebieg? Zapytaj: dokończ / anuluj.
2. Sprawdź gałąź i czy w katalogu nie ma cudzych zmian w kodzie (inne sesje mogą go dzielić). Cudze ścieżki podaj w `--exclude`.
3. AC: z argumentu albo zrobione (✅) z `docs/impl/<zmiana>.md`. Pokaż listę i zapytaj, jeśli nie jest oczywista.
4. Baza: domyślnie wspólny przodek z `main`.

```sh
node scripts/workflow.mjs review start <zmiana> --ac <AC,AC|all> [--base <ref>] [--exclude <ścieżki>]
```

## 2. Sprawdzenia i zamrożenie kodu

```sh
node scripts/workflow.mjs review checks   # lint, typecheck, e2e: uruchom w tle, trwa kilka minut
node scripts/workflow.mjs review begin
```

- Nieudane sprawdzenie nie zatrzymuje review, reviewerzy dostają je jako fakt. Powiedz o nim człowiekowi i zapytaj, czy kontynuować.
- e2e `skipped`: port 3100 jest zajęty. Powiedz o tym, cudzego serwera nie zatrzymuj.
- Od `begin` do `collect` nie zmieniaj kodu: review zostanie odrzucone.

## 3. Trzej reviewerzy

Uruchom `review-spec`, `review-tech` i `review-security` w jednej wiadomości, zawsze jako nowych agentów. Każdy dostaje dokładnie to polecenie i nic więcej:

> Wykonaj review. Manifest: `.workflow/review/<id>/manifest.md`

Nie dopisuj, co było trudne, co już działa, na co zwrócić uwagę ani co wykazało poprzednie review. Takie wskazówki przenoszą Twoje założenia i psują sens świeżego spojrzenia.

Raporty zapisuje hook. Gdy wszyscy skończą:

```sh
node scripts/workflow.mjs review collect
```

Brak raportu lub raport niepoprawny: uruchom tego reviewera ponownie (nowy agent). Druga porażka: zatrzymaj się i pokaż powód.

## 4. Bramka: decyzje człowieka

Przeczytaj `.workflow/review/<id>/review.md` i pokaż w czacie:

1. tabelę uwag od najpoważniejszej i AC z werdyktem innym niż `spelnione` lub z testem, który nie sprawdza „Wtedy”,
2. uwagi zgłoszone przez dwóch reviewerów: połącz w opisie, numery podaj oba,
3. Twoją rekomendację dla każdej uwagi, wyraźnie oddzieloną od raportu. Jeśli się nie zgadzasz z reviewerem, podaj dowód `plik:linia`.

Zapytaj przez `AskUserQuestion`: przyjmij rekomendacje / popraw wszystkie blokujące i ważne / zdecyduję po kolei. Przy wyborze po kolei pytaj o grupy uwag.

Nie zapisuj decyzji, której człowiek nie podjął:

```sh
node scripts/workflow.mjs review decide SPEC-1=popraw "TECH-2=odrzuc:powód" rest=odloz
```

## 5. Zakończenie

1. Tabelę wypisaną przez `decide` dopisz do `docs/impl/<zmiana>.md`, w sekcji „Review <data>”. Odłożone trafiają też do „Znane braki”.
2. Podsumuj: ile uwag, ile do poprawy, czego reviewerzy nie sprawdzili.
3. Poprawek nie wdrażaj w tym skillu. Zaproponuj cykl `/implementation` z poprawkami, a po nim nowe review: ma nowych agentów, którzy nie znają poprzednich uwag.
