import { year } from './dates.ts';

export default {
  'title': `Lark Camp ${year} Registration`,
  'description': `
Read the [Terms of Registration](http://www.larkcamp.org/campterms.html) before you fill out this form.

Please note that registrations are accepted in the order they are received and
your camping preferences are processed on a first-come, first-served basis.  

### PROOF OF NEGATIVE COVID TEST JUST BEFORE CAMP WILL BE REQUIRED FOR ALL ATTENDEES

Campers must produce a negative COVID test taken WITHIN 48 HOURS before
arriving at camp. We highly recommend you also get vaccinated against COVID for
additional protection. Everyone comes at their own risk. Updates based on CDC
recommendations may be sent out shortly before camp.


\\* indicates a required field
`,
  'type': 'object',
  'definitions': {
    'natural': {
      'type': 'integer',
      'minimum': 0,
      'default': 0
    },
    // Only the town a camper comes from, for carpooling: no street, state
    // or country. Camphoric's ShortAddress field (registrationUISchema.ts)
    // takes exactly these two, as strings: keep the names.
    'short_address': {
      'type': 'object',
      'title': 'Address',
      'properties': {
        'zip_code': {
          'type': 'string',
          'minLength': 3,
          'maxLength': 10,
          'title': 'ZIP code or Postal Code'
        },
        'city': {
          'type': 'string',
          'maxLength': 50,
          'title': 'City'
        },
      },
      'required': ['zip_code', 'city']
    },
  },
  // No payer or billing details: Camphoric takes the registrant's email
  // itself, and each camper gives their own name and phone (camperSchema.ts)
  'required': [
    'campers',
  ],
  'properties': {
    'lta_donation': {
      'type': 'integer',
      'minimum': 0,
      'maximum': 10000,
      'title': 'Donation to Lark Traditional Arts (Tax Deductible, Dollars)',
      'description': 'Lark Traditional Arts (EIN 83-2424940) is the nonprofit organization that runs Lark Camp. If you would like to support camp with a tax-deductible donation in addition to your registration today, please use the space below to add the amount. Or you may go to: [https://www.larkcamp.org/](https://www.larkcamp.org/)',
    },
    'how_did_you_hear': {
      'type': 'string',
      'maxLength': 50,
      'title': 'How did you hear about Lark Camp?'
    },
    'comments': {
      'type': 'string',
      'maxLength': 500,
      'title': 'Comments'
    },
  }
};
