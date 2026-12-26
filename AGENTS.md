# PoE Builds

`main` enthält immer genau einen Commit. Vor Updates den bisherigen Stand lokal
sichern und die Commit-ID von `origin/main` festhalten. Änderungen vollständig
testen und nach ausdrücklicher Freigabe für dieses öffentliche Repository mit
`git commit --amend` und `git push --force-with-lease=refs/heads/main:<gesicherte-ID> origin HEAD:main`
veröffentlichen. Bei zwischenzeitlichen Änderungen anhalten.
