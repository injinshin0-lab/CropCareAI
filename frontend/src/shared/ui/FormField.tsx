import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';

const fieldClassName =
  'w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100';

type FormInputProps = InputHTMLAttributes<HTMLInputElement>;

export function FormInput(props: FormInputProps) {
  return <input className={fieldClassName} {...props} />;
}

type FormTextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export function FormTextArea(props: FormTextAreaProps) {
  return <textarea className={`${fieldClassName} min-h-40`} {...props} />;
}
