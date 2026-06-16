/**
 * Shell del documento HTML (solo web). expo-router lo usa para envolver cada
 * página en el export estático y en dev. Acá cargamos las fuentes "Dulce v2"
 * desde Google Fonts — en nativo esto no aplica (las fuentes se embeben con el
 * config-plugin de expo-font).
 */
import { ScrollViewStyleReset } from 'expo-router/html';
import { type PropsWithChildren } from 'react';

const GOOGLE_FONTS =
  'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Hanken+Grotesk:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={GOOGLE_FONTS} rel="stylesheet" />
        {/* Evita el flash de fondo blanco antes de que cargue el contenido. */}
        <style dangerouslySetInnerHTML={{ __html: `body{background-color:#FBF7F9;}` }} />
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
