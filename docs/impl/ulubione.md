# Implementacja: ulubione

[Specyfikacja zmiany](../spec/zmiany/ulubione.md)

**Gałąź:** `feature/ulubione-impl` (od `main`, 3bb0a38) · **Start:** 2026-12-17

Legenda: ⬜ do zrobienia · 🔄 w toku · ✅ zrobione · ❓ czeka na decyzję · ⛔ zablokowane · ⏭️ pominięte

## Następny krok

Cykl 2 zakończony (f476a46), review zrobione. Teraz poprawki z review: TECH-2, TECH-3, TECH-5 (przed AC-KAT09-1). Potem wybór: AC-KAT08, KAT09, KAT11, KON14 / refaktor / koniec.

RED cyklu 2: KON09-1 i -2 padały na `no such table: Favorite`, 20 testów przechodziło. GREEN: 22/22, `typecheck` i `lint` czyste. Poprawione przygotowanie KON09-2 (zostawał wpis z KON09-1).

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
| ✅ | Makieta | `/mockup/favorites`, `/mockup/favorites/product`; zaakceptowana (db17f8e) |
| ✅ | RED | 10 testów nie przechodziło na swojej asercji, AC-KON07-3 przeszło od razu |
| ✅ | GREEN | 16/16 testów (w tym 2 oczekiwane porażki BUG-10), `typecheck` i `lint` czyste |
| ✅ | Commit WIP | |

### AC w cyklu

| Status | AC | Uwaga |
|---|---|---|
| ✅ | AC-KAT06-1, -2, -3, -4 | sprawdzają też obecność na liście |
| ✅ | AC-KAT07-1, -2 | |
| ✅ | AC-KON11-1, AC-KON15-1 | |
| ✅ | AC-KON07-3 | ochrona `/account` już działa, test może przejść od razu |
| ✅ | AC-KON12-1, AC-KON13-1 | |
| ⏭️ | AC-KON12-2 | do cyklu z warstwą bazy (zmiana ceny w trakcie testu) |

### Poza cyklami

AC-KAT08-1…3, AC-KAT09-1, AC-KAT11-1, AC-KON14-1…2.

## Zarys testów (cykl 1)

Klient: `test@shopeasy.pl`. X = Ekspres BrewMaster 500, Y = Powerbank UltraCharge 20000 (oba są na stronie głównej).

| Plik | AC | Kroki → asercja | Oczekiwany wynik w RED |
|---|---|---|---|
| `kat06-favorite-toggle.spec.ts` | KAT06-1 | lista produktów, serce przy X → etykieta „Usuń z ulubionych”, X na `/account/favorites` | ✗ brak serca |
| | KAT06-2 | to samo ze strony produktu X | ✗ brak serca |
| | KAT06-3 | to samo ze strony głównej | ✗ brak serca |
| | KAT06-4 | X polubiony, klik „Usuń z ulubionych” na liście produktów → „Dodaj do ulubionych”, X nie ma na liście ulubionych | ✗ brak serca |
| `kat07-favorite-state.spec.ts` | KAT07-1 | X polubiony, ponowne otwarcie listy produktów → „Usuń z ulubionych” | ✗ brak serca |
| | KAT07-2 | to samo na stronie produktu | ✗ brak serca |
| `kon07-favorites-access.spec.ts` | KON07-3 | gość otwiera `/account/favorites`, loguje się → nagłówek „Ulubione” | ✓ ochrona już działa |
| `kon11-favorites-order.spec.ts` | KON11-1 | polubione X, potem Y; wejście z menu konta → Y nad X | ✗ brak serca |
| `kon12-favorites-item.spec.ts` | KON12-1 | X na liście: zdjęcie, nazwa, cena; klik nazwy → strona produktu | ✗ brak serca |
| `kon13-favorites-remove.spec.ts` | KON13-1 | „Usuń z ulubionych” na liście → pozycja znika, nie wraca po odświeżeniu | ✗ brak serca |
| `kon15-favorites-empty.spec.ts` | KON15-1 | nic nie polubione → komunikat i link „Przejdź do sklepu →” | ✗ makieta pokazuje 4 produkty |

**Wsparcie testów**
- `pages/favorites-page.ts`, `pages/home-page.ts`: nowe page objecty.
- `pages/favorite-button.ts`: harness serca, dostaje kartę lub stronę jako rodzica.
- `LoginPage`: logowanie bez czekania na adres `/` (dla KON07-3).
- Czyszczenie przed testem: fixture klika „Usuń z ulubionych” na stronach X i Y, jeśli serce jest pełne. Na obecnym kodzie nie ma czego klikać, więc testy nie padają na przygotowaniu.

**Odłożone:** AC-KON12-2 (zmiana ceny) do cyklu z warstwą bazy.

## Decyzje

| Data | Decyzja |
|---|---|
| 2026-12-17 | Testy najpierw (pseudo-TDD). |
| 2026-12-17 | Gałąź od `main`. |
| 2026-12-17 | Cykl 1: dodawanie i usuwanie, stan przycisku, lista i dostęp, pozycja i usuwanie. |

## Cykl 2: warstwa bazy

Bez nowego endpointu, zapis zostaje w server action. Zgoda na `prisma generate` i `db push` na `workshop.db` w fazie GREEN.

| Status | Faza | Wynik |
|---|---|---|
| ✅ | RED | 2 czerwone, 4 strażników |
| ✅ | GREEN | model `Favorite`, serwis na Prisma |
| ✅ | Commit WIP | f476a46 |

| Test | Kroki → asercja | Oczekiwany wynik w RED |
|---|---|---|
| AC-KON09-1 | serce przy X → wpis w bazie; wylogowanie i logowanie → X na liście | ✗ nie ma wpisu w bazie |
| AC-KON09-2 | wpis dodany w bazie (jak z innego urządzenia), druga przeglądarka → X na liście | ✗ fake nie czyta bazy |
| AC-KON10-1 | klient A ma X, klient B otwiera „Ulubione” → pusto | ✓ strażnik przy zamianie |
| AC-KON10-2 | A i B mają X, B usuwa → u A nadal jest | ✓ strażnik |
| AC-KAT10-1 | X w dwóch kartach, serce w obu → na liście raz | ✓ strażnik |
| AC-KON12-2 | zmiana ceny w bazie → lista pokazuje nową cenę (potem cena wraca) | ✓ lista już czyta cenę z bazy |

Wsparcie: `e2e/db.ts` pisze i czyta tylko `.workshop/integration.db` (przygotowanie i sprawdzenie wpisu); klient B to nowe konto na każdy test.

## Stan warstw

| Warstwa | Stan |
|---|---|
| Strona | serce na karcie i stronie produktu, lista `/account/favorites` (na `ProductCard`) |
| Server action | `setFavorite` w `lib/actions/favorites.ts` |
| Serwis | `FavoritesStore` na Prisma (`lib/favorites.ts`) |
| Baza | model `Favorite` (`prisma/schema.prisma`) |

## Review 2026-12-17

Decyzje podjęte 2026-12-17, poprawki jeszcze niewdrożone. Przebieg `ulubione-2`, cykle 1 i 2, kod z 4a99d9f, 17 AC: wszystkie spełnione i mają test, który to sprawdza. Bezpieczeństwo: bez uwag. Wszystkie uwagi sprawdzone w kodzie.

| Status | ID | Waga | Miejsce | Uwaga | Decyzja |
|---|---|---|---|---|---|
| ⬜ | SPEC-1, TECH-1 | ważna | `app/(shop)/mockup/favorites/page.tsx:14` | makiety są publicznie dostępne w sklepie | popraw: usunąć `app/(shop)/mockup/` przed scaleniem |
| ⬜ | TECH-2 | ważna | `e2e/fixtures.ts:45` | `cleanFavorites` czyści 2 produkty, a testy liczą całą listę | popraw przed AC-KAT09-1, które doda trzeci produkt: czyścić w bazie przez `testDb` |
| ⬜ | TECH-3 | ważna | `e2e/db.ts:7` | `testDb` pisze do `integration.db`, także gdy serwer testów używa innej bazy | popraw: ostrzeżenie w `e2e/README.md` |
| ⬜ | TECH-5 | drobna | `lib/actions/favorites.ts:21` | `refresh()` i `revalidatePath()` wyglądają na powtórzenie | popraw: komentarz, po co są oba |
| ⏭️ | TECH-4 | drobna | `lib/favorites.ts:41` | dwa zapytania i ręczne sortowanie zamiast jednego z `include` | odłóż: refaktor przy zamknięciu |
| ⏭️ | TECH-6 | drobna | `e2e/pages/product-page.ts:19` | serce szukane na całej stronie | odłóż: do czasu drugiego serca na stronie produktu |

Niesprawdzone: stan serca po powrocie przyciskiem „wstecz”.

## Znane braki

- Gość klikający serce: nic się nie dzieje (KAT-08).
- Błąd zapisu nie jest obsłużony (KAT-11).
- KON-14 („Dodaj do koszyka” z listy) działa przez `ProductCard`, bez testów.
- Przed scaleniem usunąć `app/(shop)/mockup/` (SPEC-1, TECH-1).
- Odłożone z review: jedno zapytanie w `getFavoriteProducts` (TECH-4, refaktor przy zamknięciu), zawężenie locatora serca na stronie produktu (TECH-6).

## Do rozstrzygnięcia

- TODO-10: z projektu listy została wygasła sesja przy akcji na `/account`.

## Log

- 2026-12-17: utworzono gałąź i plik.
- 2026-12-17: makieta `/mockup/favorites` i `/mockup/favorites/product` gotowa; `typecheck` i `lint` bez błędów, obejrzana w przeglądarce. Czeka na akceptację.
- 2026-12-17: RED i GREEN dla cyklu 1; lista czyta z serwisu, usunięta makieta `/account/favorites/empty`.
- 2026-12-17: wybrana warstwa bazy, przygotowany zarys RED dla cyklu 2.
- 2026-12-17: review cykli 1 i 2 (`/review-feature`), 7 uwag: 5 do poprawy, 2 odłożone.
