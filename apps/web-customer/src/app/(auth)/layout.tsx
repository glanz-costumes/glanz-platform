/**
 * Auth Layout - No header/footer for login and signup pages
 */

export default function AuthLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return <div className="min-h-screen">{children}</div>;
}
