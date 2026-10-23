-- Clear the FSSAI placeholder from site settings (optional).
-- The field is optional; leaving it as the "[ADD YOUR NUMBER]" placeholder
-- would be nonsense to customers. Either run this, or simply empty the
-- FSSAI field in Admin -> Settings.
-- If you DO have a license number, put it in Admin -> Settings instead.

update site_settings
set value = ''
where key = 'fssai';
