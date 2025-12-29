/**
 * TextField - Form text input field
 * 
 * Integrates with react-hook-form
 */

"use client";

import * as React from "react";
import { useFormContext, Controller } from "react-hook-form";
import { Input } from "../input";
import { Label } from "../label";
import { FormField } from "./form";
import { cn } from "../../lib/utils";

export interface TextFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "name"> {
  name: string;
  label?: string;
  description?: string;
  required?: boolean;
}

const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(
  ({ name, label, description, required, className, ...props }, ref) => {
    const {
      control,
      formState: { errors },
    } = useFormContext();

    const error = errors[name]?.message as string | undefined;

    return (
      <FormField
        name={name}
        label={label}
        description={description}
        error={error}
        required={required}
      >
        <Controller
          name={name}
          control={control}
          render={({ field }) => (
            <Input
              {...field}
              {...props}
              ref={ref}
              className={cn(error && "border-error-500", className)}
              aria-invalid={error ? "true" : "false"}
              aria-describedby={error ? `${name}-error` : undefined}
            />
          )}
        />
      </FormField>
    );
  }
);
TextField.displayName = "TextField";

export { TextField };

