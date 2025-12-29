/**
 * FileUpload - Image/file upload component with preview
 * 
 * Used for product images, vendor logos, etc.
 */

"use client";

import * as React from "react";
import { useRef, useState } from "react";
import { Button } from "../button";
import { cn } from "../../lib/utils";
import { Upload, X, Image as ImageIcon } from "lucide-react";

export interface FileUploadProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "onChange" | "value"> {
  label?: string;
  description?: string;
  accept?: string;
  maxFiles?: number;
  value?: File[];
  onChange?: (files: File[]) => void;
  preview?: boolean;
  onRemove?: (index: number) => void;
}

const FileUpload = React.forwardRef<HTMLInputElement, FileUploadProps>(
  (
    {
      label,
      description,
      accept = "image/*",
      maxFiles = 1,
      value = [],
      onChange,
      preview = true,
      onRemove,
      className,
      ...props
    },
    ref
  ) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [previews, setPreviews] = useState<string[]>([]);

    React.useImperativeHandle(ref, () => inputRef.current!);

    React.useEffect(() => {
      if (value.length > 0 && preview) {
        const newPreviews = value.map((file) => URL.createObjectURL(file));
        setPreviews(newPreviews);
        return () => {
          newPreviews.forEach((url) => URL.revokeObjectURL(url));
        };
      } else {
        setPreviews([]);
      }
    }, [value, preview]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      if (files.length > 0) {
        const newFiles = maxFiles === 1 ? [files[0]] : [...value, ...files].slice(0, maxFiles);
        onChange?.(newFiles);
      }
    };

    const handleRemove = (index: number) => {
      if (onRemove) {
        onRemove(index);
      } else {
        const newFiles = value.filter((_, i) => i !== index);
        onChange?.(newFiles);
      }
    };

    return (
      <div className={cn("space-y-2", className)}>
        {label && (
          <label className="text-sm font-medium text-gray-700">{label}</label>
        )}
        {description && (
          <p className="text-xs text-gray-500">{description}</p>
        )}

        <div className="space-y-4">
          {preview && previews.length > 0 && (
            <div className="flex flex-wrap gap-4">
              {previews.map((previewUrl, index) => (
                <div
                  key={index}
                  className="relative h-32 w-32 rounded-lg border border-gray-200 overflow-hidden"
                >
                  <img
                    src={previewUrl}
                    alt={`Preview ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemove(index)}
                    className="absolute top-2 right-2 rounded-full bg-error-600 p-1 text-white hover:bg-error-700"
                    aria-label="Remove image"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {value.length < maxFiles && (
            <div>
              <input
                ref={inputRef}
                type="file"
                accept={accept}
                onChange={handleFileChange}
                className="hidden"
                {...props}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => inputRef.current?.click()}
              >
                <Upload className="mr-2 h-4 w-4" />
                {value.length === 0 ? "Upload" : "Add more"}
              </Button>
            </div>
          )}

          {value.length > 0 && (
            <div className="text-sm text-gray-500">
              {value.length} file{value.length > 1 ? "s" : ""} selected
            </div>
          )}
        </div>
      </div>
    );
  }
);
FileUpload.displayName = "FileUpload";

export { FileUpload };

