const root = '/products/camp';
const zhRoot = `${root}/zh`;
const indexes = new Map([
  [root, '/index.html'],
  [`${root}/guide`, '/guide/index.html'],
  [zhRoot, '/zh/index.html'],
  [`${zhRoot}/guide`, '/zh/guide/index.html'],
]);

function defaultLanguage(request) {
  const saved = request.headers.get('Cookie')?.match(/(?:^|;\s*)camp_lang=(en|zh)(?:;|$)/);
  return saved?.[1] ?? (request.cf?.country === 'CN' ? 'zh' : 'en');
}

async function servePage(request, env, selection) {
  const asset = await env.ASSETS.fetch(request);
  const response = new Response(asset.body, asset);
  response.headers.set('Cache-Control', 'private, no-store');
  if (selection && request.method === 'GET' && asset.ok) {
    response.headers.append('Set-Cookie',
      `camp_lang=${selection}; Path=${root}; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax`);
  }
  return response;
}

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== root && !url.pathname.startsWith(`${root}/`)) {
      return fetch(request);
    }
    const directory = url.pathname.replace(/\/(?:index\.html)?$/, '');
    const index = indexes.get(directory);
    const isPage = index !== undefined && (request.method === 'GET' || request.method === 'HEAD');
    const lang = url.searchParams.get('lang');
    const selection = lang === 'en' || lang === 'zh' ? lang : null;
    if (isPage) {
      const isChinese = index.startsWith('/zh/');
      const language = selection ?? (isChinese ? 'zh' : defaultLanguage(request));
      if (isChinese !== (language === 'zh')) {
        url.protocol = 'https:';
        url.pathname = isChinese
          ? `${root}${directory.slice(zhRoot.length)}/`
          : `${zhRoot}${directory.slice(root.length)}/`;
        return new Response(null, {
          status: 302,
          headers: { Location: url.href, 'Cache-Control': 'private, no-store' },
        });
      }
    }

    const canonicalize = index !== undefined && url.pathname !== `${directory}/`;
    if (canonicalize || url.protocol === 'http:') {
      url.protocol = 'https:';
      if (canonicalize) url.pathname = `${directory}/`;
      return Response.redirect(url, 308);
    }

    url.pathname = index ?? url.pathname.slice(root.length);
    const assetRequest = new Request(url, request);
    return isPage ? servePage(assetRequest, env, selection) : env.ASSETS.fetch(assetRequest);
  },
};
