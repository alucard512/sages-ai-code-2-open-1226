# Implementacja: ulubione

[Specyfikacja zmiany](../spec/zmiany/ulubione.md)

**Gałąź:** `feature/ulubione-impl` (od `main`, 3bb0a38) · **Start:** 2026-12-17

Legenda: ⬜ do zrobienia · 🔄 w toku · ✅ zrobione · ❓ czeka na decyzję · ⛔ zablokowane · ⏭️ pominięte

## Następny krok

Cykl 1: akceptacja makiety serca.

## Proces

1. **Makieta:** statyczne strony na osobnej ścieżce, dane w kodzie, bez logiki i interakcji, stany jako osobne strony, jeden napis „Makieta”.
2. **RED:** zarys testów dla wybranych AC → zatwierdzenie → testy e2e, które nie przechodzą.
3. **GREEN:** minimalna logika; fake ulubionych za interfejsem serwisu, jak najbliżej AC.
4. **Sprawdzenia:** `npm run lint`, `npm run typecheck`, testy.
5. **Commit:** `WIP: …`.
6. **Pytanie:** kolejne AC / kolejna warstwa (strona → server action → serwis → baza) / refaktor / poprawki / nowe funkcje / koniec.

Osobnej zgody wymagają: `prisma db push` na bazie deweloperskiej i dodanie runnera testów jednostkowych.

## Cykl 1

| Status | Faza | Wynik |
|---|---|---|
| 🔄 | Makieta | serce na karcie i stronie produktu (lista już jest) |
| ⬜ | RED | |
| ⬜ | GREEN | |
| ⬜ | Commit WIP | |

### AC w cyklu

| Status | AC | Uwaga |
|---|---|---|
| ⬜ | AC-KAT06-1, -2, -3, -4 | sprawdzają też obecność na liście |
| ⬜ | AC-KAT07-1, -2 | |
| ⬜ | AC-KON11-1, AC-KON15-1 | |
| ⬜ | AC-KON07-3 | ochrona `/account` już działa, test może przejść od razu |
| ⬜ | AC-KON12-1, AC-KON13-1 | |
| ⬜ | AC-KON12-2 | wymaga zmiany ceny w trakcie testu, sposób do ustalenia w RED |

### Poza cyklem

AC-KAT08-1…3, AC-KAT09-1, AC-KAT10-1, AC-KAT11-1, AC-KON09-1…2, AC-KON10-1…2, AC-KON14-1…2.

## Decyzje

| Data | Decyzja |
|---|---|
| 2026-12-17 | Testy najpierw (pseudo-TDD). |
| 2026-12-17 | Gałąź od `main`. |
| 2026-12-17 | Cykl 1: dodawanie i usuwanie, stan przycisku, lista i dostęp, pozycja i usuwanie. |

## Do rozstrzygnięcia

- TODO-10: techniczny projekt listy (link do produktu, usunięcie „Makieta” i trasy `/empty`, wygasła sesja).
- Zachowanie gościa po kliknięciu serca do czasu cyklu z KAT-08.

## Log

- 2026-12-17: utworzono gałąź i plik.
- 2026-12-17: makieta `/mockup/favorites` i `/mockup/favorites/product` gotowa; `typecheck` i `lint` bez błędów, obejrzana w przeglądarce. Czeka na akceptację.
