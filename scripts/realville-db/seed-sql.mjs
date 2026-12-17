// Turns the private town file into SQL for import.sh. Prints it; saves nothing.
import { readFileSync } from "node:fs";

const { collections } = JSON.parse(readFileSync(process.argv[2], "utf8"));
const rows = [];
for (const [collection, list] of Object.entries(collections)) {
  if (collection === "artwork") continue;
  for (const { id, createdBy, updatedBy, ...data } of list) {
    if (JSON.stringify(data).includes('"data:')) throw new Error(`${collection}/${id} has a photo inside it. Add that one through the town.`);
    rows.push({ collection, id, data, by: ["abby", "kerrie"].includes(createdBy) ? createdBy : null });
  }
}
const json = JSON.stringify(rows);
if (json.includes("$town$")) throw new Error("unexpected text in the town file");
console.log(`begin;
create temp table seed on commit drop as select r ->> 'collection' as collection, r ->> 'id' as id, r -> 'data' as data, r ->> 'by' as by from jsonb_array_elements($town$${json}$town$::jsonb) r;
create temp table fresh on commit drop as select s.collection, s.id from seed s left join public.rv_records r using (collection, id) where r.id is null;
insert into public.rv_records (collection, id, data, created_by, changed_by) select collection, id, data, by, by from seed on conflict (collection, id) do nothing;
do $$ begin
  if exists (select 1 from fresh join seed s using (collection, id) left join public.rv_records r using (collection, id) where r.data is distinct from s.data) then
    raise exception 'a record did not arrive intact';
  end if;
end $$;
select collection || ': ' || count(f.id) || ' added' || case when count(*) > count(f.id) then ', ' || (count(*) - count(f.id)) || ' already there' else '' end from seed left join fresh f using (collection, id) group by collection order by collection;
commit;`);
