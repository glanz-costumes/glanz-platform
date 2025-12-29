/**
 * SelectField - Form select field
 * 
 * Integrates with react-hook-form
 */

"use client";

import * as React from "react";
import { useFormContext, Controller } from "react-hook-form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../select";
import { FormField } from "./form";
import { cn } from "../../lib/utils";

export interface SelectFieldOption {
  value: string;
  label: string;
}

export interface SelectFieldProps {
  name: string;
  label?: string;
  description?: string;
  required?: boolean;
  placeholder?: string;
  options: SelectFieldOption[];
  disabled?: boolean;
}

const SelectField = React.forwardRef<
  React.ElementRef<typeof SelectTrigger>,
  SelectFieldProps
>(({ name, label, description, required, placeholder, options, disabled }, ref) => {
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
          <Select
            onValueChange={field.onChange}
            value={field.value}
            disabled={disabled}
          >
            <SelectTrigger
              ref={ref}
              className={cn(error && "border-error-500")}
              aria-invalid={error ? "true" : "false"}
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
    </FormField>
  );
});
SelectField.displayName = "SelectField";

export { SelectField };

