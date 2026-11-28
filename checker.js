// GA4 event and parameter name checker. Works in the browser (window.GA4Checker) and in Node (module.exports).
(function (root) {
  // Names GA4 collects automatically; sending them yourself is rejected or corrupts reports.
  const RESERVED_EVENTS = new Set([
    'ad_activeview', 'ad_click', 'ad_exposure', 'ad_query', 'ad_reward', 'adunit_exposure',
    'app_background', 'app_clear_data', 'app_exception', 'app_remove', 'app_store_refund',
    'app_store_subscription_cancel', 'app_store_subscription_convert', 'app_store_subscription_renew',
    'app_update', 'app_upgrade', 'dynamic_link_app_open', 'dynamic_link_app_update',
    'dynamic_link_first_open', 'error', 'first_open', 'first_visit', 'in_app_purchase',
    'notification_dismiss', 'notification_foreground', 'notification_open', 'notification_receive',
    'os_update', 'session_start', 'session_start_with_rollout', 'user_engagement',
  ]);
  const RESERVED_PREFIXES = ['_', 'firebase_', 'ga_', 'google_', 'gtag.'];
  const RECOMMENDED = [
    'add_payment_info', 'add_shipping_info', 'add_to_cart', 'add_to_wishlist', 'begin_checkout',
    'generate_lead', 'login', 'purchase', 'refund', 'remove_from_cart', 'search', 'select_item',
    'select_promotion', 'share', 'sign_up', 'view_cart', 'view_item', 'view_item_list',
    'view_promotion', 'close_convert_lead', 'close_unconvert_lead', 'qualify_lead',
    'disqualify_lead', 'working_lead', 'form_start', 'form_submit', 'file_download',
  ];
  const LIMITS = { eventName: 40, paramName: 40, paramValue: 100, paramsPerEvent: 25 };

  const squash = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

  function checkName(name, kind) {
    const issues = [];
    const max = kind === 'event' ? LIMITS.eventName : LIMITS.paramName;
    if (!name) return [{ level: 'bad', msg: 'Name is empty' }];
    if (name.length > max) issues.push({ level: 'bad', msg: `${name.length} characters, GA4 allows ${max}` });
    if (!/^[A-Za-z]/.test(name)) issues.push({ level: 'bad', msg: 'Must start with a letter' });
    if (/[^A-Za-z0-9_]/.test(name)) issues.push({ level: 'bad', msg: 'Only letters, numbers and underscores are allowed' });
    const prefix = RESERVED_PREFIXES.find((p) => name.toLowerCase().startsWith(p));
    if (prefix) issues.push({ level: 'bad', msg: `Uses the reserved prefix "${prefix}"` });
    if (kind === 'event' && RESERVED_EVENTS.has(name)) issues.push({ level: 'bad', msg: 'Reserved: GA4 collects this event automatically' });
    if (/[A-Z]/.test(name)) issues.push({ level: 'warn', msg: 'Contains capitals. GA4 is case-sensitive, so "Purchase" and "purchase" become two events. Use snake_case' });
    if (kind === 'event' && !RECOMMENDED.includes(name)) {
      const near = RECOMMENDED.find((r) => squash(r) === squash(name));
      if (near) issues.push({ level: 'warn', msg: `Looks like the recommended event "${near}". Use the exact name so GA4 reports and Google Ads pick it up` });
    }
    return issues;
  }

  // Input: one event per line, "event_name param1 param2=value ..." or a JSON array of {event, params}.
  function parse(text) {
    const t = text.trim();
    if (!t) return [];
    if (t.startsWith('[') || t.startsWith('{')) {
      const data = JSON.parse(t);
      return (Array.isArray(data) ? data : [data]).map((e) => ({
        event: String(e.event ?? e.name ?? ''),
        params: Object.entries(e.params ?? e.parameters ?? {}).map(([k, v]) => ({ name: k, value: v == null ? '' : String(v) })),
      }));
    }
    return t.split(/\r?\n/).filter((l) => l.trim()).map((line) => {
      const [event, ...rest] = line.trim().split(/[\s,]+/);
      return {
        event,
        params: rest.map((p) => {
          const i = p.indexOf('=');
          return i === -1 ? { name: p, value: '' } : { name: p.slice(0, i), value: p.slice(i + 1) };
        }),
      };
    });
  }

  function check(text) {
    const events = parse(text);
    const seen = new Map();
    const rows = events.map((e) => {
      const issues = checkName(e.event, 'event');
      const lower = e.event.toLowerCase();
      if (seen.has(lower) && seen.get(lower) !== e.event) {
        issues.push({ level: 'warn', msg: `Also sent as "${seen.get(lower)}". These will show as two separate events` });
      }
      if (!seen.has(lower)) seen.set(lower, e.event);
      if (e.params.length > LIMITS.paramsPerEvent) {
        issues.push({ level: 'bad', msg: `${e.params.length} parameters, GA4 keeps ${LIMITS.paramsPerEvent}` });
      }
      const params = e.params.map((p) => {
        const pi = checkName(p.name, 'param');
        if (p.value.length > LIMITS.paramValue) pi.push({ level: 'warn', msg: `Value is ${p.value.length} characters, GA4 cuts it at ${LIMITS.paramValue}` });
        return { ...p, issues: pi };
      });
      return { event: e.event, issues, params };
    });
    const all = rows.flatMap((r) => [...r.issues, ...r.params.flatMap((p) => p.issues)]);
    return {
      rows,
      summary: {
        events: rows.length,
        errors: all.filter((i) => i.level === 'bad').length,
        warnings: all.filter((i) => i.level === 'warn').length,
      },
    };
  }

  const api = { check, checkName, parse, LIMITS, RESERVED_EVENTS, RECOMMENDED };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GA4Checker = api;
})(this);
