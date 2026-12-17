# Checklista: GREEN

- [ ] Minimalny kod dla AC cyklu. Inne pomysły zapisz w czacie albo jako TODO.
- [ ] Kod edytuj przez `Edit`/`Write`. Zapis skryptem z Basha omija hooki i reguły uprawnień na edycję.
- [ ] Server action: walidacja Zod i sprawdzenie sesji. Teksty UI i błędów po polsku.
- [ ] Po zmianie `schema.prisma`: `npx prisma generate`, `npx prisma db push` (za zgodą), restart serwera deweloperskiego.
- [ ] Po usunięciu trasy lub zmianie gałęzi stare typy w `.next/` wywracają `typecheck` i build. `npm run build` odświeża tylko `.next/types`; `.next/dev/types` odświeża `npm run dev`, a bez serwera można ten katalog usunąć.
- [ ] Asercji nie osłabiaj. Zmiana zatwierdzonego testu: powiedz co i dlaczego, po akceptacji ponów `approve-tests`.
- [ ] `node .claude/hooks/check.mjs format`, przed testami. Formatuje cały niezacommitowany kod: jeśli są w nim cudze zmiany, najpierw zapytaj.
- [ ] `node .claude/hooks/check.mjs e2e -g "<AC cyklu>"` przechodzi i zapisuje znacznik.
- [ ] `npm run lint` i `npm run typecheck` czyste.
