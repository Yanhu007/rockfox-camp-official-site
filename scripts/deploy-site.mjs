import { spawnSync } from 'node:child_process';

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const key = 'CLOUDFLARE_API_TOKEN';

export async function loadDeployToken(env = process.env, request = fetch) {
  const { INFISICAL_SITE_PROJECT_ID: projectId, INFISICAL_SITE_IDENTITY_ID: identityId,
    INFISICAL_REGION: region = 'us', ACTIONS_ID_TOKEN_REQUEST_URL: oidcUrl,
    ACTIONS_ID_TOKEN_REQUEST_TOKEN: oidcToken } = env;
  if (!uuid.test(projectId) || !uuid.test(identityId) || !['us', 'eu'].includes(region)) {
    throw new Error('Configure the Infisical deployment project, identity and region');
  }
  if (!oidcUrl || !oidcToken) throw new Error('GitHub Actions OIDC is unavailable');

  async function json(url, options, step) {
    let status;
    try {
      const response = await request(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(30_000) });
      if (response.ok) return await response.json();
      status = response.status;
      await response.body?.cancel();
    } catch {
      // Provider responses can contain credentials; log only the operation and HTTP status.
    }
    throw new Error(`${step} failed (${status === undefined ? 'network or response error' : `HTTP ${status}`})`);
  }

  const authUrl = new URL(oidcUrl);
  authUrl.searchParams.set('audience', 'https://github.com/Yanhu007');
  const { value: jwt } = await json(authUrl, { headers: { Authorization: `Bearer ${oidcToken}` } }, 'GitHub OIDC');
  if (typeof jwt !== 'string' || !/^\S+$/.test(jwt)) throw new Error('Invalid GitHub OIDC response');
  const api = `https://${region}.infisical.com/api`;
  const { accessToken } = await json(`${api}/v1/auth/oidc-auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identityId, jwt }),
  }, 'Infisical OIDC login');
  if (typeof accessToken !== 'string' || !/^\S+$/.test(accessToken)) throw new Error('Invalid Infisical OIDC response');

  const query = new URLSearchParams({ projectId, environment: 'prod', secretPath: '/', type: 'shared',
    includeImports: 'false', expandSecretReferences: 'false' });
  const { secret } = await json(`${api}/v4/secrets/${key}?${query}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  }, 'Infisical deployment secret lookup');
  if (secret?.secretKey !== key || secret.workspace !== projectId || secret.environment !== 'prod' ||
      secret.secretPath !== '/' || secret.type !== 'shared' || secret.secretValueHidden !== false ||
      typeof secret.secretValue !== 'string' || !/^[A-Za-z0-9_-]{1,256}$/.test(secret.secretValue)) {
    throw new Error('Infisical returned an invalid Cloudflare deployment secret');
  }
  return secret.secretValue;
}

if (import.meta.main) {
  try {
    const wrangler = process.argv[2];
    if (!wrangler) throw new Error('Specify the installed Wrangler entry point');
    const token = await loadDeployToken();
    console.log(`::add-mask::${token}`);
    const env = { ...process.env, [key]: token };
    delete env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
    delete env.ACTIONS_ID_TOKEN_REQUEST_URL;
    const result = spawnSync(process.execPath, [wrangler, 'deploy'], { env, stdio: 'inherit' });
    if (result.error || result.signal) throw new Error('Could not finish Wrangler deployment');
    process.exitCode = result.status ?? 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
