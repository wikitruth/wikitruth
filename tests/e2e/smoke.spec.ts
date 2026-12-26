import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/home**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        topics: [],
        arguments: [],
        questions: [],
        issues: [],
        opinions: [],
        artifacts: [],
        answers: [],
      }),
    });
  });

  await page.route('**/api/auth/me**', async (route) => {
    await route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ success: false, user: null }),
    });
  });

  await page.route('**/api/auth/providers**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        providers: {
          google: true,
          github: true,
          facebook: true,
          twitter: true,
          apple: true,
          microsoft: true,
        },
      }),
    });
  });

  await page.route('**/api/auth/config**', async (route) => {
    const origin = new URL(route.request().url()).origin;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        providers: {
          google: true,
          github: true,
          facebook: true,
          twitter: true,
          apple: true,
          microsoft: true,
        },
        fastSwitchAvailable: false,
        emailCode: {
          enabled: false,
          codeLength: 6,
          expiresInSeconds: 600,
          resendDelaySeconds: 60,
          canonicalOrigin: origin,
          isCanonicalOrigin: true,
        },
        passkeys: {
          enabled: false,
          rpName: 'Wikitruth',
          canonicalOrigin: origin,
          isCanonicalOrigin: true,
          passwordlessEnabled: false,
          adminStepUpRequired: false,
          stepUpMaxAgeSeconds: 600,
        },
      }),
    });
  });
});

test('loads about page', async ({ page }) => {
  await page.goto('/app/about');
  await expect(page.getByRole('heading', { name: /about wikitruth/i })).toBeVisible();
});

test('loads contact page', async ({ page }) => {
  await page.goto('/app/contact');
  await expect(page.getByRole('heading', { name: /contact/i })).toBeVisible();
});

test('login user journey redirects to home on success', async ({ page }) => {
  await page.route('**/api/auth/me**', async (route) => {
    await route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ success: false }),
    });
  });

  await page.route('**/api/auth/login', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, user: { _id: '1', username: 'demo' } }),
    });
  });

  await page.goto('/app/login');
  await page.getByLabel(/username or email/i).fill('demo');
  await page.getByPlaceholder('Enter your password').fill('secret12');
  await page.getByRole('button', { name: /^sign in$/i }).click({ force: true });

  await expect(page).toHaveURL(new URL(page.url()).origin + '/');
});

test('social auth buttons are wired to backend provider routes', async ({ page }) => {
  await page.route('**/api/auth/me**', async (route) => {
    await route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ success: false }),
    });
  });

  await page.goto('/app/login');

  const socialButtons = page.locator('.wt-social-login');
  await expect(socialButtons.getByRole('link', { name: 'Continue with Google', exact: true })).toHaveAttribute('href', /\/login\/google/);
  await expect(socialButtons.getByRole('link', { name: 'Continue with GitHub', exact: true })).toHaveAttribute('href', /\/login\/github/);
  await expect(socialButtons.getByRole('link', { name: 'Continue with Facebook', exact: true })).toHaveAttribute('href', /\/login\/facebook/);
});

test('group membership flow toggles join and leave actions', async ({ page }) => {
  let isMember = false;

  await page.route('**/api/auth/me**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, user: { _id: 'u1', username: 'demo' } }),
    });
  });

  await page.route('**/api/groups/entry/1', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        group: {
          _id: '1',
          title: 'Moderators',
          friendlyUrl: 'moderators',
          privacyType: 10,
          createUserId: 'owner-1',
          members: isMember ? [{ userId: 'u1', roleType: 10 }] : [],
        },
      }),
    });
  });

  await page.route('**/api/groups/entry/1/members**', async (route) => {
    if (route.request().method() === 'POST') {
      isMember = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
      return;
    }
    await route.continue();
  });

  await page.goto('/app/groups/moderators/1');
  await expect(page.getByRole('button', { name: /join group/i })).toBeVisible();

  await page.getByRole('button', { name: /join group/i }).click({ force: true });
  await page.goto('/app/groups/moderators/1');
  await expect(page.getByRole('button', { name: /leave group/i })).toBeVisible();
});

test('profile tabs render topics, following, and pages', async ({ page }) => {
  await page.route('**/api/auth/me**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, user: { _id: 'u1', username: 'demo' } }),
    });
  });

  await page.route('**/api/members/demo/topics**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        topics: [{ _id: 't1', title: 'Demo Topic', friendlyUrl: 'demo-topic' }],
      }),
    });
  });

  await page.route('**/api/members/demo/following', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        following: {
          people: [{ _id: 'u2', username: 'alice' }],
          topics: [{ _id: 't2', title: 'Linked Topic', friendlyUrl: 'linked-topic' }],
          groups: [{ _id: 'g1', title: 'Contributors', friendlyUrl: 'contributors' }],
        },
      }),
    });
  });

  await page.route('**/api/members/demo/pages/p1', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        member: { _id: 'u1', username: 'demo' },
        page: { _id: 'p1', title: 'My Page', content: '<p>Hello page</p>' },
      }),
    });
  });

  await page.goto('/app/members/demo/topics');
  await expect(page.getByText(/demo topic/i)).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Topics' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Following' }).click();
  await expect(page.getByText(/alice/i)).toBeVisible();
  await page.getByRole('tab', { name: 'Topics' }).click();
  await expect(page.getByText(/demo topic/i)).toBeVisible();

  await page.goto('/app/members/demo/pages/p1');
  await expect(page.getByRole('heading', { name: /\bmy page\b/i })).toBeVisible();
});

test('guest profiles link to public topics without owner-only actions', async ({ page }) => {
  await page.route('**/api/members/demo/topics**', route => route.fulfill({ json: { success: true, topics: [] } }));
  await page.goto('/app/members/demo/topics');
  await expect(page.getByRole('tab', { name: 'Topics' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText('New Topic')).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'My Journal' })).toHaveCount(0);
});

test('group comparison uses the configured legacy mount only when available', async ({ page }) => {
  let legacyPostsPath: string | null = '/archive/groups/demo/1/posts';
  await page.route('**/api/groups/entry/1/posts**', route => route.fulfill({
    json: { success: true, group: { _id: '1', title: 'Demo', friendlyUrl: 'demo' }, posts: {}, legacyPostsPath },
  }));
  await page.goto('/app/groups/demo/1/posts');
  const compare = page.getByRole('link', { name: 'Compare Legacy' });
  await expect(compare).toHaveAttribute('href', legacyPostsPath);
  legacyPostsPath = null;
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Demo Posts' })).toBeVisible();
  await expect(compare).toHaveCount(0);
});

test('search page renders all parity result buckets', async ({ page }) => {
  await page.route('**/api/search**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        topics: [{ _id: 't1', title: 'Topic One', friendlyUrl: 'topic-one' }],
        arguments: [{ _id: 'a1', title: 'Argument One', friendlyUrl: 'argument-one' }],
        questions: [{ _id: 'q1', title: 'Question One', friendlyUrl: 'question-one' }],
        answers: [{ _id: 'an1', title: 'Answer One' }],
        issues: [{ _id: 'i1', title: 'Issue One', friendlyUrl: 'issue-one' }],
        opinions: [{ _id: 'o1', title: 'Opinion One', friendlyUrl: 'opinion-one' }],
        artifacts: [{ _id: 'ar1', title: 'Artifact One', friendlyUrl: 'artifact-one' }],
      }),
    });
  });

  await page.goto('/app/search?q=truth');
  for (const title of ['Topics', 'Facts', 'Questions', 'Answers', 'Issues', 'Comments', 'Artifacts']) {
    await expect(page.getByRole('tab', { name: title + ' (1)', exact: true })).toBeVisible();
  }
});

test('visualize offers graph and keyboard navigation for the same topics', async ({ page }) => {
  const child = { _id: 't2', title: 'Carbon pricing', friendlyUrl: 'carbon-pricing', objectName: 'topic', children: [] };
  const parent = { _id: 't1', title: 'Climate Policy', friendlyUrl: 'climate-policy', objectName: 'topic', children: [child] };
  await page.route('**/api/outline/tree**', async (route) => {
    await route.fulfill({ json: { success: true, trees: [parent], tree: parent, ancestors: [] } });
  });

  await page.goto('/app/visualize');
  await expect(page.getByRole('region', { name: 'Knowledge graph' })).toBeVisible();
  const list = page.getByText('Browse graph as a list');
  await list.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: 'Open topic Carbon pricing', exact: true })).toHaveAttribute('href', '/topics/entry/carbon-pricing/t2');
  await page.getByRole('link', { name: 'Center graph on Climate Policy' }).click();
  await expect(page).toHaveURL(/\/visualize\/topic\/climate-policy\/t1$/);
});

test('home page loads and renders heading', async ({ page }) => {
  await page.goto('/app');
  await expect(page.locator('h1, h2, h3').first()).toBeVisible();
});

test('topic listing → entry → back navigation', async ({ page }) => {
  await page.route('**/api/topics**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        topics: [
          { _id: 't1', title: 'Climate Change', friendlyUrl: 'climate-change' },
          { _id: 't2', title: 'Artificial Intelligence', friendlyUrl: 'artificial-intelligence' },
        ],
      }),
    });
  });

  await page.route('**/api/topics/entry/t1', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        topic: {
          _id: 't1',
          title: 'Climate Change',
          friendlyUrl: 'climate-change',
          content: '<p>A critical global issue.</p>',
        },
      }),
    });
  });

  await page.goto('/app/topics');
  await expect(page.getByText(/climate change/i)).toBeVisible();

  await page.getByText(/climate change/i).first().click();
  await expect(page.getByRole('heading', { name: /climate change/i })).toBeVisible();

  await page.goBack();
  await expect(page.getByText(/artificial intelligence/i)).toBeVisible();
});

test('create topic requires authentication', async ({ page }) => {
  await page.route('**/api/auth/me**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, user: { _id: 'u1', username: 'demo' } }),
    });
  });

  await page.route('**/api/topics', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          topic: { _id: 't1', title: 'New Topic', friendlyUrl: 'new-topic' },
        }),
      });
      return;
    }
    await route.continue();
  });

  await page.goto('/app/topics/create');
  await expect(page.getByRole('textbox', { name: /^title\s*\*?$/i })).toBeVisible();
});

test('search flow from shortcut to result', async ({ page }) => {
  await page.route('**/api/search**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        topics: [{ _id: 't1', title: 'Found Topic', friendlyUrl: 'found-topic' }],
        arguments: [],
        questions: [],
        answers: [],
        issues: [],
        opinions: [],
        artifacts: [],
      }),
    });
  });

  await page.goto('/app');
  await page.keyboard.press('Control+K');
  await expect(page).toHaveURL(/\/search$/);
  await page.getByPlaceholder('Search for...').fill('found');
  await page.getByRole('button', { name: /^search$/i }).click();
  await expect(page.getByText(/found topic/i)).toBeVisible();
});

test('mobile sidebar toggle', async ({ page }) => {
  const breakpoints = [320, 375, 768, 1024];
  for (const width of breakpoints) {
    await page.setViewportSize({ width, height: 667 });
    await page.goto('/app');

    const sidebarToggle = page.getByRole('button', { name: 'Open sidebar' });
    if (await sidebarToggle.isVisible()) {
      await sidebarToggle.click();
      await expect(page.locator('#sidebar')).toBeVisible();
      await expect(page.locator('button[aria-controls="sidebar"][aria-expanded="true"]')).toBeVisible();
    }
  }
});

test('print preview hides navigation chrome on entry pages', async ({ page }) => {
  await page.route('**/api/topics/entry/t1', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        topic: {
          _id: 't1',
          title: 'Climate Change',
          friendlyUrl: 'climate-change',
          content: '<p>A critical global issue.</p>',
        },
      }),
    });
  });

  await page.goto('/app/topics/entry/climate-change/t1');
  await page.emulateMedia({ media: 'print' });

  const navbarDisplay = await page.locator('.navbar').first().evaluate((node) => window.getComputedStyle(node).display);
  expect(navbarDisplay).toBe('none');
});
