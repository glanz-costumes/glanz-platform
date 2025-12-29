/**
 * DetailPage Pattern - Pattern C
 * 
 * Detail page with tabs
 * Used for: Vendor detail, Order detail, Product detail
 */

import * as React from "react";
import { PageHeader, PageHeaderProps } from "../foundations/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "../card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../tabs";
import { cn } from "../../lib/utils";

export interface DetailPageTab {
  value: string;
  label: string;
  content: React.ReactNode;
}

export interface DetailPageProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  description?: string;
  breadcrumbs?: PageHeaderProps["breadcrumbs"];
  actions?: PageHeaderProps["action"];
  summary?: Array<{
    label: string;
    value: React.ReactNode;
  }>;
  tabs?: DetailPageTab[];
  defaultTab?: string;
  children?: React.ReactNode;
}

const DetailPage = React.forwardRef<HTMLDivElement, DetailPageProps>(
  (
    {
      title,
      description,
      breadcrumbs,
      actions,
      summary,
      tabs,
      defaultTab,
      children,
      className,
      ...props
    },
    ref
  ) => {
    return (
      <div ref={ref} className={cn("space-y-6", className)} {...props}>
        <PageHeader
          title={title}
          description={description}
          action={actions}
          breadcrumbs={breadcrumbs}
        />

        {summary && summary.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {summary.map((item, index) => (
              <Card key={index}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">
                    {item.label}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{item.value}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {tabs && tabs.length > 0 ? (
          <Tabs defaultValue={defaultTab || tabs[0]?.value} className="space-y-4">
            <TabsList>
              {tabs.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {tabs.map((tab) => (
              <TabsContent key={tab.value} value={tab.value}>
                {tab.content}
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          children
        )}
      </div>
    );
  }
);
DetailPage.displayName = "DetailPage";

export { DetailPage };

