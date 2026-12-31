// Respuestas HTTP reutilizables para páginas server-rendered.

/**
 * 404 real (status 404, no redirect) con una página mínima.
 * Evita cadenas 302 -> /404 que GSC reporta como redirección en lugar de 404.
 */
export function notFoundResponse(message = 'La página que buscas no existe o fue movida.'): Response {
  const html = `<!DOCTYPE html>
<html lang="es-AR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, follow" />
  <title>Página no encontrada | Lanús Computación</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f5f5f5;color:#333;font-family:system-ui,-apple-system,sans-serif}
    .box{max-width:30rem;padding:2rem;text-align:center;background:#fff;border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.1)}
    h1{font-size:1.35rem;margin:0 0 .75rem}
    p{color:#666;line-height:1.5;margin:0 0 1.25rem}
    a{display:inline-block;background:#FFE600;color:#333;font-weight:600;text-decoration:none;padding:.65rem 1.25rem;border-radius:6px}
  </style>
</head>
<body>
  <main class="box">
    <h1>Página no encontrada</h1>
    <p>${message}</p>
    <a href="/">Volver al inicio</a>
  </main>
</body>
</html>`;
  return new Response(html, {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
