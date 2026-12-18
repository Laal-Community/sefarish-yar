import type { ChannelId, Customer } from './types.js';

/**
 * A messaging channel (Telegram today, WhatsApp Cloud API later).
 * Adapters translate channel updates into ShopService calls and render core messages.
 */
export interface ChannelAdapter {
  readonly id: ChannelId;
  start(): Promise<void>;
  stop(): Promise<void>;
  /** Deliver a rendered core message to a customer that reached the shop through this channel. */
  sendToCustomer(customer: Customer, text: string): Promise<void>;
}

/** Routes customer notifications to the channel each customer uses. */
export class NotificationHub {
  private readonly senders = new Map<ChannelId, (customer: Customer, text: string) => Promise<void>>();

  register(channel: ChannelId, sender: (customer: Customer, text: string) => Promise<void>): void {
    this.senders.set(channel, sender);
  }

  async notify(customer: Customer, text: string): Promise<boolean> {
    const send = this.senders.get(customer.channel);
    if (!send) return false;
    await send(customer, text);
    return true;
  }
}
