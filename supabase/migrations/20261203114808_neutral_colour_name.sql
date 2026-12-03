-- A colour specific accessory follows the base colour or a neutral colour. A neutral
-- colour is named. Alternate colour is no longer offered: what had it becomes base.

alter table public.primary_accessory_lines
  add column neutral_colour text constraint primary_accessory_lines_neutral_colour check (neutral_colour is null or colour_follows = 'neutral');
alter table public.material_items
  add column neutral_colour text constraint material_items_neutral_colour check (neutral_colour is null or colour_follows = 'neutral');

update public.primary_accessory_lines set colour_follows = 'base' where colour_follows = 'alternate';
update public.material_items set colour_follows = 'base' where colour_follows = 'alternate';

do $do$
declare
  def text;
  parts text[][];
  i integer;
begin
  -- the primary accessory list of a sample and size
  def := pg_get_functiondef('public.save_primary_accessories(uuid,uuid,jsonb)'::regprocedure);
  parts := array[
    ['details_filled, colour_specific, colour_follows, colour, updated_by)', 'details_filled, colour_specific, colour_follows, colour, neutral_colour, updated_by)'],
    [E'case when not v_specific then private.keep_colour(e ->> \'colour\') end, v_me',
     E'case when not v_specific then private.keep_colour(e ->> \'colour\') end,\n      case when v_specific and e ->> \'colour_follows\' = \'neutral\' then private.keep_colour(e ->> \'neutral_colour\') end, v_me']
  ];
  for i in 1 .. array_length(parts, 1) loop
    if position(parts[i][1] in def) = 0 then
      raise exception 'save_primary_accessories has changed: part % not found', i;
    end if;
    def := replace(def, parts[i][1], parts[i][2]);
  end loop;
  execute def;

  -- the material lists
  def := pg_get_functiondef('public.save_material_list(uuid,text,jsonb,boolean)'::regprocedure);
  parts := array[
    [E'  v_colour text;\n', E'  v_colour text;\n  v_neutral text;\n'],
    [E'v_colour := case when not v_specific then private.keep_colour(e ->> \'colour\') end;',
     E'v_colour := case when not v_specific then private.keep_colour(e ->> \'colour\') end;\n      v_neutral := case when v_follows = \'neutral\' then private.keep_colour(e ->> \'neutral_colour\') end;'],
    ['colour_specific, colour_follows, colour, accessory_vendor_id, rate, created_by)', 'colour_specific, colour_follows, colour, neutral_colour, accessory_vendor_id, rate, created_by)'],
    ['v_specific, v_follows, v_colour, v_vendor,', 'v_specific, v_follows, v_colour, v_neutral, v_vendor,'],
    ['colour_specific = v_specific, colour_follows = v_follows, colour = v_colour,', 'colour_specific = v_specific, colour_follows = v_follows, colour = v_colour, neutral_colour = v_neutral,']
  ];
  for i in 1 .. array_length(parts, 1) loop
    if position(parts[i][1] in def) = 0 then
      raise exception 'save_material_list has changed: part % not found', i;
    end if;
    def := replace(def, parts[i][1], parts[i][2]);
  end loop;
  execute def;
end
$do$;
