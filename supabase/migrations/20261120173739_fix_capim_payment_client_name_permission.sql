-- clients_import_name_idx evaluates this function when a payment creates a client.
-- The payment RPC runs as service_role and must be able to maintain that index.
grant execute on function public.patient_import_name_key(text) to service_role;
