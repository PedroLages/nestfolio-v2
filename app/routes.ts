import { type RouteConfig, index, layout, prefix, route } from '@react-router/dev/routes';

export default [
  index('routes/home.tsx'),
  route('healthz', 'routes/healthz.ts'),
  // Private review pages. Until sign-in exists (#3) they open the sample instead.
  route('today', 'routes/today.tsx'),
  // The read-only sample: the same pages, fed by the same server calculation.
  ...prefix('sample', [
    layout('routes/sample-layout.tsx', [route('today', 'routes/sample.today.tsx')]),
  ]),
] satisfies RouteConfig;
