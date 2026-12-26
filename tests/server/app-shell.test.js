'use strict';

const express = require('express');
const request = require('supertest');
const attachAppRoutes = require('../../server/src/controllers/app');
const registerLegacyPathRedirects = require('../../server/src/middlewares/routes').default;

describe('React shell routes', function () {
  function createApp() {
    const app = express();
    const router = express.Router();
    attachAppRoutes(router);
    app.use('/app', router);
    return app;
  }

  function createRootApp(application = null) {
    const app = express();
    if (application) {
      app.use(function (_req, res, next) {
        res.locals.application = application;
        next();
      });
    }
    registerLegacyPathRedirects(app, null);
    return app;
  }

  it('serves the React shell at /app', async function () {
    const app = createApp();
    const res = await request(app).get('/app').expect(200);

    expect(res.text).toContain('<!DOCTYPE html>');
    expect(res.text).toContain('Wikitruth, the truth in totality of human knowledge');
    expect(res.text).toContain('<link rel="manifest" href="/img/favicons/manifest.json">');
  });

  it('serves the React shell for nested app routes', async function () {
    const app = createApp();
    const res = await request(app).get('/app/topic/123').expect(200);

    expect(res.text).toContain('<!DOCTYPE html>');
    expect(res.text).toContain('Wikitruth, the truth in totality of human knowledge');
  });

  it('serves the React shell at the root route', async function () {
    const app = createRootApp();
    const res = await request(app).get('/').expect(200);

    expect(res.text).toContain('<!DOCTYPE html>');
    expect(res.text).toContain('Wikitruth, the truth in totality of human knowledge');
  });

  it.each(['/auth/continue', '/auth/handoff', '/structured-debates/new', '/structured-debates/123'])(
    'serves direct navigation and reloads at %s',
    async function (url) {
      const res = await request(createRootApp()).get(url).expect(200);
      expect(res.text).toContain('<!DOCTYPE html>');
    },
  );

  it('renders tenant document identity before the React bundle starts', async function () {
    const app = createRootApp({
      id: 'fixtheph',
      title: 'Fix The Philippines',
      navTitle: 'FixPH',
      slogan: 'Promote transparency and accountability.',
      logoIcon: '/img/fixtheph/logo-64x64.png',
      civicTenant: {
        branding: {
          favicon: '/img/fixtheph/favicons/favicon.ico',
          primaryColor: '#2f6b4f',
        },
      },
    });
    const res = await request(app)
      .get('/civic/projects')
      .set('Host', 'fixthephilippines.org')
      .expect(200);

    expect(res.text).toContain('<title>Fix The Philippines, Promote transparency and accountability.</title>');
    expect(res.text).toContain('class="wt-tenant-app app-fixtheph"');
    expect(res.text).toContain('content="FixPH"');
    expect(res.text).toContain('/img/fixtheph/favicons/favicon.ico');
    expect(res.text).toContain('/img/fixtheph/favicons/manifest.json');
    expect(res.text).toContain('content="http://fixthephilippines.org/civic/projects"');
    expect(res.text).not.toContain('__WT_');
  });

  it('renders the local Civic mount with FixPH identity before React loads', async function () {
    const app = createRootApp();
    const res = await request(app).get('/civic').expect(200);

    expect(res.text).toContain('class="wt-tenant-app app-fixtheph"');
    expect(res.text).toContain('content="FixPH"');
    expect(res.text).toContain('/img/fixtheph/favicons/favicon.ico');
    expect(res.text).not.toContain('__WT_');
  });

  it('serves the React shell for dynamic About pages', async function () {
    const app = createRootApp();
    const res = await request(app).get('/about/what-is-wikitruth').expect(200);

    expect(res.text).toContain('<!DOCTYPE html>');
    expect(res.text).toContain('Wikitruth, the truth in totality of human knowledge');
  });

  it('serves the branded React not-found page for an arbitrary browser URL', async function () {
    const app = createRootApp();
    const res = await request(app)
      .get('/this-page-does-not-exist')
      .set('Accept', 'text/html')
      .expect(404);

    expect(res.text).toContain('<!DOCTYPE html>');
    expect(res.text).toContain('Wikitruth, the truth in totality of human knowledge');
  });

  it('does not turn missing API or asset requests into HTML', async function () {
    const app = createRootApp();
    const apiResponse = await request(app).get('/api/not-real').set('Accept', 'text/html').expect(404);
    const assetResponse = await request(app).get('/js/not-real.js').set('Accept', 'text/html').expect(404);

    expect(apiResponse.text).not.toContain('Wikitruth, the truth in totality of human knowledge');
    expect(assetResponse.text).not.toContain('Wikitruth, the truth in totality of human knowledge');
  });

  it('redirects /app alias routes to root-based modern routes', async function () {
    const app = createRootApp();
    const res = await request(app).get('/app/topics').expect(302);

    expect(res.headers.location).toBe('/topics');
  });

  it('redirects legacy /related routes to modern entry pages when query targets are present', async function () {
    const app = createRootApp();
    const res = await request(app).get('/related?topic=abc123').expect(302);

    expect(res.headers.location).toBe('/topics/entry/abc123');
  });

  it('redirects legacy verdict update routes into modern admin verdict pages', async function () {
    const app = createRootApp();
    const res = await request(app).get('/verdict/update?argument=arg001').expect(302);

    expect(res.headers.location).toBe('/admin/verdicts/arg001?argument=arg001&type=argument');
  });

  it('redirects legacy outline create flow into modern outline link flow', async function () {
    const app = createRootApp();
    const res = await request(app).get('/outline/create?topic=topic42').expect(302);

    expect(res.headers.location).toBe('/outline/link?topic=topic42&parentId=topic42&parentType=topic');
  });

  it('redirects legacy topic-link entry routes into modern topic entry routes', async function () {
    const app = createRootApp();
    const res = await request(app).get('/topic/sample-topic/link/link001').expect(302);

    expect(res.headers.location).toBe('/topics/entry/link001?topicLink=link001');
  });

  it('redirects legacy topic-link edit routes into modern topic entry routes', async function () {
    const app = createRootApp();
    const res = await request(app).get('/topics/link/edit?id=topicLink001').expect(302);

    expect(res.headers.location).toBe('/topics/entry/topicLink001?id=topicLink001&topicLink=topicLink001&mode=edit-link');
  });

  it('redirects legacy argument-link edit routes into modern argument entry routes', async function () {
    const app = createRootApp();
    const res = await request(app).get('/arguments/link/edit?id=argumentLink001').expect(302);

    expect(res.headers.location).toBe('/arguments/entry/argumentLink001?id=argumentLink001&argumentLink=argumentLink001&mode=edit-link');
  });

  it('redirects legacy member diary routes into canonical member journal routes', async function () {
    const app = createRootApp();
    const res = await request(app).get('/members/demo/diary').expect(302);

    expect(res.headers.location).toBe('/members/demo/journal');
  });
});
