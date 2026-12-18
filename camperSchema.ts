import meals from './camperMeals.ts';
import pricing from './pricing/pricing.ts';
import regTemplateVars from './regTemplateVars.ts';

export const sessionTypes = {
  F: 'Full camp',
  A: 'Half camp - 1st half',
  B: 'Half camp - 2nd half',
};

// Whether a camper would carpool to camp: { value: what the form shows }
export const carpoolOptions = {
  offer: 'I can offer a ride',
  need: 'I need a ride',
  either: 'I can either offer or join a carpool',
  none: 'I wish not to participate in a carpool',
};

const carpoolNotes = {
  'type': 'string',
  'maxLength': 500,
  'title': 'Carpool notes',
  'description': 'Anything about your carpool needs: where you can meet, when you can leave, room for gear.',
};

// Shown under the carpool question (Camphoric shows a select's description)
export const carpoolDescription = 'We\'ll do our best to match you with other campers, but we can\'t guarantee a match. '
  + 'By choosing to take part in a carpool, you agree that we may share your contact information with other carpool participants.';

export default {
  'type': 'object',
  'required': [
    'first_name',
    'last_name',
    'gender',
    'session',
    'meals',
    'phone',
    'camper_address',
    // (Required, so the answer can't be cleared: it starts as none)
    'carpool',
  ],
  'dependencies': {
    // A driver says how many they can take; anyone carpooling can add notes
    'carpool': {
      'oneOf': [
        {
          'properties': {
            'carpool': { 'enum': ['none'] },
          },
        },
        {
          'properties': {
            'carpool': { 'enum': ['need'] },
            'carpool_notes': carpoolNotes,
          },
        },
        {
          'properties': {
            'carpool': { 'enum': ['offer', 'either'] },
            'carpool_seats': {
              'type': 'integer',
              'title': 'How many people can you accommodate?',
              'minimum': 1,
              'maximum': 4,
            },
            'carpool_notes': carpoolNotes,
          },
          'required': ['carpool_seats'],
        },
      ],
    },
    'session': {
      'oneOf': [
        {
          'properties': {
            'session': { enum: [sessionTypes.F] },
            'meals': meals('F', 'D'),
          }
        },
        {
          'properties': {
            'session': { enum: [sessionTypes.A]  },
            'meals': meals('A'),
          }
        },
        {
          'properties': {
            'session': { enum: [sessionTypes.B] },
            'meals': meals('B'),
          }
        },
      ],
    }
  },
  'properties': {
    'first_name': {
      'type': 'string',
      'maxLength': 50,
      'title': 'First name'
    },
    'last_name': {
      'type': 'string',
      'maxLength': 50,
      'title': 'Last name'
    },
    'email': {
      'title': 'Camper email',
      'type': 'string',
      'format': 'email',
    },
    // Each camper's own, for carpools and for camp to reach them (#22). The
    // registration has no phone of its own (no billing details): this is it.
    'phone': {
      'title': 'Camper phone',
      'type': 'string',
      'maxLength': 20,
      'pattern': '^\\+[0-9]+$',
    },
    'camper_address': {
      'title': 'Address',
      '$ref': '#/definitions/short_address'
    },
    'carpool': {
      'type': 'string',
      'title': 'Carpool',
      'description': carpoolDescription,
      'oneOf': Object.entries(carpoolOptions).map(([value, title]) => ({ 'const': value, title })),
      'default': 'none',
    },
    'gender': {
      'type': 'string',
      'title': 'Gender',
      'description': 'We will use this to help us assign lodging',
      'enum': ['Man', 'Woman', 'Nonbinary/other'],
    },
    'age': {
      'type': 'string',
      'title': 'Age (at the beginning of camp)',
      'enum': [
        '65 years old or older',
        '50-64 years old',
        '26-49 years old',
        '18-25 years old',
        '12-17 years old',
        '5-11 years old',
        '0-4 years old',
      ],
      'default': '65 years old or older',
    },
    'name_badge': {
      'title': 'Name badge',
      'description': `
All campers may purchase a name badge. The name badge will be 2.25", and you
can see a [sample of the design here](https://www.larkcamp.org/wp-content/uploads/2026/02/LarkBadge2026_sample.png).
`,
      'type': 'object',
      'dependencies': {
        'purchase': {
          'oneOf': [
            {
              'properties': {
                'purchase': {
                  'enum': [false, ''],
                },
              },
            },
            {
              'properties': {
                'purchase': {
                  'enum': [true],
                },
                'name': {
                  'type': 'string',
                  'maxLength': 50,
                  'title': 'Name for name badge'
                },
                'pronouns': {
                  'type': 'string',
                  'maxLength': 15,
                  'title': 'Pronouns for name badge',
                  'description': 'Leave blank for none. Non-serious entries will be removed'
                },
              },
              'required': ['name'],
            },
          ],
        },
      },
      'properties': {
        'purchase': {
          'type': 'boolean',
          'title': `I would like to purchase a name badge for $${pricing.name_badge}`,
          'default': false,
        },
      },
    },
    'good_samaritan': {
      'title': 'Volunteer medical and psychiatric response team',
      'description': `
Our camp is located a far distance from many services. In the case of an
emergency, we depend on our community. Please let us know if you are willing to
help.
`,
      'type': 'object',
      'dependencies': {
        'volunteer': {
          'oneOf': [
            {
              'properties': {
                'volunteer': {
                  'enum': [false, ''],
                },
              },
            },
            {
              'properties': {
                'volunteer': {
                  'enum': [true],
                },
                'skills': {
                  'title': 'Skills',
                  'description': 'Check all that apply',
                  'type': 'array',
                  'items': {
                    'type': 'string',
                    'enum': [
                      'Medical',
                      'Counseling/psychiatric',
                      'Emergency management',
                      'Firefighting',
                    ],
                  },
                  'minItems': 1,
                  'uniqueItems': true
                },
                'credentials': {
                  'type': 'string',
                  'maxLength': 100,
                  'title': 'Relevant credentials and certifications',
                },
              },
              'required': ['skills', 'credentials'],
            },
          ],
        },
      },
      'properties': {
        'volunteer': {
          'type': 'boolean',
          'title': 'Willing to help',
          'default': false,
        },
      },
    },
    'parking_passes': {
      'type': 'array',
      'title': 'Parking Passes',
      'description': `The Mendocino Woodlands asks us to carpool when possible to reduce the number of cars in the State Park.

**ALL vehicles and trailers are required to have a parking pass.**  
*Mendocino Woodlands vehicle requirements:* If you have a car AND a trailer, you will need two (2) parking passes. If your vehicle, or combined vehicle and trailer, is over 20 feet long, call to ensure there is available space *before* you register.

*   You can pre-purchase parking passes for $${pricing.camper_parking_pass}; you’ll receive your parking pass when you arrive at camp.
*   If you purchase your parking pass at camp, the cost will be $${pricing.parking_pass_at_camp_extra + pricing.camper_parking_pass} (no credit cards accepted at camp).`,
      'minItems': 0,
      'maxItems': 4,
      'items': {
        'title': 'parking pass',
        'type': 'object',
        'properties': {
          'vehicle_type': {
            'type': 'string',
            'title': 'Vehicle Type',
            'enum': [
              'Regular car',
              'RV under 15\' long',
              'RV 15\'-20\' long',
            ],
            'default': 'Regular car',
          },
          'pass_type': {
            'type': 'string',
            'title': 'Parking Type',
            'enum': [
              'Long Term',
              'Vehicle Camp 1',
              'Vehicle Camp 2',
              'Vehicle Camp 3',
              'Short Term',
              'Camp 1',
              'Camp 2',
              'Camp 3',
              'Park Anywhere',
            ],
            'default': 'Long Term',
          }
        },
      }
    },

    'session': {
      'type': 'string',
      'title': 'When will you attend?',
      'description': `*Full camp* begins ${regTemplateVars.full_camp_start_date_time}, and ends ${regTemplateVars.full_camp_end_date_time}.  
*First half camp* begins ${regTemplateVars.first_half_camp_start_date_time}, and ends ${regTemplateVars.first_half_camp_end_date_time}.  
*Second half camp* begins ${regTemplateVars.second_half_camp_start_date_time}, and ends ${regTemplateVars.second_half_camp_end_date_time}.  

| Pricing (age range) | adult (18+) | youth (5-17) | kid¹ (0-4) |
| --- | --- | --- | --- |
| Full Camp | $${pricing.full_adult} | $${pricing.full_youth} | $${pricing.full_kid} |
| Half Camp | $${pricing.half_adult} | $${pricing.half_youth} | $${pricing.half_kid} |

1: Children 4 and under are free, but may not take up a cabin bed.`,
      'enum': Object.values(sessionTypes),
      'default': sessionTypes.F,
    },
  }
};
