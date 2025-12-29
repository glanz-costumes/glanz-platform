/**
 * ListPage Pattern - Pattern A
 * 
 * List + Filters + Actions
 * Used for: Vendors, Products, Orders, Categories
 */

import * as React from "react";
import { PageHeader, PageHeaderProps } from "../foundations/page-header";
import { Toolbar, ToolbarProps } from "../foundations/toolbar";
import { DataTable, DataTableProps } from "../data/data-table";
import { EmptyState } from "../foundations/empty-state";
import { ErrorState } from "../foundations/error-state";
import { LoadingSkeleton } from "../foundations/loading-skeleton";
import { cn } from "../../lib/utils";

export interface ListPageProps<T extends Record<string, any>>
  extends React.HTMLAttributes<HTMLDivElement> {
  // Page header
  title: string;
  description?: string;
  headerAction?: PageHeaderProps["action"];
  breadcrumbs?: PageHeaderProps["breadcrumbs"];

  // Toolbar
  search?: ToolbarProps["search"];
  filters?: ToolbarProps["filters"];
  toolbarActions?: ToolbarProps["actions"];
  bulkActions?: ToolbarProps["bulkActions"];

  // Table
  columns: DataTableProps<T>["columns"];
  data: T[];
  isLoading?: boolean;
  error?: string;
  onRetry?: () => void;
  pagination?: DataTableProps<T>["pagination"];
  rowActions?: DataTableProps<T>["rowActions"];
  onRowClick?: DataTableProps<T>["onRowClick"];
  emptyMessage?: string;
  emptyAction?: {
    label: string;
    onClick: () => void;
  };
}

function ListPage<T extends Record<string, any>>({
  title,
  description,
  headerAction,
  breadcrumbs,
  search,
  filters,
  toolbarActions,
  bulkActions,
  columns,
  data,
  isLoading = false,
  error,
  onRetry,
  pagination,
  rowActions,
  onRowClick,
  emptyMessage = "No items found",
  emptyAction,
  className,
  ...props
}: ListPageProps<T>) {
  return (
    <div className={cn("space-y-6", className)} {...props}>
      <PageHeader
        title={title}
        description={description}
        action={headerAction}
        breadcrumbs={breadcrumbs}
      />

      {(search || filters || toolbarActions || bulkActions) && (
        <Toolbar
          search={search}
          filters={filters}
          actions={toolbarActions}
          bulkActions={bulkActions}
        />
      )}

      {error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : isLoading ? (
        <LoadingSkeleton variant="table" />
      ) : data.length === 0 ? (
        <EmptyState
          title={emptyMessage}
          description="Get started by creating a new item"
          action={emptyAction}
        />
      ) : (
        <DataTable
          columns={columns}
          data={data}
          pagination={pagination}
          rowActions={rowActions}
          onRowClick={onRowClick}
        />
      )}
    </div>
  );
}

export { ListPage };

