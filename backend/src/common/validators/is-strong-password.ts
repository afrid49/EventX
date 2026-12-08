
import {
  registerDecorator,
  ValidationOptions,
} from 'class-validator';

export function IsStrongPassword(
  options: ValidationOptions = {},
) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isStrongPassword',
      target: object.constructor,
      propertyName,
      options,
      validator: {
        validate(value: unknown) {
          if (typeof value !== 'string') {
            return false;
          }

          return (
            value.length >= 6 &&
            value.length <= 128 &&
            /[A-Z]/.test(value) &&
            /[0-9]/.test(value)
          );
        },

        defaultMessage() {
          return 'Password must be 6–128 characters and contain at least one uppercase letter and one number';
        },
      },
    });
  };
}
