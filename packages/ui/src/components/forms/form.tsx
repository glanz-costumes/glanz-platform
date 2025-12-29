/**
 * Form - Form wrapper with react-hook-form integration
 * 
 * Provides form context and validation with zod
 */

"use client";

import * as React from "react";
import { useForm, UseFormReturn, FormProvider as RHFFormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { cn } from "../../lib/utils";

export interface FormProps<T extends z.ZodType<any, any, any>> {
  schema: T;
  defaultValues?: z.infer<T>;
  onSubmit: (data: z.infer<T>) => void | Promise<void>;
  children: (methods: UseFormReturn<z.infer<T>>) => React.ReactNode;
  className?: string;
}

function Form<T extends z.ZodType<any, any, any>>({
  schema,
  defaultValues,
  onSubmit,
  children,
  className,
}: FormProps<T>) {
  const methods = useForm<z.infer<T>>({
    resolver: zodResolver(schema as any),
    defaultValues,
  });

  const handleSubmit = methods.handleSubmit(async (data) => {
    await onSubmit(data);
  });

  return (
    <RHFFormProvider {...methods}>
      <form
        onSubmit={handleSubmit}
        className={cn("space-y-6", className)}
      >
        {children(methods)}
      </form>
    </RHFFormProvider>
  );
}

export interface FormFieldProps extends React.HTMLAttributes<HTMLDivElement> {
  name: string;
  label?: string;
  description?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}

const FormField = React.forwardRef<HTMLDivElement, FormFieldProps>(
  ({ className, name, label, description, error, required, children, ...props }, ref) => {
    return (
      <div ref={ref} className={cn("space-y-2", className)} {...props}>
        {label && (
          <label
            htmlFor={name}
            className="text-sm font-medium text-gray-700"
          >
            {label}
            {required && <span className="text-error-600 ml-1">*</span>}
          </label>
        )}
        {description && (
          <p className="text-xs text-gray-500">{description}</p>
        )}
        {children}
        {error && (
          <p className="text-xs text-error-600" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }
);
FormField.displayName = "FormField";

export interface FormFieldContextValue {
  name: string;
}

const FormFieldContext = React.createContext<FormFieldContextValue | null>(null);

export { Form, FormField, FormFieldContext };

