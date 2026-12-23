// src/lib/demoSandbox.js
import { DEMO_EMAILS, DEMO_STORE_ID, DEMO_STORE_SLUG } from '../constants/demoSandboxConfig';

export { DEMO_STORE_ID, DEMO_STORE_SLUG };
export {
    isDemoSessionActive,
    notifyDemoBlocked,
    installDemoFirewall,
    resetDemoEnvironment,
} from './demoFirewall';

export function isDemoCredentials(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    return DEMO_EMAILS.has(cleanEmail) && password === 'demodemo';
}

export function createDemoUserPayload() {
    return {
        id: 'demo-sandbox-user',
        name: 'Demo User',
        email: 'demo@goodledger.app',
        phone: '+639000000000',
        role: 'Admin',
        isadmin: true,
        isAdmin: true,
        is_approved: true,
        isDemo: true,
        color: '#6ABF45',
        store_id: DEMO_STORE_ID,
        store_name: 'GoodLedger Demo Station',
    };
}