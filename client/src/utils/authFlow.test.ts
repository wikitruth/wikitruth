import {
  authDestinations,
  buildSignInPath,
  getAuthFlowContent,
  isSafeInternalReturnUrl,
  parseAuthIntent,
  safeReturnUrl,
} from './authFlow';

describe('authFlow', () => {
  it('keeps tenant handoffs local and carries only the intended return path across auth forms', () => {
    const params = new URLSearchParams({
      tenantOrigin: 'https://tenant.example', returnUrl: '/civic?view=projects#recent', emailToken: 'do-not-forward',
    });
    const paths = authDestinations(params, 'https://canonical.example');
    const query = '?targetOrigin=https%3A%2F%2Ftenant.example&returnUrl=%2Fcivic%3Fview%3Dprojects%23recent';
    expect(paths.destination).toBe('/auth/continue' + query);
    expect(paths.loginPath).toBe('/login' + query);
    expect(paths.signupPath).toBe('/signup' + query);
    expect(authDestinations(params, 'https://tenant.example').destination).toBe('/civic?view=projects#recent');
  });

  it('keeps only internal return URLs', () => {
    expect(safeReturnUrl('/notifications?view=unread')).toBe('/notifications?view=unread');
    expect(isSafeInternalReturnUrl('/topics/create')).toBe(true);
    expect(isSafeInternalReturnUrl('//evil.example/path')).toBe(false);
    expect(isSafeInternalReturnUrl('/\\evil.example/path')).toBe(false);
    expect(isSafeInternalReturnUrl('/safe\nunsafe')).toBe(false);
    expect(safeReturnUrl('https://evil.example/path')).toBe('/');
  });

  it('builds a contextual sign-in route without exposing an external destination', () => {
    expect(buildSignInPath('/issues/create?topic=entry-1', 'report')).toBe(
      '/login?returnUrl=%2Fissues%2Fcreate%3Ftopic%3Dentry-1&intent=report',
    );
    expect(buildSignInPath('https://evil.example/path', 'protected')).toBe(
      '/login?returnUrl=%2F&intent=protected',
    );
  });

  it('accepts only known intent codes and describes protected destinations', () => {
    expect(parseAuthIntent('reply')).toBe('reply');
    expect(parseAuthIntent('unknown')).toBeNull();
    expect(getAuthFlowContent('protected', '/notifications').title).toBe(
      'Sign in to view your notifications',
    );
    expect(getAuthFlowContent('contribute', '/topics/create').continuation).toMatch(/contribution form/i);
    expect(getAuthFlowContent('protected', '/topics/create').continuation).toBe(
      'After signing in, you will continue your contribution.',
    );
  });
});
