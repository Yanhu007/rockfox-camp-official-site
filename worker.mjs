const root = '/products/camp';

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== root && !url.pathname.startsWith(`${root}/`)) {
      return fetch(request);
    }
    if (url.pathname === root || url.protocol === 'http:') {
      url.protocol = 'https:';
      if (url.pathname === root) url.pathname = `${root}/`;
      return Response.redirect(url, 308);
    }

    url.pathname = url.pathname.slice(root.length);
    if (url.pathname === '/') url.pathname = '/index.html';
    return env.ASSETS.fetch(new Request(url, request));
  },
};
