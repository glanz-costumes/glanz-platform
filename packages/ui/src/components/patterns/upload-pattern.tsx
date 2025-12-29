/**
 * UploadPattern - Pattern 5
 * 
 * Upload pattern: preview + replace + remove + limits
 * Used for: Product images, vendor logos, document uploads
 */

import * as React from "react";
import { FileUpload } from "../data/file-upload";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../card";
import { Button } from "../button";
import { X, Upload as UploadIcon } from "lucide-react";
import { cn } from "../../lib/utils";

export interface UploadPatternProps {
  label?: string;
  description?: string;
  accept?: string;
  maxFiles?: number;
  maxSizeMB?: number;
  value?: File[];
  onChange?: (files: File[]) => void;
  previews?: string[];
  onRemove?: (index: number) => void;
  onReplace?: (index: number, file: File) => void;
  error?: string;
  required?: boolean;
}

export function UploadPattern({
  label = "Upload Files",
  description,
  accept = "image/*",
  maxFiles = 1,
  maxSizeMB = 5,
  value = [],
  onChange,
  previews = [],
  onRemove,
  onReplace,
  error,
  required,
}: UploadPatternProps) {
  const [localPreviews, setLocalPreviews] = React.useState<string[]>([]);

  React.useEffect(() => {
    if (value.length > 0) {
      const newPreviews = value.map((file) => URL.createObjectURL(file));
      setLocalPreviews(newPreviews);
      return () => {
        newPreviews.forEach((url) => URL.revokeObjectURL(url));
      };
    } else {
      setLocalPreviews([]);
    }
  }, [value]);

  const displayPreviews = previews.length > 0 ? previews : localPreviews;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      const validFiles = files.filter((file) => {
        const sizeMB = file.size / (1024 * 1024);
        return sizeMB <= maxSizeMB;
      });

      if (validFiles.length !== files.length) {
        // Show error for files that are too large
        alert(`Some files exceed the maximum size of ${maxSizeMB}MB`);
      }

      const newFiles = maxFiles === 1 ? [validFiles[0]] : [...value, ...validFiles].slice(0, maxFiles);
      onChange?.(newFiles);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-medium text-gray-700">
          {label}
          {required && <span className="text-error-600 ml-1">*</span>}
        </label>
        {description && (
          <p className="text-xs text-gray-500 mt-1">{description}</p>
        )}
        <p className="text-xs text-gray-500 mt-1">
          Max {maxFiles} file{maxFiles > 1 ? "s" : ""}, {maxSizeMB}MB each
        </p>
      </div>

      {displayPreviews.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {displayPreviews.map((preview, index) => (
            <Card key={index} className="relative">
              <CardContent className="p-0">
                <div className="relative aspect-square">
                  <img
                    src={preview}
                    alt={`Preview ${index + 1}`}
                    className="h-full w-full object-cover rounded-t-lg"
                  />
                  <div className="absolute top-2 right-2 flex gap-1">
                    {onReplace && (
                      <label className="cursor-pointer">
                        <input
                          type="file"
                          accept={accept}
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              onReplace(index, file);
                            }
                          }}
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="secondary"
                          className="h-8 w-8"
                        >
                          <UploadIcon className="h-4 w-4" />
                        </Button>
                      </label>
                    )}
                    {(onRemove || onChange) && (
                      <Button
                        type="button"
                        size="icon"
                        variant="destructive"
                        className="h-8 w-8"
                        onClick={() => {
                          if (onRemove) {
                            onRemove(index);
                          } else if (onChange) {
                            const newFiles = value.filter((_, i) => i !== index);
                            onChange(newFiles);
                          }
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {value.length < maxFiles && (
        <div>
          <input
            type="file"
            accept={accept}
            multiple={maxFiles > 1}
            onChange={handleFileChange}
            className="hidden"
            id="upload-pattern-input"
          />
          <label htmlFor="upload-pattern-input">
            <Button type="button" variant="outline" asChild>
              <span>
                <UploadIcon className="mr-2 h-4 w-4" />
                {value.length === 0 ? "Upload" : `Add ${maxFiles - value.length} more`}
              </span>
            </Button>
          </label>
        </div>
      )}

      {error && (
        <p className="text-xs text-error-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

