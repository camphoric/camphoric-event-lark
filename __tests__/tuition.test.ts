import { describe, expect, it } from '@jest/globals';
import jsonLogic from 'json-logic-js';

import camperPricingLogic, { ageLookup } from '../pricing/camperPricingLogic.ts';
import pricing from '../pricing/pricing.ts';

const tuitionLogic = camperPricingLogic.find(item => item.var === 'tuition')!.exp;

// One camper's tuition, as Camphoric works it out
const tuition = (registration_type: string, session: string, age = ageLookup[49], index = 0) =>
  jsonLogic.apply(tuitionLogic as jsonLogic.RulesLogic, {
    pricing,
    registration: { registration_type },
    camper: { age, session, index },
  });

describe('tuition', () => {
  // #46: a manager's guest gets the same discount as a guest of talent
  describe.each(['talent-guest', 'manager-guest'])('for a %s', (type) => {
    it('is the full camp price less 40%', () => {
      expect(tuition(type, 'Full camp')).toBeCloseTo(pricing.full_adult * 0.6, 2);
    });

    it('is the half camp price less 40%', () => {
      expect(tuition(type, 'Half camp - 1st half')).toBeCloseTo(pricing.half_adult * 0.6, 2);
    });

    it('is the youth price less 40% for a 12-17 year old', () => {
      expect(tuition(type, 'Full camp', ageLookup[17])).toBeCloseTo(pricing.full_youth * 0.6, 2);
    });

    it('is discounted for each camper on the registration', () => {
      expect(tuition(type, 'Full camp', ageLookup[49], 1)).toBeCloseTo(pricing.full_adult * 0.6, 2);
    });
  });

  it('has its own discount for a manager\'s guest', () => {
    expect(pricing.manager_guest_discount).toBe(-0.4);
  });

  it('is the standard price for a camper with no registration type', () => {
    expect(tuition('', 'Full camp')).toBe(pricing.full_adult);
  });

  it('is free for management', () => {
    expect(tuition('management', 'Full camp')).toBe(0);
  });
});
