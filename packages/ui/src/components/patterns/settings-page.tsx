/**
 * SettingsPage Pattern - Pattern 7
 * 
 * Settings page pattern: grouped toggles + safe defaults
 * Used for: Vendor settings, admin settings, user preferences
 */

import * as React from "react";
import { PageHeader } from "../foundations/page-header";
import { Section } from "../foundations/section";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../card";
import { Separator } from "../separator";
import { Button } from "../button";
import { cn } from "../../lib/utils";

export interface SettingsGroup {
  title: string;
  description?: string;
  items: SettingsItem[];
}

export interface SettingsItem {
  id: string;
  label: string;
  description?: string;
  type: "toggle" | "select" | "text" | "textarea";
  value: any;
  onChange: (value: any) => void;
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
  disabled?: boolean;
  warning?: string;
}

export interface SettingsPageProps {
  title: string;
  description?: string;
  groups: SettingsGroup[];
  onSave?: () => void;
  onReset?: () => void;
  saveLabel?: string;
  resetLabel?: string;
  isDirty?: boolean;
}

export function SettingsPage({
  title,
  description,
  groups,
  onSave,
  onReset,
  saveLabel = "Save Changes",
  resetLabel = "Reset to Defaults",
  isDirty = false,
}: SettingsPageProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        action={
          onSave
            ? {
                label: saveLabel,
                onClick: onSave,
                variant: isDirty ? "default" : "outline",
              }
            : undefined
        }
      />

      <div className="space-y-8">
        {groups.map((group, groupIndex) => (
          <Section
            key={groupIndex}
            title={group.title}
            description={group.description}
          >
            <Card>
              <CardContent className="p-6">
                <div className="space-y-6">
                  {group.items.map((item, itemIndex) => (
                    <div key={item.id}>
                      {itemIndex > 0 && <Separator className="my-6" />}
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 space-y-1">
                          <label
                            htmlFor={item.id}
                            className="text-sm font-medium text-gray-900"
                          >
                            {item.label}
                          </label>
                          {item.description && (
                            <p className="text-sm text-gray-500">
                              {item.description}
                            </p>
                          )}
                          {item.warning && (
                            <p className="text-sm text-warning-600">
                              {item.warning}
                            </p>
                          )}
                        </div>
                        <div className="flex-shrink-0">
                          {item.type === "toggle" && (
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                id={item.id}
                                checked={item.value}
                                onChange={(e) => item.onChange(e.target.checked)}
                                disabled={item.disabled}
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                            </label>
                          )}
                          {item.type === "select" && item.options && (
                            <select
                              id={item.id}
                              value={item.value}
                              onChange={(e) => item.onChange(e.target.value)}
                              disabled={item.disabled}
                              className="rounded-md border border-gray-300 px-3 py-2 text-sm"
                            >
                              {item.options.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          )}
                          {(item.type === "text" || item.type === "textarea") && (
                            <div className="w-64">
                              {item.type === "textarea" ? (
                                <textarea
                                  id={item.id}
                                  value={item.value}
                                  onChange={(e) => item.onChange(e.target.value)}
                                  placeholder={item.placeholder}
                                  disabled={item.disabled}
                                  rows={3}
                                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                />
                              ) : (
                                <input
                                  type="text"
                                  id={item.id}
                                  value={item.value}
                                  onChange={(e) => item.onChange(e.target.value)}
                                  placeholder={item.placeholder}
                                  disabled={item.disabled}
                                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                                />
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </Section>
        ))}
      </div>

      {onReset && (
        <div className="flex justify-end">
          <Button variant="outline" onClick={onReset}>
            {resetLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

