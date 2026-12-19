/* eslint-disable quotes */

export default {
  "badge_role": {
    "data": {
      "type": "string",
      "title": "Role for name badge",
      "maxLength": 10
    }
  },
  "vehicles": {
    "ui": {
      "items": {
        "ui:order": [
          "year",
          "make",
          "model",
          "color",
          "state",
          "license",
          "*"
        ]
      }
    },
    "data": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "make": {
            "type": "string",
            "title": "Make"
          },
          "year": {
            "type": "string",
            "title": "Year",
            "maxLength": 4,
            "minLength": 4
          },
          "color": {
            "type": "string",
            "title": "Color"
          },
          "model": {
            "type": "string",
            "title": "Model"
          },
          "state": {
            "type": "string",
            "title": "License Plate State",
            "default": "CA",
            "maxLength": 2,
            "minLength": 2
          },
          "license": {
            "type": "string",
            "title": "License Plate Number"
          },
          "passengers": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "title": "Passengers"
          }
        }
      },
      "title": "Registration: Vehicles"
    }
  },
  "checked_in": {
    "ui": {
      "ui:enumNames": {
        "false": "No",
        "true": "Yes"
      }
    },
    "data": {
      "type": "boolean",
      "title": "Registration: Checked-In",
      "default": false
    }
  },
  "guardian_name": {
    "ui": {},
    "data": {
      "type": "string",
      "title": "Guardian name"
    }
  },
  "crew_exception": {
    "ui": {},
    "data": {
      "type": "string",
      "title": "Crew Exception/Title",
      "description": "Enter 'Guest' if not actually on crew, and 'Manager of <Crewname>' if manager of a crew"
    }
  },
  "position": {
    "ui": {
      "ui:help": "Set by the Lark Camp admin tool; changes here are overwritten."
    },
    "data": {
      "type": "string",
      "title": "Position"
    }
  },
  "free_badge": {
    "ui": {
      "ui:enumNames": {
        "false": "No",
        "true": "Yes"
      }
    },
    "data": {
      "type": "boolean",
      "title": "Free Badge",
      "description": "If checked, will not charge this camper for a badge",
      "default": false
    }
  },
  "parking_passes_purchased_at_camp": {
    "ui": {},
    "data": {
      "type": "integer",
      "title": "Parking passes purchased at camp",
      "minimum": 0
    }
  },
  "food_trade_only": {
    "ui": {
      "ui:enumNames": {
        "false": "No",
        "true": "Yes"
      }
    },
    "data": {
      "type": "boolean",
      "title": "Food trade only",
      "default": false
    }
  },
  "precamp_meals_comp": {
    "ui": {},
    "data": {
      "type": "string",
      "title": "Comped pre-camp meals",
      "enum": [
        "All meals",
        "Dinner only",
        "None"
      ],
      "default": "None"
    }
  },
  "early_meal_form_completed": {
    "ui": {
      "ui:enumNames": {
        "false": "No",
        "true": "Yes"
      }
    },
    "data": {
      "type": "boolean",
      "title": "Early Meal Form Completed",
      "description": "The camper has filled in the pre-camp meals sign-up form",
      "default": false
    }
  },
  "instructor_meal_rate": {
    "ui": {
      "ui:enumNames": {
        "false": "No",
        "true": "Yes"
      }
    },
    "data": {
      "type": "boolean",
      "title": "Instructor meal rate",
      "default": false
    }
  },
  "meal_assignment_dinner": {
    "ui": {
      "ui:placeholder": "Choose an option"
    },
    "data": {
      "enum": [
        "Camp 1",
        "Camp 2"
      ],
      "type": "string",
      "title": "Meals: Dinner in",
      "description": "If camper is not eating meals in the camp where they're staying"
    }
  },
  "early_arrival_duties": {
    "ui": {
      "ui:widget": "textarea"
    },
    "data": {
      "type": "string",
      "title": "Early Arrival Duties",
      "description": "What this camper will do on arriving early, e.g. registration desk or setup. Leave blank if none."
    }
  },
  "guardian_forms_received": {
    "ui": {
      "ui:enumNames": {
        "false": "No",
        "true": "Yes"
      }
    },
    "data": {
      "type": "boolean",
      "title": "Guardian forms received",
      "default": false
    }
  },
  "guardian_forms_required": {
    "ui": {
      "ui:enumNames": {
        "false": "No",
        "true": "Yes"
      }
    },
    "data": {
      "type": "boolean",
      "title": "Guardian forms required",
      "default": false
    }
  },
  "meal_assignment_breakfast": {
    "ui": {
      "ui:placeholder": "Choose an option"
    },
    "data": {
      "enum": [
        "Camp 1",
        "Camp 2"
      ],
      "type": "string",
      "title": "Meals: Breakfast in",
      "description": "If camper is not eating meals in the camp where they're staying"
    }
  }
};
