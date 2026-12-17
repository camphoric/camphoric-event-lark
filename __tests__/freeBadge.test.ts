import { describe, expect, it } from '@jest/globals';
import { Ajv2019 } from 'ajv/dist/2019.js';
import jsonLogic from 'json-logic-js';
import _ from 'lodash';

import camperAdminAttributes from '../camperAdminAttributes.ts';
import camperSchema from '../camperSchema.ts';
import camperPricingLogic, { ageLookup } from '../pricing/camperPricingLogic.ts';
import pricing from '../pricing/pricing.ts';
import { freeBadge } from '../pricing/pricingLists.ts';
import registrationSchema from '../registrationSchema.ts';
import registrationTypes, {
  FREE_BADGE_TITLE,
  onlyOneCamper,
  override_only_one_camper,
  overridesByList,
  override_requires_badge,
} from '../registrationTypes.ts';
import makeRegistrations from '../testRegistrations.ts';

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// Camphoric's merge of a registration type's overrides into the form schema
// (deepmerge's always_merger, in apply_invitation_overrides in
// server/camphoric/views.py): objects merged, lists appended, anything else
// replaced
const alwaysMerge = (base: unknown, override: unknown): unknown => {
  if (Array.isArray(base) && Array.isArray(override)) return [...base, ...override];
  if (!isObject(base) || !isObject(override)) return override;
  const merged: Json = { ...base };
  for (const [key, value] of Object.entries(override)) {
    merged[key] = key in base ? alwaysMerge(base[key], value) : value;
  }
  return merged;
};

// The form schema as the server serves it (get_form_schema): the camper
// schema as definitions.camper, the campers a list of them. The server adds
// the lodging field, so any lodging passes here.
const formSchema = {
  ...registrationSchema,
  definitions: {
    ...registrationSchema.definitions,
    camper: { ...camperSchema, properties: { ...camperSchema.properties, lodging: {} } },
  },
  properties: {
    ...registrationSchema.properties,
    campers: { type: 'array', minItems: 1, maxItems: 20, items: { $ref: '#/definitions/camper' } },
  },
};

const ajv = new Ajv2019({ strict: false, allowUnionTypes: true, allErrors: true, validateFormats: false });
const validatorFor = (overrides: unknown = {}) => ajv.compile(alwaysMerge(formSchema, overrides) as object);

// A sample registration with one camper, who has (or hasn't) this name badge
const anyLodging = new Proxy({}, { get: () => ({ id: 1 }) });
const sample = makeRegistrations(anyLodging)[0].formData as Json & { campers: Json[] };
const withBadge = (name_badge?: Json) => {
  const camper = { ...sample.campers[0] };
  delete camper.name_badge;
  return { ...sample, campers: [name_badge === undefined ? camper : { ...camper, name_badge }] };
};

const BADGE = { purchase: true, name: 'Pat' };
const NO_BADGE = { purchase: false };

const overridesOf = (name: string) => registrationTypes.find(t => t.name === name)!.registration_schema_overrides;
const others = registrationTypes.map(t => t.name).filter(name => !freeBadge.includes(name));

// Each override goes to the registration types its list names (overridesByList)
describe.each(overridesByList.map(([types, override]) => [JSON.stringify(override), types, override] as const))(
  'the override %s',
  (_label, types, override) => {
    it('is listed for the event\'s own registration types only', () => {
      const names = registrationTypes.map(t => t.name);
      expect(types.filter(name => !names.includes(name))).toEqual([]);
    });

    // (isMatch: does the type's merged overrides hold all of this one)
    it.each(registrationTypes.map(t => t.name))('%s has it only if listed', (name) => {
      expect(_.isMatch(overridesOf(name) ?? {}, override)).toBe(types.includes(name));
    });
  },
);

describe.each(registrationTypes.map(t => t.name))('%s', (name) => {
  const validate = validatorFor(overridesOf(name));

  it(`${onlyOneCamper.includes(name) ? 'is limited to one camper' : 'may register more than one camper'}`, () => {
    const twoCampers = withBadge(BADGE);
    twoCampers.campers.push(twoCampers.campers[0]);
    validate(twoCampers);
    expect((validate.errors ?? []).filter(e => e.keyword === 'maxItems')).toHaveLength(onlyOneCamper.includes(name) ? 1 : 0);
  });
});

describe('a registration type with a free badge', () => {

  describe.each(freeBadge)('%s', (name) => {
    const validate = validatorFor(overridesOf(name));
    const errors = (formData: unknown) => (validate(formData) ? [] : validate.errors!);

    it('has the badge override', () => {
      expect(overridesOf(name)).toMatchObject(override_requires_badge);
    });

    it(`asks for the badge as "${FREE_BADGE_TITLE}"`, () => {
      const served = alwaysMerge(formSchema, overridesOf(name)) as typeof formSchema;
      expect(served.definitions.camper.properties.name_badge.properties.purchase.title).toBe(FREE_BADGE_TITLE);
    });

    const oneCamper = onlyOneCamper.includes(name);

    it(`keeps ${oneCamper ? 'its one-camper limit' : 'no camper limit'} beside it`, () => {
      expect(overridesOf(name)).toEqual(
        oneCamper ? { ...override_only_one_camper, ...override_requires_badge } : override_requires_badge,
      );
      const twoCampers = withBadge(BADGE);
      twoCampers.campers.push(twoCampers.campers[0]);
      expect(errors(twoCampers).filter(e => e.keyword === 'maxItems')).toHaveLength(oneCamper ? 1 : 0);
    });

    it('takes a registration with a name badge', () => {
      expect(errors(withBadge(BADGE))).toEqual([]);
    });

    it('turns away a registration whose camper says No to the badge', () => {
      expect(errors(withBadge(NO_BADGE))).toContainEqual(expect.objectContaining({
        instancePath: '/campers/0/name_badge/purchase',
        keyword: 'const',
      }));
    });

    it('turns away a registration with no name badge', () => {
      expect(errors(withBadge())).toContainEqual(expect.objectContaining({
        instancePath: '/campers/0',
        keyword: 'required',
        params: { missingProperty: 'name_badge' },
      }));
    });

    it('still needs a name for the badge', () => {
      expect(errors(withBadge({ purchase: true }))).toContainEqual(expect.objectContaining({
        instancePath: '/campers/0/name_badge',
        keyword: 'required',
        params: { missingProperty: 'name' },
      }));
    });
  });
});

describe.each(others)('%s, with no free badge', (name) => {
  const validate = validatorFor(overridesOf(name));

  it('asks whether to purchase a badge, at its price', () => {
    const served = alwaysMerge(formSchema, overridesOf(name) ?? {}) as typeof formSchema;
    expect(served.definitions.camper.properties.name_badge.properties.purchase.title)
      .toBe(`I would like to purchase a name badge for $${pricing.name_badge}`);
  });

  it('has no badge override', () => {
    expect(JSON.stringify(overridesOf(name) ?? {})).not.toContain('name_badge');
  });

  it('takes a registration with or without a name badge', () => {
    for (const badge of [BADGE, NO_BADGE, undefined]) {
      expect({ badge, valid: validate(withBadge(badge)), errors: validate.errors }).toEqual({ badge, valid: true, errors: null });
    }
  });
});

// One camper's name badge price, as Camphoric works it out
const badgePrice = (registration_type: string | undefined, admin_attributes?: Json) =>
  jsonLogic.apply(camperPricingLogic.find(logic => logic.var === 'name_badge')!.exp as jsonLogic.RulesLogic, {
    pricing,
    registration: { registration_type },
    camper: {
      age: ageLookup[49],
      session: 'Full camp',
      name_badge: { purchase: true },
      ...(admin_attributes ? { admin_attributes } : {}),
    },
  });

describe('the Free Badge admin attribute', () => {
  it('is a checkbox, unchecked until a registrar checks it', () => {
    expect(camperAdminAttributes.free_badge.data).toEqual({
      type: 'boolean',
      title: 'Free Badge',
      description: 'If checked, will not charge this camper for a badge',
      default: false,
    });
  });

  it.each([
    ['a regular camper', undefined],
    ['crew', 'cleanup-camp-1'],
  ])('when checked, charges %s nothing for a badge', (_who, type) => {
    expect(badgePrice(type, { free_badge: true })).toBe(0);
  });

  it.each([
    ['unchecked', { free_badge: false }],
    ['missing', {}],
    ['with no admin attributes at all', undefined],
  ])('when %s, charges for a badge', (_how, attributes) => {
    expect(badgePrice(undefined, attributes)).toBe(pricing.name_badge);
    expect(badgePrice('cleanup-camp-1', attributes)).toBe(pricing.name_badge);
  });

  it.each(freeBadge)('leaves %s\'s badge free, checked or not', (type) => {
    expect(badgePrice(type, { free_badge: false })).toBe(0);
    expect(badgePrice(type, { free_badge: true })).toBe(0);
  });
});
