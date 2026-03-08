/**
 * Members Layout
 * Forces dynamic rendering to prevent static generation errors
 */

export const dynamic = 'force-dynamic';

export default function MembersLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
