# Forms

FletBox has no `Form` widget on purpose: a form is a column of fields, one
handler and one decision about when to validate. The pieces are the field
widgets, and each one already owns its own validity.

## One field

```javascript
import { Input, Button, colors } from "flet-box";

const email = Input({
  label: "Email",
  placeholder: "tu@ejemplo.com",
  type: "email",
  required: true,
  validation: "email",
  onValidated: (valid, message) => console.log(valid, message),
});

const send = Button({
  text: "Enviar",
  onPress: () => {
    const verdict = email.validate(); // { valid, message }
    if (verdict.valid) submit(email.getValue());
  },
});
```

`Input` validates on every keystroke and on blur and paints its own message
(`showValidationMessage`), so a form rarely needs a second error display. The
modes are `none`, `letters`, `numbers`, `email`, `alphanumeric`, `safe` and
`custom` (with `customPattern`). It also has `isValid()`, `reset()`,
`focus()` and `blur()`, and `_input` is the native field.

Multiline text is `TextArea`; a number with steppers is `NumberInput`; a list
of short values is `TagInput`.

## One choice

```javascript
import { RadioGroup, CheckboxGroup } from "flet-box";

const plan = RadioGroup({
  label: "Plan",
  items: [{ value: "free", label: "Gratis" }, { value: "pro", label: "Pro" }],
  value: "free",
  onChange: (value) => console.log(value),
});

const extras = CheckboxGroup({
  label: "Extras",
  items: ["Pan", "Queso", "Tomate"],
  onChange: (values) => console.log(values),
});
```

Both report the whole value, not the item that moved: `RadioGroup` one value,
`CheckboxGroup` the list in item order. `setValue()` on either is silent (it
moves the control without calling back), which is what loading a saved form
needs.

## Submitting

```javascript
const submit = Button({
  text: "Guardar",
  loading: false,
  onPress: async (event) => {
    const fields = [name, email, plan, extras];
    const invalid = fields.filter((field) => field.validate && !field.validate().valid);
    if (invalid.length) {
      invalid[0].focus?.();
      return;
    }
    event && (event.currentTarget.disabled = true);
    try {
      await save({ name: name.getValue(), email: email.getValue(), plan: plan.getValue(), extras: extras.getValue() });
    } finally {
      event && (event.currentTarget.disabled = false);
    }
  },
});
```

A button that is working is a button with `loading: true` (the label stays as
the accessible name, a ring turns and it cannot be pressed twice), not a
disabled button with no explanation.

## The rules that survive a review

- Every field has a visible `label`; a placeholder is a format hint, never a
  substitute.
- Validate on submit *and* on blur: the first tells the reader what is wrong
  with what they meant to send, the second while they can still fix it.
- Errors are text next to the field, in `colors.dangerStrong`, not a red border
  alone.
- Ask for one thing per field, and keep the submit action first in reading
  order.
