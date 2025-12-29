/**
 * EmptyOnboarding Pattern - Pattern 6
 * 
 * Empty onboarding pattern: "no products yet" with CTA
 * Used for: First-time vendor setup, empty product list, empty order list
 */

import * as React from "react";
import { EmptyState } from "../foundations/empty-state";
import { Button } from "../button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../card";
import { LucideIcon } from "lucide-react";

export interface EmptyOnboardingStep {
  icon?: LucideIcon;
  title: string;
  description: string;
}

export interface EmptyOnboardingProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  primaryAction: {
    label: string;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  steps?: EmptyOnboardingStep[];
  helpText?: string;
}

export function EmptyOnboarding({
  icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  steps,
  helpText,
}: EmptyOnboardingProps) {
  return (
    <div className="max-w-2xl mx-auto py-12 px-4">
      <EmptyState
        icon={icon}
        title={title}
        description={description}
        action={primaryAction}
      />

      {steps && steps.length > 0 && (
        <div className="mt-12 space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 text-center">
            Getting Started
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            {steps.map((step, index) => (
              <Card key={index}>
                <CardHeader>
                  {step.icon && (
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50">
                      <step.icon className="h-5 w-5 text-primary-600" />
                    </div>
                  )}
                  <CardTitle className="text-base">{step.title}</CardTitle>
                  <CardDescription className="text-sm">
                    {step.description}
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      )}

      {secondaryAction && (
        <div className="mt-6 text-center">
          <Button variant="outline" onClick={secondaryAction.onClick}>
            {secondaryAction.label}
          </Button>
        </div>
      )}

      {helpText && (
        <p className="mt-6 text-center text-sm text-gray-500">{helpText}</p>
      )}
    </div>
  );
}

