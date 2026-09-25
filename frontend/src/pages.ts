import Page0 from '../../dashboard/app/acceptable-use/page';
import Page1 from '../../dashboard/app/beta/page';
import Page2 from '../../dashboard/app/checkout-demo/page';
import Page3 from '../../dashboard/app/commands/page';
import Page4 from '../../dashboard/app/contact/page';
import Page5 from '../../dashboard/app/cookies/page';
import Page6 from '../../dashboard/app/dashboard/page';
import Page7 from '../../dashboard/app/docs/page';
import Page8 from '../../dashboard/app/features/page';
import Page9 from '../../dashboard/app/help/page';
import Page10 from '../../dashboard/app/legal/page';
import Page11 from '../../dashboard/app/owner/email/page';
import Page13 from '../../dashboard/app/owner/page';
import Page15 from '../../dashboard/app/page';
import Page16 from '../../dashboard/app/plans/page';
import Page17 from '../../dashboard/app/privacy/page';
import Page18 from '../../dashboard/app/refunds/page';
import Page19 from '../../dashboard/app/security/page';
import Page20 from '../../dashboard/app/servers/page';
import Page21 from '../../dashboard/app/setup/page';
import Page22 from '../../dashboard/app/status/page';
import Page23 from '../../dashboard/app/subscription/page';
import Page24 from '../../dashboard/app/terms/page';
import Page25 from '../../dashboard/app/unsubscribe/page';
import Operations from '../../dashboard/components/owner/operations';
import FreeAccess from '../../dashboard/components/prix/free-access';
export const pages:Record<string,React.ComponentType>={
  '/acceptable-use':Page0,
  '/beta':Page1,
  '/checkout-demo':Page2,
  '/commands':Page3,
  '/contact':Page4,
  '/cookies':Page5,
  '/dashboard':Page6,
  '/docs':Page7,
  '/features':Page8,
  '/help':Page9,
  '/legal':Page10,
  '/owner/email':Page11,
  '/owner':Page13,
  '/':Page15,
  '/plans':Page16,
  '/privacy':Page17,
  '/refunds':Page18,
  '/security':Page19,
  '/servers':Page20,
  '/setup':Page21,
  '/status':Page22,
  '/subscription':Page23,
  '/terms':Page24,
  '/unsubscribe':Page25,
 '/owner/operations':Operations, '/owner/subscriptions':FreeAccess
};
