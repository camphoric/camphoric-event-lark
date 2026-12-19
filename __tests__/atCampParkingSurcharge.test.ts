import { describe, expect, it } from '@jest/globals';
import jsonLogic from 'json-logic-js';

import camperAdminAttributes from '../camperAdminAttributes.ts';
import camperPricingLogic, { ageLookup, mealsLookup } from '../pricing/camperPricingLogic.ts';
import pricing from '../pricing/pricing.ts';
import { crewParking, freeParking } from '../pricing/pricingLists.ts';

type Json = Record<string, unknown>;

// One camper's pricing, as Camphoric works it out: each calculation in turn,
// each seeing the ones before it by name. An adult, full camp, All Meals, one
// parking pass and a name badge.
const camperPricing = (admin_attributes?: Json, registration_type?: string) => {
  const data: Json = {
    pricing,
    registration: { registration_type },
    camper: {
      index: 0,
      age: ageLookup[49],
      session: 'Full camp',
      meals: { meal_plan: mealsLookup.F },
      parking_passes: [{}],
      name_badge: { purchase: true },
      ...(admin_attributes ? { admin_attributes } : {}),
    },
  };
  const results: Record<string, number> = {};
  for (const { var: name, exp } of camperPricingLogic) {
    results[name] = jsonLogic.apply(exp as jsonLogic.RulesLogic, { ...data, ...results });
  }
  return results;
};

const surchargeOf = (admin_attributes?: Json, registration_type?: string) =>
  camperPricing(admin_attributes, registration_type).parking_passes_at_camp_surcharge;

// Everything in Total but the surcharge
const totalWithoutSurcharge = (p: Record<string, number>) =>
  p.tuition + p.meals + p.parking + p.name_badge + p.custom_charges + p.enrollment_fee;

// #69: registrars record parking passes bought at camp, and the camper pays
// the at-camp extra for each
describe('the Parking passes purchased at camp admin attribute', () => {
  it('is a count, at least 0, blank until a registrar fills it in', () => {
    expect(camperAdminAttributes.parking_passes_purchased_at_camp.data).toEqual({
      type: 'integer',
      title: 'Parking passes purchased at camp',
      minimum: 0,
    });
  });
});

describe('the at-camp parking surcharge', () => {
  it('comes right after Parking, labelled for the camper', () => {
    const vars = camperPricingLogic.map(logic => logic.var);
    expect(vars.indexOf('parking_passes_at_camp_surcharge')).toBe(vars.indexOf('parking') + 1);
    expect(camperPricingLogic.find(logic => logic.var === 'parking_passes_at_camp_surcharge')!.label)
      .toBe('Parking Passes - At Camp Surcharge');
  });

  it.each([
    ['no passes bought at camp', { parking_passes_purchased_at_camp: 0 }, 0],
    ['the count missing', {}, 0],
    ['no admin attributes at all', undefined, 0],
    ['the count blank (null)', { parking_passes_purchased_at_camp: null }, 0],
    ['a negative count, which Camphoric doesn\'t stop', { parking_passes_purchased_at_camp: -1 }, 0],
    ['two passes bought at camp', { parking_passes_purchased_at_camp: 2 }, 2 * pricing.parking_pass_at_camp_extra],
  ])('with %s, is %p', (_how, attributes, surcharge) => {
    const p = camperPricing(attributes);
    expect(p.parking_passes_at_camp_surcharge).toBe(surcharge);
    expect(p.total).toBe(totalWithoutSurcharge(p) + surcharge);
  });

  it('is $15 a pass today', () => {
    expect(surchargeOf({ parking_passes_purchased_at_camp: 2 })).toBe(30);
  });

  it('adds only the extra, not the pass, which stays under Parking', () => {
    const before = camperPricing({});
    const after = camperPricing({ parking_passes_purchased_at_camp: 2 });
    expect(after.parking).toBe(before.parking);
    expect(after.total - before.total).toBe(2 * pricing.parking_pass_at_camp_extra);
  });

  it.each([...freeParking, ...crewParking])('is charged to %s too', (type) => {
    expect(surchargeOf({ parking_passes_purchased_at_camp: 2 }, type)).toBe(2 * pricing.parking_pass_at_camp_extra);
    expect(surchargeOf({}, type)).toBe(0);
  });
});
