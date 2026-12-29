# Base Supabase

`0001_jardin.sql` crée la bibliothèque (documents, fiches, passages), les
données du jardin et l'espace photos. L'app s'y connecte depuis Réglages.

1. Coller `0001_jardin.sql` dans SQL Editor, puis Run.
2. Authentication, Users : créer le compte du jardinier.
3. Dans SQL Editor, l'inscrire comme membre (remplacer l'adresse) :

```sql
insert into public.jardin_membres (user_id)
select id from auth.users where email = 'adresse@exemple.fr'
on conflict do nothing
returning user_id;
```

Une ligne doit s'afficher. Aucune ligne : l'adresse ne correspond à aucun compte.

La fonction `jardin_importer(lot)` charge un lot de fiches, tout ou rien.
Dans l'app : Réglages, Importer des fiches (envoi par paquets de 100).
Le même bouton accepte un fichier d'images (`{ "planches": [...] }`) : elles vont
dans l'espace privé `jardin-photos`, jamais dans ce dépôt.
Test complet avec un vrai Postgres : voir l'en-tête de `tests/supabase.mjs`.
Ne jamais mettre la clé `service_role` (ou `sb_secret_`) dans l'app ou ici.
