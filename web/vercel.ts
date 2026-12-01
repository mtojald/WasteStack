const apiOrigin = process.env.WASTESTACK_API_ORIGIN?.trim();

export const config = {
  framework: 'vite',
  outputDirectory: 'dist',
  rewrites: [
    ...(apiOrigin ? [{
      source: '/api/:path*',
      destination: new URL('/api/:path*', apiOrigin).href,
    }] : []),
    { source: '/entrar', destination: '/index.html' },
    { source: '/destino', destination: '/index.html' },
    { source: '/recife/destino.html', destination: '/index.html' },
  ],
};
