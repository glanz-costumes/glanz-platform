/**
 * FormPage Pattern - Pattern B
 * 
 * Create/Edit form with sticky header
 * Used for: Vendor create/edit, Product add/edit
 */

import * as React from "react";
import { Button } from "../button";
import { Form, FormProps } from "../forms/form";
import { Section } from "../foundations/section";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../dialog";
import { cn } from "../../lib/utils";
import { ArrowLeft, Save } from "lucide-react";
import { z } from "zod";

export interface FormPageProps<T extends z.ZodType<any, any, any>> {
  schema: FormProps<T>["schema"];
  defaultValues?: FormProps<T>["defaultValues"];
  onSubmit: FormProps<T>["onSubmit"];
  title: string;
  description?: string;
  backHref?: string;
  sections?: Array<{
    title?: string;
    description?: string;
    children: React.ReactNode;
  }>;
  children: (methods: Parameters<FormProps<T>["children"]>[0]) => React.ReactNode;
  saveLabel?: string;
  saveAsDraftLabel?: string;
  onSaveAsDraft?: () => void;
  showDirtyWarning?: boolean;
}

function FormPage<T extends z.ZodType<any, any, any>>({
  title,
  description,
  backHref,
  sections,
  saveLabel = "Save",
  saveAsDraftLabel = "Save as Draft",
  onSaveAsDraft,
  showDirtyWarning = false,
  children,
  schema,
  defaultValues,
  onSubmit,
}: FormPageProps<T>) {
  const [showDirtyDialog, setShowDirtyDialog] = React.useState(false);
  const [isDirty, setIsDirty] = React.useState(false);

  const handleBack = () => {
    if (isDirty && showDirtyWarning) {
      setShowDirtyDialog(true);
    } else if (backHref) {
      window.location.href = backHref;
    } else {
      window.history.back();
    }
  };

  return (
    <div className="space-y-6">
      <div className="sticky top-0 z-40 border-b border-gray-200 bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleBack}
              aria-label="Go back"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
              {description && (
                <p className="text-sm text-gray-500">{description}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onSaveAsDraft && (
              <Button variant="outline" onClick={onSaveAsDraft}>
                {saveAsDraftLabel}
              </Button>
            )}
            <Button type="submit" form="form-page-form">
              <Save className="mr-2 h-4 w-4" />
              {saveLabel}
            </Button>
          </div>
        </div>
      </div>

      <Form schema={schema} defaultValues={defaultValues} onSubmit={onSubmit}>
        {(methods) => {
          // Track dirty state
          React.useEffect(() => {
            const subscription = methods.watch(() => {
              setIsDirty(methods.formState.isDirty);
            });
            return () => subscription.unsubscribe();
          }, [methods]);

          return (
            <form id="form-page-form" onSubmit={methods.handleSubmit(onSubmit)}>
              <div className="space-y-8">
                {sections ? (
                  sections.map((section, index) => (
                    <Section
                      key={index}
                      title={section.title}
                      description={section.description}
                    >
                      {section.children}
                    </Section>
                  ))
                ) : (
                  <div className="space-y-6">{children(methods)}</div>
                )}
              </div>
            </form>
          );
        }}
      </Form>

      <Dialog open={showDirtyDialog} onOpenChange={setShowDirtyDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Unsaved Changes</DialogTitle>
            <DialogDescription>
              You have unsaved changes. Are you sure you want to leave?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDirtyDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setShowDirtyDialog(false);
                if (backHref) {
                  window.location.href = backHref;
                } else {
                  window.history.back();
                }
              }}
            >
              Leave
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export { FormPage };

