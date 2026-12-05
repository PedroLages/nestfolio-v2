import { type RouteConfig, index, layout, prefix, route } from '@react-router/dev/routes';

export default [
  index('routes/home.tsx'),
  route('healthz', 'routes/healthz.ts'),
  route('sign-in', 'routes/sign-in.tsx'),
  route('sign-out', 'routes/sign-out.ts'),
  route('profile-picture', 'routes/profile-picture.ts'),
  route('access-ended', 'routes/access-ended.tsx'),
  layout('routes/private-layout.tsx', [
    ...['today', 'holdings', 'activity', 'accounts'].map((page) =>
      route(page, 'routes/review-section.tsx', { id: 'private-' + page }),
    ),
    route('settings', 'routes/settings.tsx'),
    route('add-account', 'routes/add-account.tsx'),
    route('broker-connect', 'routes/broker-connect.tsx'),
    route('activity/:event/classify', 'routes/classify.tsx'),
  ]),
  // The read-only sample: the same pages, fed by the same server calculation.
  ...prefix('sample', [
    layout('routes/sample-layout.tsx', [
      route('today', 'routes/sample.today.tsx'),
      ...['holdings', 'activity', 'accounts'].map((page) =>
        route(page, 'routes/review-section.tsx', { id: 'sample-' + page }),
      ),
    ]),
  ]),
] satisfies RouteConfig;
