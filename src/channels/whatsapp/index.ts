/**
 * WhatsApp Cloud API adapter — NOT IMPLEMENTED (planned, see docs/whatsapp.md).
 *
 * This stub documents the shape a WhatsApp adapter will take so the core stays
 * channel-agnostic. It is intentionally not wired into src/index.ts.
 */
import type { ChannelAdapter } from '../../core/channel.js';
import type { Customer } from '../../core/types.js';

export interface WhatsAppSettings {
  /** Permanent access token for the WhatsApp Business account. */
  accessToken: string;
  /** Phone number id from Meta's developer dashboard. */
  phoneNumberId: string;
  /** Token Meta echoes back when verifying the webhook. */
  verifyToken: string;
  /** App secret, used to check the X-Hub-Signature-256 header. */
  appSecret: string;
}

export class WhatsAppChannel implements ChannelAdapter {
  readonly id = 'whatsapp' as const;

  constructor(readonly settings: WhatsAppSettings) {}

  start(): Promise<void> {
    return Promise.reject(new Error('WhatsApp adapter is not implemented yet (see docs/whatsapp.md)'));
  }

  stop(): Promise<void> {
    return Promise.resolve();
  }

  sendToCustomer(_customer: Customer, _text: string): Promise<void> {
    return Promise.reject(new Error('WhatsApp adapter is not implemented yet (see docs/whatsapp.md)'));
  }
}
