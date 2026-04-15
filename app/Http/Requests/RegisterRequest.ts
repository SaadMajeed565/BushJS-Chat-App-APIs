import { FormRequest } from 'bushjs';

export class RegisterRequest extends FormRequest {
  protected rules(): Record<string, string[]> {
    return {
      name: ['required'],
      email: ['required', 'email'],
      password: ['required', 'min', 'confirmed'],
    };
  }

  protected messages(): Record<string, string> {
    return {
      'name.required': 'Name is required',
      'email.required': 'Email is required',
      'email.email': 'Email must be valid',
      'password.required': 'Password is required',
      'password.min': 'Password must be at least 8 characters',
      'password.confirmed': 'Password confirmation does not match',
    };
  }
}