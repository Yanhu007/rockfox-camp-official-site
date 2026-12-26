const root = '/products/camp';
const indexes = new Map([
  [root, '/index.html'],
  [`${root}/guide`, '/guide/index.html'],
  [`${root}/zh`, '/zh/index.html'],
  [`${root}/zh/guide`, '/zh/guide/index.html'],
]);

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== root && !url.pathname.startsWith(`${root}/`)) {
      return fetch(request);
    }
    const directory = url.pathname.replace(/\/(?:index\.html)?$/, '');
    const index = indexes.get(directory);
    const canonicalize = index !== undefined && url.pathname !== `${directory}/`;
    if (canonicalize || url.protocol === 'http:') {
      url.protocol = 'https:';
      if (canonicalize) url.pathname = `${directory}/`;
      return Response.redirect(url, 308);
    }

    url.pathname = index ?? url.pathname.slice(root.length);
    return env.ASSETS.fetch(new Request(url, request));
  },
};
