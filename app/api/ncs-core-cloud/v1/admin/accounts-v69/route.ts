import {makeLiveAccountsV69} from '@/lib/ncs-live-accounts-v69';
import {accountAuthorizedV69,accountKeyV69} from '@/lib/ncs-account-auth-v69';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const handle=makeLiveAccountsV69({authorized:accountAuthorizedV69,key:accountKeyV69},false);
export const GET=handle;
export const POST=handle;
export const PATCH=handle;
