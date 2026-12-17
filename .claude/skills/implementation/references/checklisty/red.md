# Checklista: RED

- [ ] Zarys mówi, które testy mają być czerwone, a które tylko pilnują. Fake w pamięci spełnia wiele AC od razu.
- [ ] Jeden test = jedno AC, nazwa zaczyna się od ID.
- [ ] Przygotowanie nie zależy od kolejności testów i da się powtórzyć. Czyszczenie w fixture `page` nie działa w teście, który o `page` nie prosi.
- [ ] Locatory w page objectach, `test` i `expect` z `./fixtures`.
- [ ] `npx playwright test -g "<AC cyklu>"`: czerwone padają na własnej asercji, nie na przygotowaniu ani kompilacji.
- [ ] Wynik zgodny z zarysem. Różnicę wyjaśnij, zanim ruszysz kod.
- [ ] Testy zaakceptowane (w `auto`: zgodne z planem) → `node .claude/hooks/check.mjs approve-tests e2e/<pliki>.spec.ts`.
