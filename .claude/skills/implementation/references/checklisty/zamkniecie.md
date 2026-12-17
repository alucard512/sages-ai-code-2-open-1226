# Checklista: zamknięcie

- [ ] Każde AC zmiany zrobione albo pominięte z powodem w śledzeniu.
- [ ] Usunięte makiety (`app/(shop)/mockup/`), fake'i i zbędne TODO.
- [ ] Pełny przebieg: `node .claude/hooks/check.mjs format`, `node .claude/hooks/check.mjs e2e`, `npm run lint`, `npm run typecheck`.
- [ ] Przegląd kodu: zaproponuj `/review-feature <zmiana>`. Uwagi do poprawy to kolejny cykl, po nim pełny przebieg i nowe review.
- [ ] Specyfikacja: aktualizacja przez `/spec` (status zmiany, scalenie do obszarów, `todo.md`, `bledy.md`).
- [ ] Commit, potem pytanie o scalenie i push.
- [ ] Podsumowanie: co zrobione, co pominięte, czego nie sprawdzono.
