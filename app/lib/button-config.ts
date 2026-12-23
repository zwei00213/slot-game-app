export type CustomButtonConfig = {
  id: string;
  label: string;
  href: string;
  enabled: boolean;
  openInNewTab?: boolean;
};

export const BUTTON_CONFIG_STORAGE_KEY = 'slot777_custom_buttons_v1';

export const DEFAULT_BUTTON_CONFIGS: Record<string, CustomButtonConfig> = {
  topup: {
    id: 'topup',
    label: 'ဖြည့် ပါ',
    href: '/?view=topup',
    enabled: true,
  },
  withdraw: {
    id: 'withdraw',
    label: 'ထုတ်ယူခြင်း',
    href: '/?view=withdraw',
    enabled: true,
  },
  support: {
    id: 'support',
    label: '၂၄ နာရီ ဝန်ဆောင်မှု',
    href: '/?view=official',
    enabled: true,
  },
  login: {
    id: 'login',
    label: 'Login',
    href: '/?view=login',
    enabled: true,
  },
  spin: {
    id: 'spin',
    label: 'လှည့်ပါ',
    href: '#spin-action',
    enabled: true,
  },
  admin: {
    id: 'admin',
    label: 'ADMIN',
    href: '/admin',
    enabled: true,
  },
};

export function loadButtonConfigs(): Record<string, CustomButtonConfig> {
  if (typeof window === 'undefined') return DEFAULT_BUTTON_CONFIGS;

  try {
    const raw = window.localStorage.getItem(BUTTON_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_BUTTON_CONFIGS;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return DEFAULT_BUTTON_CONFIGS;
    }

    return {
      ...DEFAULT_BUTTON_CONFIGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_BUTTON_CONFIGS;
  }
}

export function saveButtonConfigs(
  configs: Record<string, CustomButtonConfig>
): void {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(
      BUTTON_CONFIG_STORAGE_KEY,
      JSON.stringify(configs)
    );
  } catch {
    // storage fallback
  }
}