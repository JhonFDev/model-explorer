declare global {
  interface HTMLSakugaToggleElement extends HTMLElement {
    checked: boolean;
    disabled: boolean;
    label: string;
    addEventListener(
      type: 'change',
      listener: (this: HTMLSakugaToggleElement, ev: Event) => void,
      options?: boolean | AddEventListenerOptions
    ): void;
    removeEventListener(
      type: 'change',
      listener: (this: HTMLSakugaToggleElement, ev: Event) => void,
      options?: boolean | EventListenerOptions
    ): void;
  }
}

export {};