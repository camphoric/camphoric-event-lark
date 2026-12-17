import { describe, expect, it } from '@jest/globals';
import jsonLogic from 'json-logic-js';

import camperPricingLogic, { ageLookup, mealsLookup } from '../pricing/camperPricingLogic.ts';
import pricing from '../pricing/pricing.ts';
import registrationTypes from '../registrationTypes.ts';

// One camper's price for `item`, as Camphoric works it out: an adult, full
// camp, All Meals, two parking passes and a name badge
const price = (item: string, registration_type: string) =>
  jsonLogic.apply(camperPricingLogic.find(logic => logic.var === item)!.exp as jsonLogic.RulesLogic, {
    pricing,
    registration: { registration_type },
    camper: {
      index: 0,
      age: ageLookup[49],
      session: 'Full camp',
      meals: { meal_plan: mealsLookup.F },
      parking_passes: [{}, {}],
      name_badge: { purchase: true },
    },
  });

// #60: Miscellaneous Staff with Meals is priced like Miscellaneous Staff, but
// its meals are free
describe('Miscellaneous Staff with Meals', () => {
  it('pays the crew enrollment fee', () => {
    expect(price('enrollment_fee', 'misc-staff-with-meals')).toBe(pricing.crew_enrollment);
  });

  it('pays no tuition', () => {
    expect(price('tuition', 'misc-staff-with-meals')).toBe(0);
  });

  it('pays nothing for meals', () => {
    expect(price('meals', 'misc-staff-with-meals')).toBe(0);
  });

  it('pays the crew parking rate for each pass', () => {
    expect(price('parking', 'misc-staff-with-meals')).toBe(2 * pricing.crew_parking_pass);
  });

  it('pays for a name badge', () => {
    expect(price('name_badge', 'misc-staff-with-meals')).toBe(pricing.name_badge);
  });

  it.each(['enrollment_fee', 'tuition', 'parking', 'name_badge'])('pays the same %s as Miscellaneous Staff', (item) => {
    expect(price(item, 'misc-staff-with-meals')).toBe(price(item, 'misc-staff'));
  });

  it('differs from Miscellaneous Staff only in its meals', () => {
    expect(price('meals', 'misc-staff')).toBe(pricing.meals_adult_full);
    expect(price('meals', 'misc-staff')).toBeGreaterThan(0);
  });

  // Its label is too long for the usual subject, which the import schema caps
  // at 50 characters
  it('is invited with a subject short enough to import', () => {
    const { invitation_email_subject } = registrationTypes.find(t => t.name === 'misc-staff-with-meals')!;
    expect(invitation_email_subject).toBe('Register for Lark Camp Misc. Staff with Meals');
    expect(invitation_email_subject.length).toBeLessThanOrEqual(50);
  });

  // The invitation is built from the same lists as the pricing
  it('is told in its invitation about the fee, the crew parking rate and the free meals', () => {
    const email = registrationTypes.find(t => t.name === 'misc-staff-with-meals')!.invitation_email_template;
    expect(email).toContain(`non-refundable enrollment fee of $${pricing.crew_enrollment}`);
    expect(email).toContain(`only be charged $${pricing.crew_parking_pass}`);
    expect(email).toContain('You will not be charged for meals');
  });
});
