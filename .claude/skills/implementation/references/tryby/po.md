# Tryb `po`: test po każdym AC

Dla każdego AC z cyklu osobno:

1. **Kod** dla jednego AC według `../checklisty/green.md` (bez uruchamiania testów cyklu).
2. **Test** z treści AC, nie z kodu. Zasady przygotowania: `../checklisty/red.md`.
3. **Sprawdzenie, że test coś łapie:** wyłącz funkcję (`Edit`), test ma paść na swojej asercji, przywróć (`Edit`, nie `git checkout`).
4. **Zielone:** `node .claude/hooks/check.mjs e2e -g "<AC>"`.
5. W `recznie` pokaż test i poczekaj na akceptację, potem `approve-tests`.
6. **Commit** według `../checklisty/commit.md`.
