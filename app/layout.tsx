export const metadata = {
  title: "ValuBakery API",
  description: "Backend de ValuBakery. El cliente es la app nativa.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
