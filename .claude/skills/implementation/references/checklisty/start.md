# Checklista: start

- [ ] Przeczytany plik zmiany: AC, sekcja technologiczna, otwarte pytania. Otwarte pytanie dotyczące cyklu rozstrzygnij przed kodem.
- [ ] `git branch --show-current`. Inne sesje mogą dzielić ten katalog i przełączać gałęzie.
- [ ] Czy katalog jest czysty: `git status --porcelain -- app components lib hooks store types e2e prisma docs/impl docs/spec`. Podawaj ścieżki wprost, bez listowania całego repo.
- [ ] Nowa praca: zapytaj, od której gałęzi odgałęzić, potem `git switch -q -c feature/<zmiana>-impl <baza>`.
- [ ] Wznowienie: gałąź zgodna z zapisaną w śledzeniu.
- [ ] Zasady testów: `.claude/rules/e2e.md`.
- [ ] Znane z góry zgody: `prisma db push`, instalacje, commity. Testów jednostkowych nie dodawaj bez pytania o runner.
- [ ] Port 3100 wolny (inaczej testy pójdą na starym serwerze).
