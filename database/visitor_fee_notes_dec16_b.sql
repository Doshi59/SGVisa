update public.hub_services s set allow_visitor_note=true where active and public_visible and purpose='Tourist / Visitor' and title='Visitor visa' and not allow_visitor_note and exists(select from public.hub_country_visibility c where c.country_code=s.country_code and c.visible) and not exists(select from public.hub_fee_lines l where l.service_id=s.id) and (country_code,id) in (('BZ','693fc8c9-125c-42d3-8a9a-d8736666828f'::uuid),
('ZM','58970d57-4800-4068-a12a-42b8fc20c1d1'::uuid),
('PG','f5d9c70b-d519-4341-96f1-ea90c5b8b3fa'::uuid),
('IL','eb47d2d0-e585-4527-9e50-89e720e8b187'::uuid),
('AG','42e72cd5-6a1c-4576-9f2e-9d077199266f'::uuid)) returning country_code;
